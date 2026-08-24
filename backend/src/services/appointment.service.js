const crypto = require('crypto');
const prisma = require('../config/prisma');
const llmService = require('./llm/llm.service');
const notificationService = require('./notification.service');
const calendarService = require('./calendar.service');
const slotHoldService = require('./slotHold.service');

class AppointmentService {
  async bookAppointment({ patientId, doctorId, date, startTime, endTime, symptoms }) {
    const appointmentDate = new Date(date);
    appointmentDate.setUTCHours(0, 0, 0, 0);

    // 1. Pre-validation checks
    const doctor = await prisma.user.findUnique({
      where: { id: doctorId },
      include: { doctorProfile: { include: { workingHours: true, leaves: true } } },
    });

    if (!doctor || doctor.role !== 'DOCTOR' || !doctor.doctorProfile || !doctor.doctorProfile.active) {
      const error = new Error('Doctor not found or inactive.');
      error.statusCode = 404;
      error.code = 'DOCTOR_NOT_FOUND';
      throw error;
    }

    // Check doctor leave
    const isOnLeave = doctor.doctorProfile.leaves.some((l) => {
      const lDate = new Date(l.leaveDate);
      lDate.setUTCHours(0, 0, 0, 0);
      return lDate.getTime() === appointmentDate.getTime();
    });

    if (isOnLeave) {
      const error = new Error('Doctor is on leave on the selected date.');
      error.statusCode = 400;
      error.code = 'DOCTOR_ON_LEAVE';
      throw error;
    }

    // Check working hours
    const dayOfWeek = appointmentDate.getUTCDay();
    const workingHour = doctor.doctorProfile.workingHours.find((wh) => wh.dayOfWeek === dayOfWeek);
    if (!workingHour) {
      const error = new Error('Doctor does not work on the selected day of week.');
      error.statusCode = 400;
      error.code = 'DOCTOR_NOT_WORKING';
      throw error;
    }

    // Clean up expired slot holds
    await slotHoldService.cleanupExpiredHolds();

    // Check slot hold by another user
    const activeHold = await prisma.slotHold.findFirst({
      where: {
        doctorId,
        appointmentDate,
        startTime,
        status: 'ACTIVE',
        expiresAt: { gt: new Date() },
        patientId: { not: patientId },
      },
    });

    if (activeHold) {
      const error = new Error('This slot is currently held by another patient.');
      error.statusCode = 409;
      error.code = 'SLOT_HELD';
      throw error;
    }

    const bookingReference = `REF-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

    // 2. DATABASE TRANSACTION WITH STRICT DOUBLE-BOOKING PREVENTION
    let appointment;
    try {
      appointment = await prisma.$transaction(async (tx) => {
        // Lock check via transaction isolation / unique check
        const existing = await tx.appointment.findFirst({
          where: {
            doctorId,
            appointmentDate,
            startTime,
            status: { in: ['CONFIRMED', 'PENDING'] },
          },
        });

        if (existing) {
          const error = new Error('This appointment slot has already been booked by another patient.');
          error.statusCode = 409;
          error.code = 'SLOT_UNAVAILABLE';
          throw error;
        }

        // Create appointment atomically
        const newAppt = await tx.appointment.create({
          data: {
            bookingReference,
            patientId,
            doctorId,
            appointmentDate,
            startTime,
            endTime,
            status: 'CONFIRMED',
            symptoms: symptoms || {},
          },
          include: {
            patient: true,
            doctor: true,
          },
        });

        // Release patient slot hold if present
        await tx.slotHold.updateMany({
          where: {
            doctorId,
            patientId,
            appointmentDate,
            startTime,
            status: 'ACTIVE',
          },
          data: { status: 'CONFIRMED' },
        });

        return newAppt;
      });
    } catch (err) {
      // Prisma unique constraint violation fallback
      if (err.code === 'P2002' || err.code === 'SLOT_UNAVAILABLE') {
        const error = new Error('This appointment slot is no longer available.');
        error.statusCode = 409;
        error.code = 'SLOT_UNAVAILABLE';
        throw error;
      }
      throw err;
    }

    // 3. POST-TRANSACTION ASYNC TASKS (Outbox, AI Summary, Calendar)
    // A. AI Pre-visit summary generation
    if (symptoms && (symptoms.mainSymptoms || symptoms.notes)) {
      this.generatePreVisitSummaryAsync(appointment.id, symptoms).catch((e) =>
        console.warn(`Async AI Pre-visit summary error: ${e.message}`)
      );
    }

    // B. Queue Notifications (Outbox Pattern)
    const formattedDate = appointmentDate.toISOString().split('T')[0];
    const patientConfirm = notificationService.buildBookingConfirmationEmail({
      patientName: appointment.patient.name,
      doctorName: appointment.doctor.name,
      date: formattedDate,
      startTime,
      bookingRef: appointment.bookingReference,
    });

    const doctorNotify = notificationService.buildBookingDoctorNotificationEmail({
      doctorName: appointment.doctor.name,
      patientName: appointment.patient.name,
      date: formattedDate,
      startTime,
      bookingRef: appointment.bookingReference,
    });

    await notificationService.queueNotification({
      userId: appointment.patientId,
      appointmentId: appointment.id,
      type: 'BOOKING_CONFIRMATION',
      recipient: appointment.patient.email,
      ...patientConfirm,
    });

    await notificationService.queueNotification({
      userId: appointment.doctorId,
      appointmentId: appointment.id,
      type: 'BOOKING_NOTIFICATION',
      recipient: appointment.doctor.email,
      ...doctorNotify,
    });

    // C. Calendar Event Async Sync
    calendarService.createAppointmentEvent(appointment.id).catch((e) =>
      console.warn(`Async Calendar creation error: ${e.message}`)
    );

    return appointment;
  }

  async generatePreVisitSummaryAsync(appointmentId, symptoms) {
    try {
      await prisma.preVisitSummary.upsert({
        where: { appointmentId },
        update: { generationStatus: 'PENDING' },
        create: {
          appointmentId,
          generationStatus: 'PENDING',
        },
      });

      const summaryData = await llmService.generatePreVisitSummary(symptoms);

      await prisma.preVisitSummary.update({
        where: { appointmentId },
        data: {
          urgencyLevel: summaryData.urgencyLevel || 'Low',
          chiefComplaint: summaryData.chiefComplaint || 'No details provided',
          suggestedQuestions: summaryData.suggestedQuestions || [],
          generationStatus: 'COMPLETED',
        },
      });
    } catch (error) {
      console.error(`[PreVisitSummary Fail] Appointment ${appointmentId}: ${error.message}`);
      await prisma.preVisitSummary.upsert({
        where: { appointmentId },
        update: {
          generationStatus: 'FAILED',
          errorMessage: error.message,
        },
        create: {
          appointmentId,
          generationStatus: 'FAILED',
          errorMessage: error.message,
        },
      });
    }
  }

  async retryPreVisitSummary(appointmentId) {
    const appointment = await prisma.appointment.findUnique({
      where: { id: appointmentId },
    });

    if (!appointment) {
      const error = new Error('Appointment not found.');
      error.statusCode = 404;
      error.code = 'APPOINTMENT_NOT_FOUND';
      throw error;
    }

    await this.generatePreVisitSummaryAsync(appointmentId, appointment.symptoms || {});
    return await prisma.preVisitSummary.findUnique({ where: { appointmentId } });
  }

  async getAppointmentsForUser(user) {
    const where = {};
    if (user.role === 'PATIENT') {
      where.patientId = user.id;
    } else if (user.role === 'DOCTOR') {
      where.doctorId = user.id;
    }

    return await prisma.appointment.findMany({
      where,
      include: {
        patient: { select: { id: true, name: true, email: true, phone: true } },
        doctor: { select: { id: true, name: true, email: true, phone: true }, include: { doctorProfile: true } },
        preVisitSummary: true,
        consultation: { include: { prescriptions: true, postVisitSummary: true } },
      },
      orderBy: [{ appointmentDate: 'desc' }, { startTime: 'desc' }],
    });
  }

  async getAppointmentById(id, requestingUser) {
    const appointment = await prisma.appointment.findUnique({
      where: { id },
      include: {
        patient: { select: { id: true, name: true, email: true, phone: true }, include: { patientProfile: true } },
        doctor: { select: { id: true, name: true, email: true, phone: true }, include: { doctorProfile: true } },
        preVisitSummary: true,
        consultation: { include: { prescriptions: true, postVisitSummary: true } },
      },
    });

    if (!appointment) {
      const error = new Error('Appointment not found.');
      error.statusCode = 404;
      error.code = 'APPOINTMENT_NOT_FOUND';
      throw error;
    }

    if (
      requestingUser.role !== 'ADMIN' &&
      appointment.patientId !== requestingUser.id &&
      appointment.doctorId !== requestingUser.id
    ) {
      const error = new Error('Forbidden access to appointment.');
      error.statusCode = 403;
      error.code = 'FORBIDDEN';
      throw error;
    }

    return appointment;
  }

  async cancelAppointment(appointmentId, requestingUser, reason) {
    const appointment = await prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: { patient: true, doctor: true },
    });

    if (!appointment) {
      const error = new Error('Appointment not found.');
      error.statusCode = 404;
      error.code = 'APPOINTMENT_NOT_FOUND';
      throw error;
    }

    if (
      requestingUser.role !== 'ADMIN' &&
      appointment.patientId !== requestingUser.id &&
      appointment.doctorId !== requestingUser.id
    ) {
      const error = new Error('Not authorized to cancel this appointment.');
      error.statusCode = 403;
      error.code = 'FORBIDDEN';
      throw error;
    }

    if (appointment.status === 'CANCELLED') {
      const error = new Error('Appointment is already cancelled.');
      error.statusCode = 400;
      error.code = 'APPOINTMENT_ALREADY_CANCELLED';
      throw error;
    }

    const updated = await prisma.appointment.update({
      where: { id: appointmentId },
      data: { status: 'CANCELLED' },
    });

    const formattedDate = appointment.appointmentDate.toISOString().split('T')[0];

    // Outbox notification
    const isPatientCancelling = requestingUser.id === appointment.patientId;

    const emailTemplate = notificationService.buildCancellationEmail({
      recipientName: isPatientCancelling ? appointment.doctor.name : appointment.patient.name,
      doctorName: appointment.doctor.name,
      date: formattedDate,
      startTime: appointment.startTime,
      bookingRef: appointment.bookingReference,
      isDoctor: !isPatientCancelling,
    });

    const notifyRecipientId = isPatientCancelling ? appointment.doctorId : appointment.patientId;
    const notifyRecipientEmail = isPatientCancelling ? appointment.doctor.email : appointment.patient.email;

    await notificationService.queueNotification({
      userId: notifyRecipientId,
      appointmentId: appointment.id,
      type: 'CANCELLATION',
      recipient: notifyRecipientEmail,
      ...emailTemplate,
    });

    // Calendar sync delete
    calendarService.deleteAppointmentEvent(appointment.id).catch((e) =>
      console.warn(`Async Calendar delete error: ${e.message}`)
    );

    return updated;
  }

  async rescheduleAppointment(appointmentId, requestingUser, newDate, newStartTime, newEndTime) {
    const appointment = await prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: { patient: true, doctor: true },
    });

    if (!appointment) {
      const error = new Error('Appointment not found.');
      error.statusCode = 404;
      error.code = 'APPOINTMENT_NOT_FOUND';
      throw error;
    }

    if (
      requestingUser.role !== 'ADMIN' &&
      appointment.patientId !== requestingUser.id &&
      appointment.doctorId !== requestingUser.id
    ) {
      const error = new Error('Not authorized to reschedule this appointment.');
      error.statusCode = 403;
      error.code = 'FORBIDDEN';
      throw error;
    }

    const newApptDate = new Date(newDate);
    newApptDate.setUTCHours(0, 0, 0, 0);

    // Double-booking check inside transaction
    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.appointment.findFirst({
        where: {
          doctorId: appointment.doctorId,
          appointmentDate: newApptDate,
          startTime: newStartTime,
          status: { in: ['CONFIRMED', 'PENDING'] },
          id: { not: appointmentId },
        },
      });

      if (existing) {
        const error = new Error('The requested new slot is not available.');
        error.statusCode = 409;
        error.code = 'SLOT_UNAVAILABLE';
        throw error;
      }

      return await tx.appointment.update({
        where: { id: appointmentId },
        data: {
          appointmentDate: newApptDate,
          startTime: newStartTime,
          endTime: newEndTime,
          status: 'RESCHEDULED',
        },
      });
    });

    const oldDateStr = appointment.appointmentDate.toISOString().split('T')[0];
    const newDateStr = newApptDate.toISOString().split('T')[0];

    // Queue reschedule notification
    const rescheduleEmail = notificationService.buildRescheduleEmail({
      patientName: appointment.patient.name,
      doctorName: appointment.doctor.name,
      oldDate: oldDateStr,
      oldTime: appointment.startTime,
      newDate: newDateStr,
      newTime: newStartTime,
      bookingRef: appointment.bookingReference,
    });

    await notificationService.queueNotification({
      userId: appointment.patientId,
      appointmentId: appointment.id,
      type: 'RESCHEDULE',
      recipient: appointment.patient.email,
      ...rescheduleEmail,
    });

    // Calendar sync update
    calendarService.updateAppointmentEvent(appointment.id).catch((e) =>
      console.warn(`Async Calendar update error: ${e.message}`)
    );

    return updated;
  }
}

module.exports = new AppointmentService();
