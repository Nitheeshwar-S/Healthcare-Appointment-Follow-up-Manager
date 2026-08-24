const { google } = require('googleapis');
const env = require('../config/env');
const prisma = require('../config/prisma');

class CalendarService {
  getOAuth2Client() {
    return new google.auth.OAuth2(
      env.GOOGLE_CLIENT_ID,
      env.GOOGLE_CLIENT_SECRET,
      env.GOOGLE_REDIRECT_URI
    );
  }

  isConfigured() {
    return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
  }

  getAuthUrl(userId) {
    if (!this.isConfigured()) {
      return null;
    }
    const oauth2Client = this.getOAuth2Client();
    return oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: ['https://www.googleapis.com/auth/calendar.events'],
      state: userId,
      prompt: 'consent',
    });
  }

  async handleCallback(code, userId) {
    if (!this.isConfigured()) {
      throw new Error('Google Calendar integration is not configured.');
    }
    const oauth2Client = this.getOAuth2Client();
    const { tokens } = await oauth2Client.getToken(code);

    return await prisma.calendarConnection.upsert({
      where: {
        userId_provider: {
          userId,
          provider: 'GOOGLE',
        },
      },
      update: {
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token || undefined,
        expiry: tokens.expiry_date ? BigInt(tokens.expiry_date) : null,
      },
      create: {
        userId,
        provider: 'GOOGLE',
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        expiry: tokens.expiry_date ? BigInt(tokens.expiry_date) : null,
      },
    });
  }

  async createAppointmentEvent(appointmentId) {
    try {
      const appointment = await prisma.appointment.findUnique({
        where: { id: appointmentId },
        include: {
          doctor: { include: { doctorProfile: true } },
          patient: true,
        },
      });

      if (!appointment) return;

      const dateStr = appointment.appointmentDate.toISOString().split('T')[0];
      const startDateTime = new Date(`${dateStr}T${appointment.startTime}:00Z`).toISOString();
      const endDateTime = new Date(`${dateStr}T${appointment.endTime}:00Z`).toISOString();

      // Check connections for patient and doctor
      const usersToSync = [appointment.patientId, appointment.doctorId];

      for (const userId of usersToSync) {
        const conn = await prisma.calendarConnection.findUnique({
          where: { userId_provider: { userId, provider: 'GOOGLE' } },
        });

        if (!conn) continue;

        if (this.isConfigured()) {
          const oauth2Client = this.getOAuth2Client();
          oauth2Client.setCredentials({
            access_token: conn.accessToken,
            refresh_token: conn.refreshToken,
          });

          const calendar = google.calendar({ version: 'v3', auth: oauth2Client });
          const res = await calendar.events.insert({
            calendarId: 'primary',
            requestBody: {
              summary: `Medical Consultation: Dr. ${appointment.doctor.name} & ${appointment.patient.name}`,
              description: `Healthcare Appointment Ref: ${appointment.bookingReference}\nSpecialization: ${appointment.doctor.doctorProfile?.specialization || 'General'}`,
              start: { dateTime: startDateTime },
              end: { dateTime: endDateTime },
            },
          });

          if (res.data.id) {
            await prisma.calendarEvent.create({
              data: {
                appointmentId: appointment.id,
                userId,
                provider: 'GOOGLE',
                externalEventId: res.data.id,
                status: 'ACTIVE',
              },
            });
          }
        } else {
          // Log mock sync for development
          console.log(`[Calendar Mock] Event created for user ${userId} | Ref: ${appointment.bookingReference}`);
          await prisma.calendarEvent.create({
            data: {
              appointmentId: appointment.id,
              userId,
              provider: 'GOOGLE',
              externalEventId: `mock-evt-${Date.now()}-${userId}`,
              status: 'ACTIVE',
            },
          });
        }
      }
    } catch (error) {
      console.warn(`[Calendar Error] Failed to create event for appointment ${appointmentId}: ${error.message}`);
    }
  }

  async updateAppointmentEvent(appointmentId) {
    try {
      const events = await prisma.calendarEvent.findMany({
        where: { appointmentId, status: 'ACTIVE' },
        include: { appointment: { include: { doctor: true, patient: true } } },
      });

      for (const event of events) {
        const appointment = event.appointment;
        const dateStr = appointment.appointmentDate.toISOString().split('T')[0];
        const startDateTime = new Date(`${dateStr}T${appointment.startTime}:00Z`).toISOString();
        const endDateTime = new Date(`${dateStr}T${appointment.endTime}:00Z`).toISOString();

        const conn = await prisma.calendarConnection.findUnique({
          where: { userId_provider: { userId: event.userId, provider: 'GOOGLE' } },
        });

        if (conn && this.isConfigured()) {
          const oauth2Client = this.getOAuth2Client();
          oauth2Client.setCredentials({
            access_token: conn.accessToken,
            refresh_token: conn.refreshToken,
          });
          const calendar = google.calendar({ version: 'v3', auth: oauth2Client });
          await calendar.events.patch({
            calendarId: 'primary',
            eventId: event.externalEventId,
            requestBody: {
              start: { dateTime: startDateTime },
              end: { dateTime: endDateTime },
            },
          });
        } else {
          console.log(`[Calendar Mock] Event updated for appointment ${appointmentId}`);
        }
      }
    } catch (error) {
      console.warn(`[Calendar Error] Failed to update event for appointment ${appointmentId}: ${error.message}`);
    }
  }

  async deleteAppointmentEvent(appointmentId) {
    try {
      const events = await prisma.calendarEvent.findMany({
        where: { appointmentId, status: 'ACTIVE' },
      });

      for (const event of events) {
        const conn = await prisma.calendarConnection.findUnique({
          where: { userId_provider: { userId: event.userId, provider: 'GOOGLE' } },
        });

        if (conn && this.isConfigured()) {
          const oauth2Client = this.getOAuth2Client();
          oauth2Client.setCredentials({
            access_token: conn.accessToken,
            refresh_token: conn.refreshToken,
          });
          const calendar = google.calendar({ version: 'v3', auth: oauth2Client });
          await calendar.events.delete({
            calendarId: 'primary',
            eventId: event.externalEventId,
          });
        }

        await prisma.calendarEvent.update({
          where: { id: event.id },
          data: { status: 'CANCELLED' },
        });
      }
    } catch (error) {
      console.warn(`[Calendar Error] Failed to delete event for appointment ${appointmentId}: ${error.message}`);
    }
  }
}

module.exports = new CalendarService();
