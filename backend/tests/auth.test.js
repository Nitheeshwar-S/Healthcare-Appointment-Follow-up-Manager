const request = require('supertest');
const app = require('../src/server');
const prisma = require('../src/config/prisma');

describe('Authentication & Authorization API', () => {
  const testPatient = {
    name: 'Test Patient Auth',
    email: 'test.patient.auth@example.com',
    password: 'Password123!',
    phone: '+1-555-9999',
  };

  afterAll(async () => {
    await prisma.user.deleteMany({
      where: { email: testPatient.email },
    });
    await prisma.$disconnect();
  });

  test('POST /api/auth/register - Should register a new patient successfully', async () => {
    const res = await request(app).post('/api/auth/register').send(testPatient);
    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe(testPatient.email);
    expect(res.body.data.token).toBeDefined();
  });

  test('POST /api/auth/register - Should fail when registering duplicate email', async () => {
    const res = await request(app).post('/api/auth/register').send(testPatient);
    expect(res.statusCode).toBe(400);
    expect(res.body.code).toBe('EMAIL_EXISTS');
  });

  test('POST /api/auth/login - Should login patient with valid credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: testPatient.email,
      password: testPatient.password,
    });
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeDefined();
  });

  test('POST /api/auth/login - Should reject invalid password', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: testPatient.email,
      password: 'WrongPassword!',
    });
    expect(res.statusCode).toBe(401);
    expect(res.body.code).toBe('INVALID_CREDENTIALS');
  });

  test('GET /api/auth/me - Should return current user profile with valid Bearer token', async () => {
    const loginRes = await request(app).post('/api/auth/login').send({
      email: testPatient.email,
      password: testPatient.password,
    });
    const token = loginRes.body.data.token;

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(meRes.statusCode).toBe(200);
    expect(meRes.body.data.email).toBe(testPatient.email);
  });
});
