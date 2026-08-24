const nodemailer = require('nodemailer');
const env = require('../config/env');
const prisma = require('../config/prisma');

class NotificationService {
  constructor() {
    this.transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: env.SMTP_USER && env.SMTP_PASSWORD ? {
        user: env.SMTP_USER,
        pass: env.SMTP_PASSWORD,
      } : undefined,
    });
  }

  // Outbox Pattern: Enqueue notification into DB
  async queueNotification({ userId, appointmentId, type, recipient, subject, body }) {
    return await prisma.notification.create({
      data: {
        userId,
        appointmentId: appointmentId || null,
        type,
        channel: 'EMAIL',
        recipient,
        subject,
        body,
        status: 'PENDING',
        retryCount: 0,
        nextAttemptAt: new Date(),
      },
    });
  }

  // Worker dispatch
  async processPendingNotifications() {
    const now = new Date();
    const pendingNotifications = await prisma.notification.findMany({
      where: {
        status: { in: ['PENDING', 'FAILED'] },
        retryCount: { lt: 5 },
        nextAttemptAt: { lte: now },
      },
      take: 20,
    });

    for (const notification of pendingNotifications) {
      await this.sendNotification(notification);
    }
  }

  async sendNotification(notification) {
    try {
      await prisma.notification.update({
        where: { id: notification.id },
        data: { status: 'PROCESSING' },
      });

      // If SMTP is mock/ethereal, attempt send or log gracefully
      if (env.NODE_ENV === 'test' || !env.SMTP_USER) {
        console.log(`[Notification Outbox] MOCK EMAIL SENT -> To: ${notification.recipient} | Subject: ${notification.subject}`);
      } else {
        await this.transporter.sendMail({
          from: env.EMAIL_FROM,
          to: notification.recipient,
          subject: notification.subject,
          html: `<div style="font-family: sans-serif; line-height: 1.6; color: #333;">${notification.body}</div>`,
        });
      }

      await prisma.notification.update({
        where: { id: notification.id },
        data: {
          status: 'SENT',
          sentAt: new Date(),
          lastError: null,
        },
      });
    } catch (error) {
      const nextRetryCount = notification.retryCount + 1;
      const backoffMinutes = Math.pow(2, nextRetryCount); // 2, 4, 8, 16, 32 mins
      const nextAttemptAt = new Date(Date.now() + backoffMinutes * 60 * 1000);

      console.error(`[Notification Outbox Error] ${notification.id}: ${error.message}`);

      await prisma.notification.update({
        where: { id: notification.id },
        data: {
          status: 'FAILED',
          retryCount: nextRetryCount,
          lastError: error.message,
          nextAttemptAt: nextRetryCount >= 5 ? new Date(Date.now() + 86400000) : nextAttemptAt,
        },
      });
    }
  }

  // Templates
  buildBookingConfirmationEmail({ patientName, doctorName, date, startTime, bookingRef }) {
    return {
      subject: `Appointment Confirmed - Ref #${bookingRef}`,
      body: `<h2>Appointment Confirmation</h2>
<p>Dear ${patientName},</p>
<p>Your appointment with <strong>Dr. ${doctorName}</strong> has been successfully booked.</p>
<ul>
  <li><strong>Date:</strong> ${date}</li>
  <li><strong>Time:</strong> ${startTime}</li>
  <li><strong>Reference:</strong> ${bookingRef}</li>
</ul>
<p>Thank you for using Healthcare Manager.</p>`,
    };
  }

  buildBookingDoctorNotificationEmail({ doctorName, patientName, date, startTime, bookingRef }) {
    return {
      subject: `New Appointment Booked - Ref #${bookingRef}`,
      body: `<h2>New Patient Appointment</h2>
<p>Dear Dr. ${doctorName},</p>
<p>Patient <strong>${patientName}</strong> has booked an appointment with you.</p>
<ul>
  <li><strong>Date:</strong> ${date}</li>
  <li><strong>Time:</strong> ${startTime}</li>
  <li><strong>Reference:</strong> ${bookingRef}</li>
</ul>`,
    };
  }

  buildCancellationEmail({ recipientName, doctorName, date, startTime, bookingRef, isDoctor = false }) {
    return {
      subject: `Appointment Cancelled - Ref #${bookingRef}`,
      body: `<h2>Appointment Cancellation Notice</h2>
<p>Dear ${recipientName},</p>
<p>The appointment scheduled for <strong>${date} at ${startTime}</strong> (Ref #${bookingRef}) with ${isDoctor ? `Patient ${recipientName}` : `Dr. ${doctorName}`} has been cancelled.</p>`,
    };
  }

  buildDoctorLeaveEmail({ patientName, doctorName, date, startTime, bookingRef }) {
    return {
      subject: `Urgent Notice: Doctor Unavailable on ${date}`,
      body: `<h2>Doctor Unavailability Notice</h2>
<p>Dear ${patientName},</p>
<p>We regret to inform you that Dr. <strong>${doctorName}</strong> will be on leave on <strong>${date}</strong>.</p>
<p>Your appointment (Ref #${bookingRef}) at ${startTime} has been marked as DOCTOR_LEAVE. Please log into your portal to reschedule at your convenience.</p>`,
    };
  }

  buildRescheduleEmail({ patientName, doctorName, oldDate, oldTime, newDate, newTime, bookingRef }) {
    return {
      subject: `Appointment Rescheduled - Ref #${bookingRef}`,
      body: `<h2>Appointment Rescheduled</h2>
<p>Dear ${patientName},</p>
<p>Your appointment with Dr. <strong>${doctorName}</strong> has been updated.</p>
<ul>
  <li><strong>Previous Slot:</strong> ${oldDate} at ${oldTime}</li>
  <li><strong>New Slot:</strong> ${newDate} at ${newTime}</li>
  <li><strong>Reference:</strong> ${bookingRef}</li>
</ul>`,
    };
  }
}

module.exports = new NotificationService();
