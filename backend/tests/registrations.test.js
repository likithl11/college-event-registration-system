const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const Event = require('../src/models/Event');
const { Registration } = require('../src/models/Registration');
const { generateToken } = require('../src/utils/generateToken');

function offsetDays(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
}

describe('Event Registration, Capacity, Duplicate Prevention & Auto Waitlist', () => {
  let admin;
  let adminToken;

  async function createStudent(name, email, interests = ['Coding']) {
    const student = await User.create({
      name,
      email,
      password: 'Password123',
      role: 'student',
      interests,
    });
    return { student, token: generateToken(student) };
  }

  async function createEvent(overrides = {}) {
    return Event.create({
      title: 'Concurrency & Cloud Workshop',
      description: 'Learn scalable APIs, Docker, and database locking.',
      category: 'Workshop',
      interestTags: ['Coding', 'Workshops'],
      date: offsetDays(10),
      time: '10:00 AM',
      venue: 'Room 204',
      capacity: 2,
      registrationDeadline: offsetDays(5),
      createdBy: admin._id,
      ...overrides,
    });
  }

  beforeEach(async () => {
    admin = await User.create({
      name: 'Admin User',
      email: 'admin@college.edu',
      password: 'Password123',
      role: 'admin',
    });
    adminToken = generateToken(admin);
  });

  test('Student registers successfully, gets unique registrationId, and duplicate registration is blocked', async () => {
    const event = await createEvent({ capacity: 5 });
    const s1 = await createStudent('Student One', 's1@college.edu');

    const first = await request(app)
      .post('/api/registrations')
      .set('Authorization', `Bearer ${s1.token}`)
      .send({ eventId: event._id.toString() });

    expect(first.status).toBe(201);
    expect(first.body.registration.status).toBe('CONFIRMED');
    expect(first.body.registration.registrationId).toMatch(/^REG-\d{4}-[A-F0-9]{8}$/);
    expect(first.body.waitlistPosition).toBeNull();

    const duplicate = await request(app)
      .post('/api/registrations')
      .set('Authorization', `Bearer ${s1.token}`)
      .send({ eventId: event._id.toString() });

    expect(duplicate.status).toBe(409);
  });

  test('Rejects registration after registrationDeadline', async () => {
    const expiredEvent = await createEvent({
      title: 'Expired Deadline Event',
      registrationDeadline: offsetDays(-1),
    });
    const s1 = await createStudent('Late Student', 'late@college.edu');

    const res = await request(app)
      .post('/api/registrations')
      .set('Authorization', `Bearer ${s1.token}`)
      .send({ eventId: expiredEvent._id.toString() });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/deadline/i);
  });

  test('Places overflow students on FIFO waitlist, prevents duplicate waitlist, and auto-promotes on cancellation', async () => {
    const event = await createEvent({ capacity: 2 });
    const s1 = await createStudent('S1', 's1@college.edu');
    const s2 = await createStudent('S2', 's2@college.edu');
    const s3 = await createStudent('S3', 's3@college.edu');
    const s4 = await createStudent('S4', 's4@college.edu');

    // Fill capacity (2 seats)
    const r1 = await request(app)
      .post('/api/registrations')
      .set('Authorization', `Bearer ${s1.token}`)
      .send({ eventId: event._id.toString() });
    const r2 = await request(app)
      .post('/api/registrations')
      .set('Authorization', `Bearer ${s2.token}`)
      .send({ eventId: event._id.toString() });

    expect(r1.body.registration.status).toBe('CONFIRMED');
    expect(r2.body.registration.status).toBe('CONFIRMED');

    // Next two go to FIFO waitlist
    const r3 = await request(app)
      .post('/api/registrations')
      .set('Authorization', `Bearer ${s3.token}`)
      .send({ eventId: event._id.toString() });
    const r4 = await request(app)
      .post('/api/registrations')
      .set('Authorization', `Bearer ${s4.token}`)
      .send({ eventId: event._id.toString() });

    expect(r3.status).toBe(201);
    expect(r3.body.registration.status).toBe('WAITLISTED');
    expect(r3.body.waitlistPosition).toBe(1);

    expect(r4.status).toBe(201);
    expect(r4.body.registration.status).toBe('WAITLISTED');
    expect(r4.body.waitlistPosition).toBe(2);

    // Duplicate waitlist registration is rejected
    const dupWait = await request(app)
      .post('/api/registrations')
      .set('Authorization', `Bearer ${s3.token}`)
      .send({ eventId: event._id.toString() });
    expect(dupWait.status).toBe(409);

    // S1 cancels -> S3 (#1 on waitlist) must automatically become CONFIRMED, S4 moves to #1
    const cancelRes = await request(app)
      .patch(`/api/registrations/${r1.body.registration._id}/cancel`)
      .set('Authorization', `Bearer ${s1.token}`);

    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.registration.status).toBe('CANCELLED');
    expect(cancelRes.body.promotedRegistration).toBeTruthy();
    expect(cancelRes.body.promotedRegistration._id).toBe(r3.body.registration._id);
    expect(cancelRes.body.promotedRegistration.status).toBe('CONFIRMED');

    // Verify S3 dashboard shows CONFIRMED and S4 shows waitlistPosition #1
    const s3My = await request(app)
      .get('/api/registrations/my')
      .set('Authorization', `Bearer ${s3.token}`);
    expect(s3My.body.registrations[0].status).toBe('CONFIRMED');
    expect(s3My.body.registrations[0].waitlistPosition).toBeNull();

    const s4My = await request(app)
      .get('/api/registrations/my')
      .set('Authorization', `Bearer ${s4.token}`);
    expect(s4My.body.registrations[0].status).toBe('WAITLISTED');
    expect(s4My.body.registrations[0].waitlistPosition).toBe(1);

    // Admin dashboard accurately reflects confirmed, waitlisted, and 0 available seats
    const adminDash = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(adminDash.status).toBe(200);
    expect(adminDash.body.stats.totalConfirmed).toBe(2);
    expect(adminDash.body.stats.totalWaitlisted).toBe(1);
    expect(adminDash.body.stats.totalAvailableSeats).toBe(0);
    expect(adminDash.body.eventStats[0].matchingStudentsCount).toBe(4);
  });

  test('Handles simultaneous concurrent registrations safely without exceeding capacity', async () => {
    const capacity = 3;
    const event = await createEvent({ capacity });

    const students = await Promise.all(
      Array.from({ length: 8 }, (_, idx) =>
        createStudent(`Concurrent ${idx}`, `c${idx}@college.edu`)
      )
    );

    const responses = await Promise.all(
      students.map(({ token }) =>
        request(app)
          .post('/api/registrations')
          .set('Authorization', `Bearer ${token}`)
          .send({ eventId: event._id.toString() })
      )
    );

    expect(responses.every((r) => r.status === 201)).toBe(true);

    const confirmedCount = await Registration.countDocuments({
      eventId: event._id,
      status: 'CONFIRMED',
    });
    const waitlistedCount = await Registration.countDocuments({
      eventId: event._id,
      status: 'WAITLISTED',
    });
    const refreshedEvent = await Event.findById(event._id);

    expect(confirmedCount).toBe(capacity);
    expect(waitlistedCount).toBe(5);
    expect(refreshedEvent.confirmedCount).toBe(capacity);
  });

  test('Admin increasing capacity auto-promotes waitlisted students and allows re-registration after cancel', async () => {
    const event = await createEvent({ capacity: 1 });
    const s1 = await createStudent('S1', 're1@college.edu');
    const s2 = await createStudent('S2', 're2@college.edu');

    const r1 = await request(app)
      .post('/api/registrations')
      .set('Authorization', `Bearer ${s1.token}`)
      .send({ eventId: event._id.toString() });
    const r2 = await request(app)
      .post('/api/registrations')
      .set('Authorization', `Bearer ${s2.token}`)
      .send({ eventId: event._id.toString() });

    expect(r1.body.registration.status).toBe('CONFIRMED');
    expect(r2.body.registration.status).toBe('WAITLISTED');

    // Admin increases capacity from 1 to 2 -> S2 automatically promoted
    const updateRes = await request(app)
      .put(`/api/events/${event._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ capacity: 2 });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.promotedCount).toBe(1);

    const adminRegs = await request(app)
      .get(`/api/admin/registrations?eventId=${event._id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminRegs.status).toBe(200);
    expect(adminRegs.body.registrations.every((r) => r.status === 'CONFIRMED')).toBe(true);

    // S1 cancels and then re-registers cleanly
    await request(app)
      .patch(`/api/registrations/${r1.body.registration._id}/cancel`)
      .set('Authorization', `Bearer ${s1.token}`);

    const reRegister = await request(app)
      .post('/api/registrations')
      .set('Authorization', `Bearer ${s1.token}`)
      .send({ eventId: event._id.toString() });

    expect(reRegister.status).toBe(201);
    expect(reRegister.body.registration.status).toBe('CONFIRMED');
    expect(reRegister.body.registration.registrationId).not.toBe(
      r1.body.registration.registrationId
    );
  });

  test('GET /api/health and /api/meta/options return expected service metadata', async () => {
    const health = await request(app).get('/api/health');
    expect(health.status).toBe(200);
    expect(health.body.status).toBe('ok');
    expect(health.body.database).toBe('connected');

    const meta = await request(app).get('/api/meta/options');
    expect(meta.status).toBe(200);
    expect(meta.body.interests).toContain('Artificial Intelligence');
    expect(meta.body.categories).toContain('Hackathon');
  });
});
