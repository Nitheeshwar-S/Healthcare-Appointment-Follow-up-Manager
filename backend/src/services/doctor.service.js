const prisma = require('../config/prisma');

class DoctorService {
  async getDoctors({ specialization, activeOnly = true }) {
    const where = {};
    if (activeOnly) {
      where.active = true;
    }
    if (specialization) {
      where.specialization = { contains: specialization, mode: 'insensitive' };
    }

    const doctorProfiles = await prisma.doctorProfile.findMany({
      where,
      include: {
        user: {
          select: { id: true, name: true, email: true, phone: true },
        },
        workingHours: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return doctorProfiles.map((doc) => ({
      id: doc.id,
      userId: doc.userId,
      name: doc.user.name,
      email: doc.user.email,
      phone: doc.user.phone,
      specialization: doc.specialization,
      qualification: doc.qualification,
      consultationDuration: doc.consultationDuration,
      active: doc.active,
      workingHours: doc.workingHours,
    }));
  }

  async getDoctorById(doctorId) {
    const doctor = await prisma.doctorProfile.findUnique({
      where: { id: doctorId },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
        workingHours: true,
        leaves: true,
      },
    });

    if (!doctor) {
      const error = new Error('Doctor not found.');
      error.statusCode = 404;
      error.code = 'DOCTOR_NOT_FOUND';
      throw error;
    }

    return {
      id: doctor.id,
      userId: doctor.userId,
      name: doctor.user.name,
      email: doctor.user.email,
      phone: doctor.user.phone,
      specialization: doctor.specialization,
      qualification: doctor.qualification,
      consultationDuration: doctor.consultationDuration,
      active: doctor.active,
      workingHours: doctor.workingHours,
      leaves: doctor.leaves,
    };
  }

  async getAvailability(doctorId, dateStr) {
    const doctor = await prisma.doctorProfile.findUnique({
      where: { id: doctorId },
      include: {
        user: true,
        workingHours: true,
        leaves: true,
      },
    });

    if (!doctor || !doctor.active) {
      return { available: false, reason: 'Doctor is inactive or not found', slots: [] };
    }

    const targetDate = new Date(dateStr);
    targetDate.setUTCHours(0, 0, 0, 0);

    // 1. Check if doctor is on leave
    const isOnLeave = doctor.leaves.some((l) => {
      const lDate = new Date(l.leaveDate);
      lDate.setUTCHours(0, 0, 0, 0);
      return lDate.getTime() === targetDate.getTime();
    });

    if (isOnLeave) {
      return { available: false, reason: 'Doctor is on leave on this date', slots: [] };
    }

    // 2. Find working hours for day of week
    const dayOfWeek = targetDate.getUTCDay(); // 0 = Sun, 1 = Mon ...
    const workingHour = doctor.workingHours.find((wh) => wh.dayOfWeek === dayOfWeek);

    if (!workingHour) {
      return { available: false, reason: 'Doctor does not work on this day of week', slots: [] };
    }

    // 3. Fetch existing booked appointments & active holds
    const existingAppointments = await prisma.appointment.findMany({
      where: {
        doctorId: doctor.userId,
        appointmentDate: targetDate,
        status: { in: ['CONFIRMED', 'PENDING'] },
      },
      select: { startTime: true, endTime: true },
    });

    const activeHolds = await prisma.slotHold.findMany({
      where: {
        doctorId: doctor.userId,
        appointmentDate: targetDate,
        status: 'ACTIVE',
        expiresAt: { gt: new Date() },
      },
      select: { startTime: true, endTime: true, patientId: true },
    });

    const bookedTimes = new Set(existingAppointments.map((a) => a.startTime));
    const heldTimes = new Set(activeHolds.map((h) => h.startTime));

    // 4. Generate slots based on duration
    const duration = doctor.consultationDuration || 30;
    const slots = [];

    const [startHour, startMin] = workingHour.startTime.split(':').map(Number);
    const [endHour, endMin] = workingHour.endTime.split(':').map(Number);

    let current = startHour * 60 + startMin;
    const endMinutes = endHour * 60 + endMin;

    const now = new Date();
    const isToday = targetDate.toISOString().split('T')[0] === now.toISOString().split('T')[0];
    const currentMinutesNow = now.getHours() * 60 + now.getMinutes();

    while (current + duration <= endMinutes) {
      const slotStartH = Math.floor(current / 60).toString().padStart(2, '0');
      const slotStartM = (current % 60).toString().padStart(2, '0');
      const startTimeStr = `${slotStartH}:${slotStartM}`;

      const slotEndMins = current + duration;
      const slotEndH = Math.floor(slotEndMins / 60).toString().padStart(2, '0');
      const slotEndM = (slotEndMins % 60).toString().padStart(2, '0');
      const endTimeStr = `${slotEndH}:${slotEndM}`;

      const isBooked = bookedTimes.has(startTimeStr);
      const isHeld = heldTimes.has(startTimeStr);
      const isPast = isToday && current <= currentMinutesNow;

      let status = 'AVAILABLE';
      if (isBooked) status = 'BOOKED';
      else if (isHeld) status = 'HELD';
      else if (isPast) status = 'PAST';

      slots.push({
        startTime: startTimeStr,
        endTime: endTimeStr,
        status,
        available: status === 'AVAILABLE',
      });

      current += duration;
    }

    return {
      available: true,
      doctorId: doctor.id,
      doctorUserId: doctor.userId,
      doctorName: doctor.user.name,
      date: dateStr,
      slots,
    };
  }
}

module.exports = new DoctorService();
