const request = require('supertest');
const app = require('../src/server');
const prisma = require('../src/config/prisma');

describe('CRITICAL: Concurrent Double-Booking Prevention', () => {
  let patient1Token;
  let patient2Token;
  let doctorUser;
  const testDate = '2026-10-15';
  const testStartTime = '11:00';
  const testEndTime = '11:30';

  beforeAll(async () => {
    // Fetch seeded doctor
    doctorUser = await prisma.user.findFirst({
      where: { role: 'DOCTOR', email: 'dr.jenkins@healthcare.com' },
    });

    // Create 2 test patients
    const p1Res = await request(app).post('/api/auth/register').send({
      name: 'Concurrent Patient A',
      email: 'concurrent.a@example.com',
      password: 'Password123!',
    });
    patient1Token = p1Res.body.data.token;

    const p2Res = await request(app).post('/api/auth/register').send({
      name: 'Concurrent Patient B',
      email: 'concurrent.b@example.com',
      password: 'Password123!',
    });
    patient2Token = p2Res.body.data.token;

    // Clear any pre-existing appts for this slot
    const dateObj = new Date(testDate);
    dateObj.setUTCHours(0, 0, 0, 0);
    await prisma.appointment.deleteMany({
      where: {
        doctorId: doctorUser.id,
        appointmentDate: dateObj,
        startTime: testStartTime,
      },
    });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({
      where: { email: { in: ['concurrent.a@example.com', 'concurrent.b@example.com'] } },
    });
    await prisma.$disconnect();
  });

  test('Simultaneous booking requests for the exact same slot must result in exactly 1 SUCCESS and 1 SLOT_UNAVAILABLE', async () => {
    const bookingPayload = {
      doctorId: doctorUser.id,
      date: testDate,
      startTime: testStartTime,
      endTime: testEndTime,
      symptoms: { mainSymptoms: 'Concurrent booking test symptoms' },
    };

    // Fire 2 parallel HTTP requests simultaneously
    const [res1, res2] = await Promise.all([
      request(app)
        .post('/api/appointments')
        .set('Authorization', `Bearer ${patient1Token}`)
        .send(bookingPayload),
      request(app)
        .post('/api/appointments')
        .set('Authorization', `Bearer ${patient2Token}`)
        .send(bookingPayload),
    ]);

    const statusCodes = [res1.statusCode, res2.statusCode].sort();
    
    // Exactly one must be 201 (Created) and the other must be 409 (Conflict)
    expect(statusCodes).toEqual([201, 409]);

    const successRes = res1.statusCode === 201 ? res1 : res2;
    const failRes = res1.statusCode === 409 ? res1 : res2;

    expect(successRes.body.success).toBe(true);
    expect(failRes.body.success).toBe(false);
    expect(failRes.body.code).toBe('SLOT_UNAVAILABLE');

    // Verify database contains EXACTLY 1 confirmed appointment for this slot
    const dbAppts = await prisma.appointment.findMany({
      where: {
        doctorId: doctorUser.id,
        appointmentDate: new Date(testDate),
        startTime: testStartTime,
        status: { in: ['CONFIRMED', 'PENDING'] },
      },
    });

    expect(dbAppts.length).toBe(1);
  });
});
