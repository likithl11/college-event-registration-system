const Event = require('../models/Event');
const { Registration, REGISTRATION_STATUS } = require('../models/Registration');
const { generateRegistrationId } = require('../utils/registrationId');

/**
 * Creates a custom HTTP error object.
 */
function createHttpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

/**
 * Computes 1-based FIFO waitlist position for a WAITLISTED registration.
 */
async function computeWaitlistPosition(registration) {
  if (!registration || registration.status !== REGISTRATION_STATUS.WAITLISTED) {
    return null;
  }

  const aheadCount = await Registration.countDocuments({
    eventId: registration.eventId,
    status: REGISTRATION_STATUS.WAITLISTED,
    $or: [
      { registrationDate: { $lt: registration.registrationDate } },
      {
        registrationDate: registration.registrationDate,
        _id: { $lt: registration._id },
      },
    ],
  });

  return aheadCount + 1;
}

/**
 * Promotes earliest FIFO waitlisted students while seats remain available on an event.
 * Safe under concurrent updates via atomic conditional updates.
 */
async function fillOpenSeatsFromWaitlist(eventId) {
  const promotedList = [];

  while (true) {
    const hasWaitlisted = await Registration.exists({
      eventId,
      status: REGISTRATION_STATUS.WAITLISTED,
    });
    if (!hasWaitlisted) break;

    const claimedEvent = await Event.findOneAndUpdate(
      {
        _id: eventId,
        $expr: { $lt: ['$confirmedCount', '$capacity'] },
      },
      { $inc: { confirmedCount: 1 } },
      { new: true }
    );

    if (!claimedEvent) break;

    const promoted = await Registration.findOneAndUpdate(
      { eventId, status: REGISTRATION_STATUS.WAITLISTED },
      {
        $set: {
          status: REGISTRATION_STATUS.CONFIRMED,
          promotedAt: new Date(),
        },
      },
      {
        sort: { registrationDate: 1, _id: 1 },
        new: true,
      }
    );

    if (!promoted) {
      // No waitlisted user left when we tried to promote; release the claimed seat.
      await Event.updateOne(
        { _id: eventId, confirmedCount: { $gt: 0 } },
        { $inc: { confirmedCount: -1 } }
      );
      break;
    }

    promotedList.push(promoted);
  }

  return promotedList;
}

/**
 * Handles freeing a confirmed slot: directly transfers the seat to the earliest
 * waitlisted student if one exists, otherwise decrements confirmedCount.
 */
async function promoteOnConfirmedVacancy(eventId) {
  const promoted = await Registration.findOneAndUpdate(
    { eventId, status: REGISTRATION_STATUS.WAITLISTED },
    {
      $set: {
        status: REGISTRATION_STATUS.CONFIRMED,
        promotedAt: new Date(),
      },
    },
    {
      sort: { registrationDate: 1, _id: 1 },
      new: true,
    }
  );

  if (promoted) {
    return promoted;
  }

  await Event.updateOne(
    { _id: eventId, confirmedCount: { $gt: 0 } },
    { $inc: { confirmedCount: -1 } }
  );

  // Reconcile if a concurrent request joined the waitlist right before the decrement.
  const latePromotions = await fillOpenSeatsFromWaitlist(eventId);
  return latePromotions[0] || null;
}

/**
 * Registers a student for an event atomically:
 * - Prevents duplicate active (CONFIRMED or WAITLISTED) registrations.
 * - Rejects registrations after registrationDeadline.
 * - Claims an available seat atomically so capacity is never exceeded.
 * - Automatically places student on FIFO waitlist if the event is at capacity.
 */
async function registerStudentForEvent(studentId, eventId) {
  const now = new Date();

  const event = await Event.findById(eventId);
  if (!event) {
    throw createHttpError(404, 'Event not found.');
  }

  if (now > new Date(event.registrationDeadline)) {
    throw createHttpError(400, 'Registration deadline for this event has passed.');
  }

  const existingActive = await Registration.findOne({
    studentId,
    eventId,
    status: { $in: [REGISTRATION_STATUS.CONFIRMED, REGISTRATION_STATUS.WAITLISTED] },
  });

  if (existingActive) {
    throw createHttpError(
      409,
      `You are already ${existingActive.status.toLowerCase()} for this event.`
    );
  }

  // Attempt atomic seat claim first
  const claimedEvent = await Event.findOneAndUpdate(
    {
      _id: eventId,
      registrationDeadline: { $gte: now },
      $expr: { $lt: ['$confirmedCount', '$capacity'] },
    },
    { $inc: { confirmedCount: 1 } },
    { new: true }
  );

  if (claimedEvent) {
    try {
      const registration = await Registration.create({
        studentId,
        eventId,
        registrationId: generateRegistrationId(),
        registrationDate: now,
        status: REGISTRATION_STATUS.CONFIRMED,
      });

      return {
        registration,
        waitlistPosition: null,
        message: 'Registration confirmed! Your seat has been reserved.',
      };
    } catch (err) {
      // Compensate seat count if inserting the registration fails (e.g. duplicate click)
      await Event.updateOne(
        { _id: eventId, confirmedCount: { $gt: 0 } },
        { $inc: { confirmedCount: -1 } }
      );
      await fillOpenSeatsFromWaitlist(eventId);

      if (err.code === 11000) {
        throw createHttpError(409, 'You are already registered or waitlisted for this event.');
      }
      throw err;
    }
  }

  // Re-verify deadline in case it passed concurrently
  const freshEvent = await Event.findById(eventId);
  if (!freshEvent) {
    throw createHttpError(404, 'Event not found.');
  }
  if (now > new Date(freshEvent.registrationDeadline)) {
    throw createHttpError(400, 'Registration deadline for this event has passed.');
  }

  // Event is at capacity -> place student on FIFO waitlist
  try {
    const registration = await Registration.create({
      studentId,
      eventId,
      registrationId: generateRegistrationId(),
      registrationDate: new Date(),
      status: REGISTRATION_STATUS.WAITLISTED,
    });

    // Reconcile if a seat opened up right while joining the waitlist
    await fillOpenSeatsFromWaitlist(eventId);
    const updatedReg = await Registration.findById(registration._id);
    const waitlistPosition = await computeWaitlistPosition(updatedReg);

    return {
      registration: updatedReg,
      waitlistPosition,
      message:
        updatedReg.status === REGISTRATION_STATUS.CONFIRMED
          ? 'A seat opened up and your registration was immediately confirmed!'
          : `Event is currently full. You have been added to the waitlist at position #${waitlistPosition}.`,
    };
  } catch (err) {
    if (err.code === 11000) {
      throw createHttpError(409, 'You are already registered or waitlisted for this event.');
    }
    throw err;
  }
}

/**
 * Cancels an active registration and automatically promotes the earliest
 * waiting student if a CONFIRMED seat was freed.
 */
async function cancelRegistrationRecord({ registrationId, requesterId, isAdmin = false }) {
  const existing = await Registration.findById(registrationId);
  if (!existing) {
    throw createHttpError(404, 'Registration not found.');
  }

  if (!isAdmin && existing.studentId.toString() !== requesterId.toString()) {
    throw createHttpError(403, 'You can only cancel your own registrations.');
  }

  if (existing.status === REGISTRATION_STATUS.CANCELLED) {
    throw createHttpError(400, 'This registration is already cancelled.');
  }

  const event = await Event.findById(existing.eventId);
  if (event && !isAdmin) {
    // Allow cancelling up to the end of the event date unless already past
    const endOfEventDay = new Date(event.date);
    endOfEventDay.setHours(23, 59, 59, 999);
    if (new Date() > endOfEventDay) {
      throw createHttpError(400, 'Cannot cancel registration after the event has already passed.');
    }
  }

  const cancelled = await Registration.findOneAndUpdate(
    {
      _id: existing._id,
      status: { $in: [REGISTRATION_STATUS.CONFIRMED, REGISTRATION_STATUS.WAITLISTED] },
    },
    {
      $set: {
        status: REGISTRATION_STATUS.CANCELLED,
        cancelledAt: new Date(),
      },
    },
    { new: false }
  );

  if (!cancelled) {
    throw createHttpError(400, 'This registration has already been cancelled.');
  }

  let promotedRegistration = null;
  if (cancelled.status === REGISTRATION_STATUS.CONFIRMED) {
    promotedRegistration = await promoteOnConfirmedVacancy(cancelled.eventId);
  }

  const updatedCancelled = await Registration.findById(cancelled._id);

  return {
    registration: updatedCancelled,
    promotedRegistration,
    message: promotedRegistration
      ? 'Registration cancelled. Earliest waitlisted student has been automatically promoted to CONFIRMED.'
      : 'Registration cancelled successfully.',
  };
}

module.exports = {
  computeWaitlistPosition,
  fillOpenSeatsFromWaitlist,
  registerStudentForEvent,
  cancelRegistrationRecord,
};
