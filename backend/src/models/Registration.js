const mongoose = require('mongoose');

const REGISTRATION_STATUS = {
  CONFIRMED: 'CONFIRMED',
  WAITLISTED: 'WAITLISTED',
  CANCELLED: 'CANCELLED',
};

const registrationSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
    },
    registrationId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    registrationDate: {
      type: Date,
      default: Date.now,
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(REGISTRATION_STATUS),
      default: REGISTRATION_STATUS.CONFIRMED,
      required: true,
    },
    promotedAt: {
      type: Date,
      default: null,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
  },
  {
    versionKey: false,
  }
);

// Prevent duplicate active (CONFIRMED or WAITLISTED) registrations per student & event
registrationSchema.index(
  { studentId: 1, eventId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: [REGISTRATION_STATUS.CONFIRMED, REGISTRATION_STATUS.WAITLISTED] },
    },
  }
);

// FIFO waitlist ordering index
registrationSchema.index({ eventId: 1, status: 1, registrationDate: 1, _id: 1 });
registrationSchema.index({ studentId: 1, registrationDate: -1 });

const Registration = mongoose.model('Registration', registrationSchema);

module.exports = {
  Registration,
  REGISTRATION_STATUS,
};
