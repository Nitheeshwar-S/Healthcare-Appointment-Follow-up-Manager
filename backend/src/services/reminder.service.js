const prisma = require('../config/prisma');

class ReminderService {
  async scheduleRemindersForConsultation(consultationId, patientId) {
    const prescriptions = await prisma.prescription.findMany({
      where: { consultationId },
    });

    for (const p of prescriptions) {
      const scheduledTimes = this.parseFrequencyToSchedule(p.frequency, p.duration);
      if (scheduledTimes.length === 0) {
        console.log(`[Reminder Service] Ambiguous frequency "${p.frequency}" for prescription ${p.id}. Flagged for manual handling.`);
        continue;
      }

      await prisma.medicationReminder.createMany({
        data: scheduledTimes.map((scheduledAt) => ({
          prescriptionId: p.id,
          patientId,
          scheduledAt,
          status: 'PENDING',
          retryCount: 0,
        })),
      });
    }
  }

  parseFrequencyToSchedule(frequencyStr, durationStr) {
    const freq = (frequencyStr || '').toLowerCase().trim();
    const durationDays = this.parseDurationDays(durationStr);
    const timesPerDay = [];

    if (freq.includes('once daily') || freq === 'daily' || freq === 'once a day') {
      timesPerDay.push('09:00');
    } else if (freq.includes('twice daily') || freq === 'twice a day' || freq.includes('2 times')) {
      timesPerDay.push('09:00', '21:00');
    } else if (freq.includes('three times daily') || freq.includes('3 times')) {
      timesPerDay.push('08:00', '14:00', '20:00');
    } else if (freq.includes('every 6 hours')) {
      timesPerDay.push('06:00', '12:00', '18:00', '00:00');
    } else if (freq.includes('every 8 hours')) {
      timesPerDay.push('08:00', '16:00', '00:00');
    } else if (freq.includes('every 12 hours')) {
      timesPerDay.push('09:00', '21:00');
    } else {
      // Ambiguous natural language - unsafe to auto-generate
      return [];
    }

    const scheduledTimes = [];
    const startDate = new Date();

    for (let day = 0; day < durationDays; day++) {
      for (const timeStr of timesPerDay) {
        const [h, m] = timeStr.split(':').map(Number);
        const remDate = new Date(startDate);
        remDate.setDate(startDate.getDate() + day);
        remDate.setHours(h, m, 0, 0);

        // Schedule only future or today reminders
        if (remDate.getTime() > Date.now()) {
          scheduledTimes.push(remDate);
        }
      }
    }

    return scheduledTimes;
  }

  parseDurationDays(durationStr) {
    if (!durationStr) return 7; // Default 7 days
    const match = durationStr.match(/(\d+)/);
    if (match) {
      return parseInt(match[1], 10);
    }
    return 7;
  }

  async processPendingReminders() {
    const now = new Date();
    const pending = await prisma.medicationReminder.findMany({
      where: {
        status: { in: ['PENDING', 'FAILED'] },
        retryCount: { lt: 3 },
        scheduledAt: { lte: now },
      },
      include: {
        patient: true,
        prescription: true,
      },
      take: 20,
    });

    for (const reminder of pending) {
      try {
        console.log(`[Medication Reminder Sent] Patient: ${reminder.patient.email} | Med: ${reminder.prescription.medicationName} ${reminder.prescription.dosage}`);
        await prisma.medicationReminder.update({
          where: { id: reminder.id },
          data: {
            status: 'SENT',
            sentAt: new Date(),
            lastError: null,
          },
        });
      } catch (error) {
        console.error(`[Medication Reminder Error] ${reminder.id}: ${error.message}`);
        await prisma.medicationReminder.update({
          where: { id: reminder.id },
          data: {
            status: 'FAILED',
            retryCount: reminder.retryCount + 1,
            lastError: error.message,
          },
        });
      }
    }
  }

  async getPatientReminders(patientId) {
    return await prisma.medicationReminder.findMany({
      where: { patientId },
      include: { prescription: true },
      orderBy: { scheduledAt: 'asc' },
    });
  }
}

module.exports = new ReminderService();
