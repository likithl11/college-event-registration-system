const { Registration, REGISTRATION_STATUS } = require('../models/Registration');
const {
  computeWaitlistPosition,
  registerStudentForEvent,
  cancelRegistrationRecord,
} = require('../services/registrationService');

/**
 * POST /api/registrations
 * Student registers for an event (CONFIRMED if seat available, else WAITLISTED).
 */
async function registerForEvent(req, res, next) {
  try {
    const { eventId } = req.body;
    if (!eventId) {
      return res.status(400).json({ message: 'eventId is required.' });
    }

    const result = await registerStudentForEvent(req.user._id, eventId);
    const populated = await Registration.findById(result.registration._id).populate(
      'eventId',
      'title category date time venue capacity confirmedCount registrationDeadline image interestTags'
    );

    return res.status(201).json({
      message: result.message,
      registration: {
        ...populated.toObject(),
        waitlistPosition: result.waitlistPosition,
      },
      waitlistPosition: result.waitlistPosition,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/registrations/my
 * Returns the logged-in student's registrations, waitlist positions, and dashboard summary.
 */
async function getMyRegistrations(req, res, next) {
  try {
    const registrations = await Registration.find({ studentId: req.user._id })
      .populate(
        'eventId',
        'title description category date time venue capacity confirmedCount registrationDeadline image interestTags'
      )
      .sort({ registrationDate: -1 });

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const enriched = await Promise.all(
      registrations.map(async (reg) => {
        const plain = reg.toObject();
        const waitlistPosition = await computeWaitlistPosition(reg);
        return {
          ...plain,
          waitlistPosition,
        };
      })
    );

    const summary = enriched.reduce(
      (acc, reg) => {
        if (reg.status !== REGISTRATION_STATUS.CANCELLED) {
          acc.totalActive += 1;
        }
        if (reg.status === REGISTRATION_STATUS.CONFIRMED) acc.confirmed += 1;
        if (reg.status === REGISTRATION_STATUS.WAITLISTED) acc.waitlisted += 1;
        if (reg.status === REGISTRATION_STATUS.CANCELLED) acc.cancelled += 1;

        if (reg.eventId) {
          const eventDate = new Date(reg.eventId.date);
          if (
            eventDate >= startOfToday &&
            reg.status !== REGISTRATION_STATUS.CANCELLED
          ) {
            acc.upcomingCount += 1;
          } else if (
            eventDate < startOfToday &&
            reg.status === REGISTRATION_STATUS.CONFIRMED
          ) {
            acc.historyCount += 1;
          }
        }
        return acc;
      },
      {
        total: enriched.length,
        totalActive: 0,
        confirmed: 0,
        waitlisted: 0,
        cancelled: 0,
        upcomingCount: 0,
        historyCount: 0,
      }
    );

    return res.status(200).json({
      summary,
      registrations: enriched,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/registrations/:id/cancel
 * Cancels a registration and promotes the earliest FIFO waitlisted student if needed.
 */
async function cancelRegistration(req, res, next) {
  try {
    const result = await cancelRegistrationRecord({
      registrationId: req.params.id,
      requesterId: req.user._id,
      isAdmin: req.user.role === 'admin',
    });

    return res.status(200).json({
      message: result.message,
      registration: result.registration,
      promotedRegistration: result.promotedRegistration,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  registerForEvent,
  getMyRegistrations,
  cancelRegistration,
};
