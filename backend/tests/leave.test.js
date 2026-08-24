const request = require('supertest');
const app = require('../src/server');
const prisma = require('../src/config/prisma');

describe('Doctor Leave Conflict & Notification API', () => {
  let adminToken;
  let patientToken;
  let patientUser;
  let doctorProfile;
  const leaveDateStr = '2026-12-07'; // Monday

  beforeAll(async () => {
    // Login Admin
    const adminRes = await request(app).post('/api/auth/login').send({
      email: 'admin@healthcare.com',
      password: 'Password123!',
    });
    adminToken = adminRes.body.data.token;

    // Register Patient
    const pRes = await request(app).post('/api/auth/register').send({
      name: 'Leave Test Patient',
      email: 'leave.patient@example.com',
      password: 'Password123!',
    });
    patientToken = pRes.body.data.token;
    patientUser = pRes.body.data.user;

    // Fetch Doctor Profile for Dr. Jenkins
    doctorProfile = await prisma.doctorProfile.findFirst({
      where: { user: { email: 'dr.jenkins@healthcare.com' } },
      include: { user: true },
    });

    // Clear any previous leave or appts for leaveDate
    const targetDate = new Date(leaveDateStr);
    targetDate.setUTCHours(0, 0, 0, 0);

    await prisma.appointment.deleteMany({
      where: { doctorId: doctorProfile.userId, appointmentDate: targetDate },
    });
    await prisma.doctorLeave.deleteMany({
      where: { doctorId: doctorProfile.id, leaveDate: targetDate },
    });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({
      where: { email: 'leave.patient@example.com' },
    });
    await prisma.$disconnect();
  });

  test('Admin marks doctor on leave -> Existing appointment marked DOCTOR_LEAVE -> Patient notified -> New bookings blocked', async () => {
    // 1. Patient books an appointment for leaveDate
    const bookRes = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({
        doctorId: doctorProfile.userId,
        date: leaveDateStr,
        startTime: '09:00',
        endTime: '09:30',
        symptoms: { mainSymptoms: 'Routine checkup prior to doctor leave' },
      });

    expect(bookRes.statusCode).toBe(201);
    const appointmentId = bookRes.body.data.id;

    // 2. Admin adds leave for doctor on leaveDate
    const leaveRes = await request(app)
      .post(`/api/admin/doctors/${doctorProfile.id}/leave`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        leaveDate: leaveDateStr,
        reason: 'Medical Conference Attendance',
      });

    expect(leaveRes.statusCode).toBe(201);
    expect(leaveRes.body.data.affectedAppointmentCount).toBe(1);
    expect(leaveRes.body.data.affectedAppointments[0].id).toBe(appointmentId);

    // 3. Verify appointment status in DB is DOCTOR_LEAVE
    const updatedAppt = await prisma.appointment.findUnique({
      where: { id: appointmentId },
    });
    expect(updatedAppt.status).toBe('DOCTOR_LEAVE');

    // 4. Verify outbox notification created for affected patient
    const notification = await prisma.notification.findFirst({
      where: {
        appointmentId,
        type: 'DOCTOR_LEAVE',
      },
    });
    expect(notification).toBeDefined();
    expect(notification.recipient).toBe(patientUser.email);

    // 5. Attempt new booking on leaveDate -> Expect 400 DOCTOR_ON_LEAVE
    const newBookRes = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({
        doctorId: doctorProfile.userId,
        date: leaveDateStr,
        startTime: '10:00',
        endTime: '10:30',
        symptoms: { mainSymptoms: 'New appointment on leave date' },
      });

    expect(newBookRes.statusCode).toBe(400);
    expect(newBookRes.body.code).toBe('DOCTOR_ON_LEAVE');
  });
});
