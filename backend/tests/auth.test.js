const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');

describe('Authentication & RBAC API', () => {
  test('POST /api/auth/signup creates student with hashed password, interests, and JWT', async () => {
    const res = await request(app)
      .post('/api/auth/signup')
      .send({
        name: 'Priya Nair',
        email: 'priya@college.edu',
        password: 'Password123',
        interests: ['Artificial Intelligence', 'Web Development', 'artificial intelligence'],
      });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.email).toBe('priya@college.edu');
    expect(res.body.user.role).toBe('student');
    expect(res.body.user.interests).toEqual([
      'Artificial Intelligence',
      'Web Development',
    ]);
    expect(res.body.user.password).toBeUndefined();

    const stored = await User.findOne({ email: 'priya@college.edu' }).select('+password');
    expect(stored.password).not.toBe('Password123');
    expect(stored.password.startsWith('$2')).toBe(true);
  });

  test('POST /api/auth/signup rejects duplicate email', async () => {
    await User.create({
      name: 'First Student',
      email: 'dup@college.edu',
      password: 'Password123',
      role: 'student',
    });

    const res = await request(app)
      .post('/api/auth/signup')
      .send({
        name: 'Second Student',
        email: 'dup@college.edu',
        password: 'Password123',
      });

    expect(res.status).toBe(409);
  });

  test('POST /api/auth/login authenticates student and admin and rejects invalid credentials', async () => {
    await User.create({
      name: 'Admin User',
      email: 'admin@college.edu',
      password: 'AdminPassword123',
      role: 'admin',
    });

    const validRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@college.edu', password: 'AdminPassword123' });

    expect(validRes.status).toBe(200);
    expect(validRes.body.user.role).toBe('admin');
    expect(validRes.body.token).toBeTruthy();

    const invalidRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@college.edu', password: 'WrongPassword' });

    expect(invalidRes.status).toBe(401);
  });

  test('Protected admin routes reject unauthenticated users and student tokens', async () => {
    const unauthRes = await request(app).get('/api/admin/dashboard');
    expect(unauthRes.status).toBe(401);

    const signupRes = await request(app)
      .post('/api/auth/signup')
      .send({
        name: 'Student One',
        email: 'student1@college.edu',
        password: 'Password123',
      });

    const studentRes = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${signupRes.body.token}`);

    expect(studentRes.status).toBe(403);
  });

  test('PUT /api/auth/interests updates logged-in student interests', async () => {
    const signupRes = await request(app)
      .post('/api/auth/signup')
      .send({
        name: 'Student Two',
        email: 'student2@college.edu',
        password: 'Password123',
        interests: ['Coding'],
      });

    const updateRes = await request(app)
      .put('/api/auth/interests')
      .set('Authorization', `Bearer ${signupRes.body.token}`)
      .send({ interests: ['Robotics', 'Hackathons'] });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.user.interests).toEqual(['Robotics', 'Hackathons']);
  });
});
