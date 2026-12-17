const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const { generateToken } = require('../src/utils/generateToken');

function futureDate(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString();
}

describe('Events & Smart Recommendations API', () => {
  let adminToken;
  let studentToken;

  beforeEach(async () => {
    const admin = await User.create({
      name: 'Admin',
      email: 'admin@college.edu',
      password: 'Password123',
      role: 'admin',
    });
    adminToken = generateToken(admin);

    const student = await User.create({
      name: 'Tech Student',
      email: 'tech@college.edu',
      password: 'Password123',
      role: 'student',
      interests: ['Artificial Intelligence', 'Web Development'],
    });
    studentToken = generateToken(student);
  });

  test('Admin can create, update, and delete events while students cannot', async () => {
    const payload = {
      title: 'AI Innovation Workshop',
      description: 'Deep dive into modern machine learning pipelines.',
      category: 'Workshop',
      interestTags: ['Artificial Intelligence', 'Workshops'],
      date: futureDate(10),
      time: '10:00 AM',
      venue: 'Auditorium 1',
      capacity: 25,
      registrationDeadline: futureDate(8),
    };

    const forbidden = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${studentToken}`)
      .send(payload);
    expect(forbidden.status).toBe(403);

    const created = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload);
    expect(created.status).toBe(201);
    expect(created.body.event.title).toBe('AI Innovation Workshop');
    expect(created.body.event.interestTags).toEqual([
      'Artificial Intelligence',
      'Workshops',
    ]);

    const eventId = created.body.event._id;

    const updated = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ venue: 'Seminar Hall B', capacity: 30 });
    expect(updated.status).toBe(200);
    expect(updated.body.event.venue).toBe('Seminar Hall B');
    expect(updated.body.event.capacity).toBe(30);

    const deleted = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(deleted.status).toBe(200);

    const getDeleted = await request(app).get(`/api/events/${eventId}`);
    expect(getDeleted.status).toBe(404);
  });

  test('GET /api/events/recommended returns events sorted by match percentage or alternatives', async () => {
    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'AI & Web Fullstack Bootcamp',
        description: 'Build web applications powered by AI models.',
        category: 'Workshop',
        interestTags: ['Artificial Intelligence', 'Web Development'],
        date: futureDate(12),
        time: '11:00 AM',
        venue: 'Lab 101',
        capacity: 20,
        registrationDeadline: futureDate(10),
      });

    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Web & Robotics Hackathon',
        description: 'Mixed robotics and web dashboard engineering challenge.',
        category: 'Hackathon',
        interestTags: ['Web Development', 'Robotics'],
        date: futureDate(14),
        time: '09:00 AM',
        venue: 'Innovation Center',
        capacity: 20,
        registrationDeadline: futureDate(12),
      });

    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Inter-College Cricket Cup',
        description: 'Annual college sports tournament.',
        category: 'Sports',
        interestTags: ['Sports'],
        date: futureDate(9),
        time: '08:00 AM',
        venue: 'Main Ground',
        capacity: 40,
        registrationDeadline: futureDate(7),
      });

    const recRes = await request(app)
      .get('/api/events/recommended')
      .set('Authorization', `Bearer ${studentToken}`);

    expect(recRes.status).toBe(200);
    expect(recRes.body.hasMatches).toBe(true);
    expect(recRes.body.recommended).toHaveLength(2);
    expect(recRes.body.recommended[0].title).toBe('AI & Web Fullstack Bootcamp');
    expect(recRes.body.recommended[0].matchPercentage).toBe(100);
    expect(recRes.body.recommended[1].title).toBe('Web & Robotics Hackathon');
    expect(recRes.body.recommended[1].matchPercentage).toBe(50);

    // Student with non-matching interests receives upcoming alternatives
    const musicStudent = await User.create({
      name: 'Music Student',
      email: 'music@college.edu',
      password: 'Password123',
      role: 'student',
      interests: ['Cultural Activities'],
    });
    const musicToken = generateToken(musicStudent);

    const altRes = await request(app)
      .get('/api/events/recommended')
      .set('Authorization', `Bearer ${musicToken}`);

    expect(altRes.status).toBe(200);
    expect(altRes.body.hasMatches).toBe(false);
    expect(altRes.body.recommended).toHaveLength(0);
    expect(altRes.body.alternatives.length).toBe(3);
  });
});
