const request = require('supertest');
const app = require('../src/server');
const prisma = require('../src/config/prisma');

describe('Slot Hold Mechanism API', () => {
  let user1Token;
  let user2Token;
  let user1Id;
  let doctorUser;
  const testDate = '2026-11-10';
  const testStartTime = '14:00';
  const testEndTime = '14:30';

  beforeAll(async () => {
    doctorUser = await prisma.user.findFirst({
      where: { role: 'DOCTOR', email: 'dr.jenkins@healthcare.com' },
    });

    const res1 = await request(app).post('/api/auth/register').send({
      name: 'Hold User 1',
      email: 'hold.user1@example.com',
      password: 'Password123!',
    });
    user1Token = res1.body.data.token;
    user1Id = res1.body.data.user.id;

    const res2 = await request(app).post('/api/auth/register').send({
      name: 'Hold User 2',
      email: 'hold.user2@example.com',
      password: 'Password123!',
    });
    user2Token = res2.body.data.token;

    const dateObj = new Date(testDate);
    dateObj.setUTCHours(0, 0, 0, 0);
    await prisma.appointment.deleteMany({
      where: { doctorId: doctorUser.id, appointmentDate: dateObj, startTime: testStartTime },
    });
    await prisma.slotHold.deleteMany({
      where: { doctorId: doctorUser.id, appointmentDate: dateObj, startTime: testStartTime },
    });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({
      where: { email: { in: ['hold.user1@example.com', 'hold.user2@example.com'] } },
    });
    await prisma.$disconnect();
  });

  test('User 1 creates a slot hold -> User 2 is blocked -> Hold expires -> User 2 successfully books', async () => {
    // 1. User 1 holds slot
    const holdRes = await request(app)
      .post('/api/appointments/hold')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        doctorId: doctorUser.id,
        date: testDate,
        startTime: testStartTime,
        endTime: testEndTime,
      });

    expect(holdRes.statusCode).toBe(201);
    expect(holdRes.body.success).toBe(true);
    expect(holdRes.body.data.status).toBe('ACTIVE');

    // 2. User 2 attempts to book held slot -> Expect Blocked (409)
    const blockRes = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${user2Token}`)
      .send({
        doctorId: doctorUser.id,
        date: testDate,
        startTime: testStartTime,
        endTime: testEndTime,
        symptoms: { mainSymptoms: 'User 2 symptoms' },
      });

    expect(blockRes.statusCode).toBe(409);
    expect(blockRes.body.code).toBe('SLOT_HELD');

    // 3. Manually expire User 1 hold in DB to simulate 5-minute timeout
    const apptDate = new Date(testDate);
    apptDate.setUTCHours(0, 0, 0, 0);
    await prisma.slotHold.updateMany({
      where: { doctorId: doctorUser.id, appointmentDate: apptDate, startTime: testStartTime },
      data: { expiresAt: new Date(Date.now() - 1000) }, // Set past expiry
    });

    // 4. User 2 attempts to book after hold expiration -> Expect Success!
    const bookRes = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${user2Token}`)
      .send({
        doctorId: doctorUser.id,
        date: testDate,
        startTime: testStartTime,
        endTime: testEndTime,
        symptoms: { mainSymptoms: 'User 2 symptoms post expiration' },
      });

    expect(bookRes.statusCode).toBe(201);
    expect(bookRes.body.success).toBe(true);
    expect(bookRes.body.data.bookingReference).toBeDefined();
  });
});
