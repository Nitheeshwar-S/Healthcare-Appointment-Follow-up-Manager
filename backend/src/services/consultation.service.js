const prisma = require('../config/prisma');
const llmService = require('./llm/llm.service');

class ConsultationService {
  async createConsultation({ doctorId, appointmentId, clinicalNotes, diagnosis, followUpInstructions, prescriptions = [] }) {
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

    if (appointment.doctorId !== doctorId) {
      const error = new Error('Doctor not authorized for this appointment.');
      error.statusCode = 403;
      error.code = 'FORBIDDEN';
      throw error;
    }

    // 1. Transaction to save consultation, prescriptions, update appointment status
    const consultation = await prisma.$transaction(async (tx) => {
      // Upsert consultation
      const newConsultation = await tx.consultation.upsert({
        where: { appointmentId },
        update: {
          clinicalNotes,
          diagnosis,
          followUpInstructions,
        },
        create: {
          appointmentId,
          clinicalNotes,
          diagnosis,
          followUpInstructions,
        },
      });

      // Clear existing prescriptions if updating
      await tx.prescription.deleteMany({
        where: { consultationId: newConsultation.id },
      });

      // Insert new prescriptions
      if (prescriptions && prescriptions.length > 0) {
        await tx.prescription.createMany({
          data: prescriptions.map((p) => ({
            consultationId: newConsultation.id,
            medicationName: p.medicationName,
            dosage: p.dosage,
            frequency: p.frequency,
            duration: p.duration,
            instructions: p.instructions || null,
          })),
        });
      }

      // Mark appointment COMPLETED
      await tx.appointment.update({
        where: { id: appointmentId },
        data: { status: 'COMPLETED' },
      });

      return await tx.consultation.findUnique({
        where: { id: newConsultation.id },
        include: { prescriptions: true, appointment: true },
      });
    });

    // 2. Schedule Medication Reminders
    const reminderService = require('./reminder.service');
    await reminderService.scheduleRemindersForConsultation(consultation.id, appointment.patientId);

    // 3. Trigger AI Post-Visit Summary Asynchronously
    this.generatePostVisitSummaryAsync(consultation.id, consultation, consultation.prescriptions).catch((e) =>
      console.warn(`Async AI Post-visit summary error: ${e.message}`)
    );

    return consultation;
  }

  async generatePostVisitSummaryAsync(consultationId, consultation, prescriptions) {
    try {
      await prisma.postVisitSummary.upsert({
        where: { consultationId },
        update: { generationStatus: 'PENDING' },
        create: { consultationId, generationStatus: 'PENDING' },
      });

      const summaryData = await llmService.generatePostVisitSummary(consultation, prescriptions);

      await prisma.postVisitSummary.update({
        where: { consultationId },
        data: {
          summary: summaryData.summary || 'Summary unavailable',
          medications: summaryData.medications || [],
          followUpSteps: summaryData.followUpSteps || [],
          generationStatus: 'COMPLETED',
        },
      });
    } catch (error) {
      console.error(`[PostVisitSummary Fail] Consultation ${consultationId}: ${error.message}`);
      await prisma.postVisitSummary.upsert({
        where: { consultationId },
        update: {
          generationStatus: 'FAILED',
          errorMessage: error.message,
        },
        create: {
          consultationId,
          generationStatus: 'FAILED',
          errorMessage: error.message,
        },
      });
    }
  }

  async retryPostVisitSummary(consultationId) {
    const consultation = await prisma.consultation.findUnique({
      where: { id: consultationId },
      include: { prescriptions: true },
    });

    if (!consultation) {
      const error = new Error('Consultation not found.');
      error.statusCode = 404;
      error.code = 'CONSULTATION_NOT_FOUND';
      throw error;
    }

    await this.generatePostVisitSummaryAsync(consultationId, consultation, consultation.prescriptions);
    return await prisma.postVisitSummary.findUnique({ where: { consultationId } });
  }

  async getConsultationByAppointment(appointmentId) {
    return await prisma.consultation.findUnique({
      where: { appointmentId },
      include: {
        prescriptions: true,
        postVisitSummary: true,
        appointment: {
          include: {
            doctor: { select: { id: true, name: true } },
            patient: { select: { id: true, name: true } },
            preVisitSummary: true,
          },
        },
      },
    });
  }
}

module.exports = new ConsultationService();
