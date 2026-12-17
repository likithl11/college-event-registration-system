const Event = require('../models/Event');
const { Registration, REGISTRATION_STATUS } = require('../models/Registration');
const { normalizeInterests } = require('../constants/interests');
const { calculateEventMatch, buildRecommendations } = require('../utils/matching');
const {
  computeWaitlistPosition,
  fillOpenSeatsFromWaitlist,
} = require('../services/registrationService');

/**
 * Helper to enrich a list of event documents with waitlist counts,
 * optional student match percentages, and active registration status.
 */
async function enrichEventsForViewer(events, user) {
  if (!events.length) return [];

  const eventIds = events.map((e) => e._id);

  const waitlistAgg = await Registration.aggregate([
    {
      $match: {
        eventId: { $in: eventIds },
        status: REGISTRATION_STATUS.WAITLISTED,
      },
    },
    {
      $group: {
        _id: '$eventId',
        count: { $sum: 1 },
      },
    },
  ]);

  const waitlistMap = new Map(
    waitlistAgg.map((item) => [item._id.toString(), item.count])
  );

  const myRegMap = new Map();
  if (user && user.role === 'student') {
    const myRegs = await Registration.find({
      studentId: user._id,
      eventId: { $in: eventIds },
      status: { $in: [REGISTRATION_STATUS.CONFIRMED, REGISTRATION_STATUS.WAITLISTED] },
    });

    for (const reg of myRegs) {
      const waitlistPosition = await computeWaitlistPosition(reg);
      myRegMap.set(reg.eventId.toString(), {
        _id: reg._id,
        registrationId: reg.registrationId,
        status: reg.status,
        registrationDate: reg.registrationDate,
        waitlistPosition,
      });
    }
  }

  return events.map((doc) => {
    const plain = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
    const idStr = plain._id.toString();
    const availableSeats = Math.max(0, (plain.capacity || 0) - (plain.confirmedCount || 0));
    const waitlistedCount = waitlistMap.get(idStr) || 0;

    let matchPercentage = null;
    let matchedTags = [];
    if (user && user.role === 'student') {
      if (typeof plain.matchPercentage === 'number') {
        matchPercentage = plain.matchPercentage;
        matchedTags = plain.matchedTags || [];
      } else {
        const match = calculateEventMatch(user.interests || [], plain.interestTags || []);
        matchPercentage = match.matchPercentage;
        matchedTags = match.matchedTags;
      }
    }

    return {
      ...plain,
      availableSeats,
      waitlistedCount,
      matchPercentage,
      matchedTags,
      myRegistration: myRegMap.get(idStr) || null,
    };
  });
}

function getStartOfToday() {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  return start;
}

/**
 * GET /api/events
 * Lists events with optional search, category, interest tag, availability, and sort filters.
 */
async function getEvents(req, res, next) {
  try {
    const { search, category, interest, upcoming, availability, sort } = req.query;

    const filter = {};

    if (upcoming === 'true') {
      filter.date = { $gte: getStartOfToday() };
    }

    if (category && category !== 'All') {
      filter.category = category;
    }

    if (interest && interest !== 'All') {
      filter.interestTags = { $in: [interest] };
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { title: regex },
        { description: regex },
        { venue: regex },
        { category: regex },
        { interestTags: regex },
      ];
    }

    if (availability === 'open') {
      filter.$expr = { $lt: ['$confirmedCount', '$capacity'] };
      filter.registrationDeadline = { $gte: new Date() };
    } else if (availability === 'waitlist') {
      filter.$expr = { $gte: ['$confirmedCount', '$capacity'] };
      filter.registrationDeadline = { $gte: new Date() };
    }

    const events = await Event.find(filter).sort({ date: 1, createdAt: -1 });
    let enriched = await enrichEventsForViewer(events, req.user);

    if (sort === 'match' && req.user?.role === 'student') {
      enriched = enriched.sort((a, b) => (b.matchPercentage || 0) - (a.matchPercentage || 0));
    } else if (sort === 'popular') {
      enriched = enriched.sort((a, b) => (b.confirmedCount || 0) - (a.confirmedCount || 0));
    }

    return res.status(200).json({ events: enriched });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/events/recommended
 * Returns personalized Smart Event Match recommendations sorted highest-to-lowest,
 * or upcoming alternative events when there are no direct interest matches.
 */
async function getRecommendedEvents(req, res, next) {
  try {
    const upcomingEvents = await Event.find({
      date: { $gte: getStartOfToday() },
    }).sort({ date: 1 });

    const { hasMatches, recommended, alternatives } = buildRecommendations(
      req.user.interests || [],
      upcomingEvents
    );

    const enrichedRecommended = await enrichEventsForViewer(recommended, req.user);
    const enrichedAlternatives = await enrichEventsForViewer(alternatives, req.user);

    return res.status(200).json({
      hasMatches,
      studentInterests: req.user.interests || [],
      recommended: enrichedRecommended,
      alternatives: enrichedAlternatives,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/events/:id
 * Returns full details for a single event.
 */
async function getEventById(req, res, next) {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ message: 'Event not found.' });
    }

    const [enriched] = await enrichEventsForViewer([event], req.user);
    return res.status(200).json({ event: enriched });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/events
 * Admin: Creates a new college event.
 */
async function createEvent(req, res, next) {
  try {
    const {
      title,
      description,
      category,
      interestTags,
      date,
      time,
      venue,
      capacity,
      registrationDeadline,
      image,
    } = req.body;

    if (
      !title ||
      !description ||
      !category ||
      !date ||
      !time ||
      !venue ||
      capacity === undefined ||
      !registrationDeadline
    ) {
      return res.status(400).json({
        message: 'Please provide all required event fields.',
      });
    }

    const parsedCapacity = Number(capacity);
    if (!Number.isInteger(parsedCapacity) || parsedCapacity < 1) {
      return res.status(400).json({
        message: 'Capacity must be a positive whole number.',
      });
    }

    const parsedDate = new Date(date);
    const parsedDeadline = new Date(registrationDeadline);
    if (Number.isNaN(parsedDate.getTime()) || Number.isNaN(parsedDeadline.getTime())) {
      return res.status(400).json({
        message: 'Please provide valid event date and registration deadline values.',
      });
    }

    const event = await Event.create({
      title: String(title).trim(),
      description: String(description).trim(),
      category: String(category).trim(),
      interestTags: normalizeInterests(interestTags),
      date: parsedDate,
      time: String(time).trim(),
      venue: String(venue).trim(),
      capacity: parsedCapacity,
      registrationDeadline: parsedDeadline,
      image: image ? String(image).trim() : '',
      createdBy: req.user._id,
    });

    return res.status(201).json({
      message: 'Event created successfully.',
      event,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PUT /api/events/:id
 * Admin: Updates an existing event. If capacity increases, promotes waitlisted students.
 */
async function updateEvent(req, res, next) {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ message: 'Event not found.' });
    }

    const {
      title,
      description,
      category,
      interestTags,
      date,
      time,
      venue,
      capacity,
      registrationDeadline,
      image,
    } = req.body;

    if (capacity !== undefined) {
      const parsedCapacity = Number(capacity);
      if (!Number.isInteger(parsedCapacity) || parsedCapacity < 1) {
        return res.status(400).json({ message: 'Capacity must be a positive whole number.' });
      }
      if (parsedCapacity < event.confirmedCount) {
        return res.status(400).json({
          message: `Capacity cannot be less than currently confirmed registrations (${event.confirmedCount}).`,
        });
      }
      event.capacity = parsedCapacity;
    }

    if (title !== undefined) event.title = String(title).trim();
    if (description !== undefined) event.description = String(description).trim();
    if (category !== undefined) event.category = String(category).trim();
    if (interestTags !== undefined) event.interestTags = normalizeInterests(interestTags);
    if (date !== undefined) event.date = new Date(date);
    if (time !== undefined) event.time = String(time).trim();
    if (venue !== undefined) event.venue = String(venue).trim();
    if (registrationDeadline !== undefined) {
      event.registrationDeadline = new Date(registrationDeadline);
    }
    if (image !== undefined) event.image = String(image).trim();

    await event.save();

    // If capacity was expanded, automatically promote FIFO waitlisted students
    const promoted = await fillOpenSeatsFromWaitlist(event._id);
    const refreshed = await Event.findById(event._id);

    return res.status(200).json({
      message:
        promoted.length > 0
          ? `Event updated and ${promoted.length} waitlisted student(s) automatically promoted!`
          : 'Event updated successfully.',
      event: refreshed,
      promotedCount: promoted.length,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * DELETE /api/events/:id
 * Admin: Deletes an event and removes its associated registrations.
 */
async function deleteEvent(req, res, next) {
  try {
    const event = await Event.findByIdAndDelete(req.params.id);
    if (!event) {
      return res.status(404).json({ message: 'Event not found.' });
    }

    await Registration.deleteMany({ eventId: event._id });

    return res.status(200).json({
      message: 'Event and associated registrations deleted successfully.',
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getEvents,
  getRecommendedEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
};
