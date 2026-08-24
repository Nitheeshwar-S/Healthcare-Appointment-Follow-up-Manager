const bcrypt = require('bcryptjs');
const prisma = require('../config/prisma');
const notificationService = require('./notification.service');
const calendarService = require('./calendar.service');

class AdminService {
  async getDashboardStats() {
    const totalPatients = await prisma.user.count({ where: { role: 'PATIENT' } });
    const totalDoctors = await prisma.user.count({ where: { role: 'DOCTOR' } });
    const upcomingAppointments = await prisma.appointment.count({
      where: {
        appointmentDate: { gte: new Date() },
        status: { in: ['CONFIRMED', 'RESCHEDULED', 'PENDING'] },
      },
    });
    const cancelledAppointments = await prisma.appointment.count({
      where: { status: 'CANCELLED' },
    });
    const leaveConflicts = await prisma.appointment.count({
      where: { status: 'DOCTOR_LEAVE' },
    });
    const notificationFailures = await prisma.notification.count({
      where: { status: 'FAILED' },
    });

    return {
      totalPatients,
      totalDoctors,
      upcomingAppointments,
      cancelledAppointments,
      leaveConflicts,
      notificationFailures,
    };
  }

  async createDoctor({ name, email, password, phone, specialization, qualification, consultationDuration = 30, workingHours = [] }) {
    const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (existing) {
      const error = new Error('Email is already in use.');
      error.statusCode = 400;
      error.code = 'EMAIL_EXISTS';
      throw error;
    }

    const passwordHash = await bcrypt.hash(password, 10);

    // Default working hours Monday to Friday (1..5) 09:00 - 17:00 if empty
    const defaultHours = workingHours.length > 0 ? workingHours : [
      { dayOfWeek: 1, startTime: '09:00', endTime: '17:00' },
      { dayOfWeek: 2, startTime: '09:00', endTime: '17:00' },
      { dayOfWeek: 3, startTime: '09:00', endTime: '17:00' },
      { dayOfWeek: 4, startTime: '09:00', endTime: '17:00' },
      { dayOfWeek: 5, startTime: '09:00', endTime: '17:00' },
    ];

    const user = await prisma.user.create({
      data: {
        name,
        email: email.toLowerCase(),
        passwordHash,
        phone,
        role: 'DOCTOR',
        doctorProfile: {
          create: {
            specialization,
            qualification,
            consultationDuration,
            active: true,
            workingHours: {
              create: defaultHours.map((wh) => ({
                dayOfWeek: wh.dayOfWeek,
                startTime: wh.startTime,
                endTime: wh.endTime,
              })),
            },
          },
        },
      },
      include: {
        doctorProfile: { include: { workingHours: true } },
      },
    });

    const { passwordHash: _, ...sanitized } = user;
    return sanitized;
  }

  async updateDoctor(doctorId, { name, email, phone, active, specialization, qualification, consultationDuration }) {
    const doctorProfile = await prisma.doctorProfile.findUnique({ where: { id: doctorId } });
    if (!doctorProfile) {
      const error = new Error('Doctor profile not found.');
      error.statusCode = 404;
      error.code = 'DOCTOR_NOT_FOUND';
      throw error;
    }

    if (name || email || phone) {
      await prisma.user.update({
        where: { id: doctorProfile.userId },
        data: {
          ...(name && { name }),
          ...(email && { email: email.toLowerCase() }),
          ...(phone && { phone }),
        },
      });
    }

    return await prisma.doctorProfile.update({
      where: { id: doctorId },
      data: {
        ...(active !== undefined && { active }),
        ...(specialization && { specialization }),
        ...(qualification && { qualification }),
        ...(consultationDuration && { consultationDuration }),
      },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
        workingHours: true,
      },
    });
  }

  async updateWorkingHours(doctorId, workingHours) {
    const doctorProfile = await prisma.doctorProfile.findUnique({ where: { id: doctorId } });
    if (!doctorProfile) {
      const error = new Error('Doctor profile not found.');
      error.statusCode = 404;
      error.code = 'DOCTOR_NOT_FOUND';
      throw error;
    }

    await prisma.doctorWorkingHour.deleteMany({ where: { doctorId } });

    if (workingHours && workingHours.length > 0) {
      await prisma.doctorWorkingHour.createMany({
        data: workingHours.map((wh) => ({
          doctorId,
          dayOfWeek: wh.dayOfWeek,
          startTime: wh.startTime,
          endTime: wh.endTime,
        })),
      });
    }

    return await prisma.doctorProfile.findUnique({
      where: { id: doctorId },
      include: { workingHours: true },
    });
  }

  async addDoctorLeave(doctorId, { leaveDate, reason }) {
    const doctorProfile = await prisma.doctorProfile.findUnique({
      where: { id: doctorId },
      include: { user: true },
    });

    if (!doctorProfile) {
      const error = new Error('Doctor profile not found.');
      error.statusCode = 404;
      error.code = 'DOCTOR_NOT_FOUND';
      throw error;
    }

    const targetLeaveDate = new Date(leaveDate);
    targetLeaveDate.setUTCHours(0, 0, 0, 0);

    // 1. Transaction to create leave & update affected appointments
    const { leave, affectedAppointments } = await prisma.$transaction(async (tx) => {
      // Upsert leave
      const newLeave = await tx.doctorLeave.upsert({
        where: {
          doctorId_leaveDate: { doctorId, leaveDate: targetLeaveDate },
        },
        update: { reason },
        create: { doctorId, leaveDate: targetLeaveDate, reason },
      });

      // Find all affected appointments for doctor on leave date
      const affected = await tx.appointment.findMany({
        where: {
          doctorId: doctorProfile.userId,
          appointmentDate: targetLeaveDate,
          status: { in: ['CONFIRMED', 'PENDING', 'RESCHEDULED'] },
        },
        include: { patient: true, doctor: true },
      });

      // Update status to DOCTOR_LEAVE
      if (affected.length > 0) {
        await tx.appointment.updateMany({
          where: {
            id: { in: affected.map((a) => a.id) },
          },
          data: { status: 'DOCTOR_LEAVE' },
        });
      }

      return { leave: newLeave, affectedAppointments: affected };
    });

    const dateStr = targetLeaveDate.toISOString().split('T')[0];

    // 2. Queue notifications & calendar event updates for all affected patients
    for (const appt of affectedAppointments) {
      const patientEmailTemplate = notificationService.buildDoctorLeaveEmail({
        patientName: appt.patient.name,
        doctorName: appt.doctor.name,
        date: dateStr,
        startTime: appt.startTime,
        bookingRef: appt.bookingReference,
      });

      await notificationService.queueNotification({
        userId: appt.patientId,
        appointmentId: appt.id,
        type: 'DOCTOR_LEAVE',
        recipient: appt.patient.email,
        ...patientEmailTemplate,
      });

      // Delete calendar event
      calendarService.deleteAppointmentEvent(appt.id).catch((e) =>
        console.warn(`Async Calendar delete on doctor leave error: ${e.message}`)
      );
    }

    return {
      leave,
      affectedAppointmentCount: affectedAppointments.length,
      affectedAppointments: affectedAppointments.map((a) => ({
        id: a.id,
        bookingReference: a.bookingReference,
        patientName: a.patient.name,
        patientEmail: a.patient.email,
        startTime: a.startTime,
        endTime: a.endTime,
        status: 'DOCTOR_LEAVE',
      })),
    };
  }

  async removeDoctorLeave(doctorId, leaveId) {
    return await prisma.doctorLeave.delete({
      where: { id: leaveId, doctorId },
    });
  }

  async getAllPatients() {
    return await prisma.user.findMany({
      where: { role: 'PATIENT' },
      include: { patientProfile: true, _count: { select: { patientAppointments: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getAllAppointments() {
    return await prisma.appointment.findMany({
      include: {
        patient: { select: { id: true, name: true, email: true, phone: true } },
        doctor: { select: { id: true, name: true, email: true, phone: true }, include: { doctorProfile: true } },
        preVisitSummary: true,
        consultation: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getNotificationsLog() {
    return await prisma.notification.findMany({
      include: { user: { select: { name: true, email: true } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }
}

module.exports = new AdminService();
