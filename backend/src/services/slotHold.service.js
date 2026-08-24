const env = require('../config/env');
const prisma = require('../config/prisma');

class SlotHoldService {
  async holdSlot({ doctorId, patientId, date, startTime, endTime }) {
    const appointmentDate = new Date(date);
    appointmentDate.setUTCHours(0, 0, 0, 0);

    // Clean up expired holds first
    await this.cleanupExpiredHolds();

    // Check if slot is already booked
    const existingAppointment = await prisma.appointment.findFirst({
      where: {
        doctorId,
        appointmentDate,
        startTime,
        status: { in: ['CONFIRMED', 'PENDING'] },
      },
    });

    if (existingAppointment) {
      const error = new Error('Slot is already booked.');
      error.statusCode = 409;
      error.code = 'SLOT_UNAVAILABLE';
      throw error;
    }

    // Check active non-expired holds by another patient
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
      const error = new Error('Slot is temporarily held by another user.');
      error.statusCode = 409;
      error.code = 'SLOT_HELD';
      throw error;
    }

    // Expiry duration
    const expiresAt = new Date(Date.now() + env.SLOT_HOLD_MINUTES * 60 * 1000);

    // Release any previous active holds for this patient at the same slot
    await prisma.slotHold.updateMany({
      where: {
        patientId,
        doctorId,
        appointmentDate,
        startTime,
        status: 'ACTIVE',
      },
      data: { status: 'RELEASED' },
    });

    return await prisma.slotHold.create({
      data: {
        doctorId,
        patientId,
        appointmentDate,
        startTime,
        endTime,
        expiresAt,
        status: 'ACTIVE',
      },
    });
  }

  async cleanupExpiredHolds() {
    return await prisma.slotHold.updateMany({
      where: {
        status: 'ACTIVE',
        expiresAt: { lte: new Date() },
      },
      data: { status: 'EXPIRED' },
    });
  }
}

module.exports = new SlotHoldService();
