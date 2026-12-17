const Event = require('../models/Event');
const User = require('../models/User');
const { Registration, REGISTRATION_STATUS } = require('../models/Registration');
const { calculateEventMatch } = require('../utils/matching');
const { computeWaitlistPosition } = require('../services/registrationService');

/**
 * GET /api/admin/dashboard
 * Returns overall statistics and event-wise matching & registration metrics.
 */
async function getAdminDashboard(req, res, next) {
  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [events, students, registrations] = await Promise.all([
      Event.find({}).sort({ date: 1 }),
      User.find({ role: 'student' }).select('_id name email interests'),
      Registration.find({}),
    ]);

    const regStatsByEvent = new Map();
    const activeStudentIds = new Set();

    let totalConfirmed = 0;
    let totalWaitlisted = 0;
    let totalCancelled = 0;

    for (const reg of registrations) {
      const eventKey = reg.eventId.toString();
      if (!regStatsByEvent.has(eventKey)) {
        regStatsByEvent.set(eventKey, { confirmed: 0, waitlisted: 0, cancelled: 0 });
      }
      const bucket = regStatsByEvent.get(eventKey);

      if (reg.status === REGISTRATION_STATUS.CONFIRMED) {
        bucket.confirmed += 1;
        totalConfirmed += 1;
        activeStudentIds.add(reg.studentId.toString());
      } else if (reg.status === REGISTRATION_STATUS.WAITLISTED) {
        bucket.waitlisted += 1;
        totalWaitlisted += 1;
        activeStudentIds.add(reg.studentId.toString());
      } else if (reg.status === REGISTRATION_STATUS.CANCELLED) {
        bucket.cancelled += 1;
        totalCancelled += 1;
      }
    }

    let upcomingEvents = 0;
    let totalAvailableSeats = 0;

    const eventStats = events.map((event) => {
      const eventKey = event._id.toString();
      const counts = regStatsByEvent.get(eventKey) || {
        confirmed: 0,
        waitlisted: 0,
        cancelled: 0,
      };

      const confirmedCount = event.confirmedCount;
      const availableSeats = Math.max(0, event.capacity - confirmedCount);
      const isUpcoming = new Date(event.date) >= startOfToday;
      const isDeadlineOpen = new Date() <= new Date(event.registrationDeadline);

      if (isUpcoming) {
        upcomingEvents += 1;
        totalAvailableSeats += availableSeats;
      }

      // Compute event-wise interest matching across all platform students
      let matchingStudentsCount = 0;
      let matchScoreSum = 0;

      for (const student of students) {
        const { matchPercentage } = calculateEventMatch(
          student.interests || [],
          event.interestTags || []
        );
        if (matchPercentage > 0) {
          matchingStudentsCount += 1;
          matchScoreSum += matchPercentage;
        }
      }

      const avgMatchPercentage =
        matchingStudentsCount > 0
          ? Math.round(matchScoreSum / matchingStudentsCount)
          : 0;

      let statusLabel = 'Open';
      if (!isDeadlineOpen || new Date(event.date) < startOfToday) {
        statusLabel = 'Closed';
      } else if (availableSeats === 0) {
        statusLabel = 'Waitlist Only';
      }

      return {
        _id: event._id,
        title: event.title,
        category: event.category,
        interestTags: event.interestTags || [],
        date: event.date,
        time: event.time,
        venue: event.venue,
        capacity: event.capacity,
        confirmedCount,
        availableSeats,
        waitlistedCount: counts.waitlisted,
        cancelledCount: counts.cancelled,
        totalRegistrations: counts.confirmed + counts.waitlisted,
        fillPercentage: Math.min(100, Math.round((confirmedCount / event.capacity) * 100)),
        registrationDeadline: event.registrationDeadline,
        matchingStudentsCount,
        avgMatchPercentage,
        status: statusLabel,
      };
    });

    return res.status(200).json({
      stats: {
        totalEvents: events.length,
        upcomingEvents,
        totalStudents: students.length,
        totalRegisteredStudents: activeStudentIds.size,
        totalRegistrations: totalConfirmed + totalWaitlisted,
        totalConfirmed,
        totalWaitlisted,
        totalCancelled,
        totalAvailableSeats,
      },
      eventStats,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/admin/registrations
 * Returns all registrations with optional eventId, status, and search filters.
 */
async function getAllRegistrations(req, res, next) {
  try {
    const { eventId, status, search } = req.query;
    const query = {};

    if (eventId && eventId !== 'All') {
      query.eventId = eventId;
    }

    if (status && status !== 'All') {
      query.status = status;
    }

    const registrations = await Registration.find(query)
      .populate('studentId', 'name email interests')
      .populate('eventId', 'title category date time venue capacity confirmedCount')
      .sort({ registrationDate: 1 });

    let enriched = await Promise.all(
      registrations.map(async (reg) => {
        const plain = reg.toObject();
        const waitlistPosition = await computeWaitlistPosition(reg);
        return {
          ...plain,
          waitlistPosition,
        };
      })
    );

    if (search && search.trim()) {
      const needle = search.trim().toLowerCase();
      enriched = enriched.filter((item) => {
        const regId = (item.registrationId || '').toLowerCase();
        const studentName = (item.studentId?.name || '').toLowerCase();
        const studentEmail = (item.studentId?.email || '').toLowerCase();
        const eventTitle = (item.eventId?.title || '').toLowerCase();
        return (
          regId.includes(needle) ||
          studentName.includes(needle) ||
          studentEmail.includes(needle) ||
          eventTitle.includes(needle)
        );
      });
    }

    return res.status(200).json({ registrations: enriched });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getAdminDashboard,
  getAllRegistrations,
};
