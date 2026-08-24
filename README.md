# Healthcare Appointment & Follow-up Manager (CareSync)

A production-quality, full-stack healthcare appointment platform supporting Patient, Doctor, and Admin role-based portals, conflict-free scheduling, AI pre-visit intake summaries, clinical consultation notes, AI post-visit patient guides, medication reminders, outbox email notifications, and Google Calendar synchronization.

---

## 1. System Architecture

```
                                  +-----------------------+
                                  |     React Frontend    |
                                  | (Vite + React Router) |
                                  +-----------+-----------+
                                              | HTTP REST API
                                              v
                                  +-----------------------+
                                  |   Express Node.js     |
                                  |   Backend Server      |
                                  +-----+-----+-----+-----+
                                        |     |     |
            +---------------------------+     |     +--------------------------+
            |                                 |                                |
            v                                 v                                v
+----------------------+           +----------------------+         +----------------------+
|  PostgreSQL Database |           |   LLM Abstraction    |         |  Google Calendar API |
|   (Prisma ORM)       |           |  (OpenAI / Fallback) |         |    (OAuth 2.0)       |
+----------------------+           +----------------------+         +----------------------+
            ^                                 ^                                ^
            |                                 |                                |
            +---------------------------------+--------------------------------+
                                              | Async Workers
                                              v
                                  +-----------------------+
                                  |   Background Worker   |
                                  | (Outbox, Reminders,   |
                                  |  Hold Cleanup, Sync)  |
                                  +-----------------------+
```

---

## 2. Features by Role

### Patient Portal
- **User Authentication**: Register, Login, Logout, Profile View.
- **Doctor Search & Filtering**: Filter by specialization (Cardiology, Dermatology, Pediatrics, etc.), view doctor details, working hours, and slot duration.
- **Dynamic Slot Selection**: View available slots in real time.
- **5-Minute Slot Hold**: Reserves selected slot temporarily while entering symptoms to prevent race conditions.
- **Symptom Form**: Collect main symptoms, duration, severity, additional symptoms, and notes.
- **AI Pre-Visit Intake Summary**: Automated analysis of symptoms generating urgency level (Low/Medium/High), chief complaint, and 3 suggested questions.
- **Appointments Management**: View upcoming and past appointments, cancel according to rules, reschedule slots.
- **AI Post-Visit Summary**: Patient-friendly guide translated from clinical notes with prescription schedule and follow-up steps.
- **Medication Reminders**: Automatic calculation of dose schedules from prescriptions with background outbox notifications.
- **Google Calendar Sync**: Connect Google account via OAuth 2.0 to sync appointments automatically.

### Doctor Portal
- **Dashboard**: Today's schedule, pending consultations, and completed consultation history.
- **Appointment Details & AI Intake**: Read patient symptoms, AI urgency level, chief complaint, and 3 suggested diagnostic questions.
- **Clinical Consultation Room**: Enter clinical notes, diagnosis, follow-up instructions, and add multiple prescriptions (medication name, dosage, frequency, duration, instructions).
- **Automated Patient Guide**: Submitting a consultation generates an AI post-visit guide for the patient and schedules medication reminders.
- **Google Calendar Sync**: Connect calendar for automatic schedule synchronization.

### Admin Portal
- **Dashboard Metrics**: Total patients, total doctors, upcoming appointments, cancelled appointments, doctor leave conflicts, and notification outbox failures.
- **Doctor Management**: Create doctor accounts, toggle active/inactive status, configure specializations, qualifications, and consultation durations.
- **Working Hours Configuration**: Customize doctor working days and shift times.
- **Doctor Leave Engine**: Apply doctor leave for specific dates. System automatically identifies all affected appointments, updates status to `DOCTOR_LEAVE`, queues patient outbox notifications, removes Google Calendar events, and blocks new bookings.
- **Notification Logs**: Full audit trail of outbox status, retry counts, errors, and delivery timestamps.

---

## 3. Tech Stack

- **Frontend**: React 18, Vite, React Router v6, Tailwind CSS, Lucide Icons, Axios.
- **Backend**: Node.js, Express.js, REST API, JWT Authentication, bcrypt.
- **Database**: PostgreSQL, Prisma ORM.
- **LLM Abstraction**: OpenAI API (`gpt-4o-mini`) with rule-based fallback provider.
- **Notifications**: Nodemailer SMTP with Transactional Outbox Pattern & Exponential Backoff.
- **Calendar**: Google Calendar API & OAuth 2.0.
- **Testing**: Jest, Supertest.

---

## 4. Quick Start & Setup Instructions

### Prerequisites
- Node.js >= v18
- PostgreSQL >= 14 (Running locally on port 5432)

### Step 1: Install Dependencies
```bash
npm install
npm run setup:backend
npm run setup:frontend
```

### Step 2: Configure Environment Variables
Copy `.env.example` to `.env` in root and backend:
```bash
cp .env.example .env
cp .env.example backend/.env
```

Ensure `DATABASE_URL` matches your local PostgreSQL instance:
```env
DATABASE_URL="postgresql://username:password@localhost:5432/healthcare_appointment_db?schema=public"
```

### Step 3: Setup & Seed Database
```bash
npm run db:migrate
npm run db:seed
```

### Step 4: Run Application
```bash
npm run dev
```
- **Frontend**: `http://localhost:5173`
- **Backend API**: `http://localhost:5000`

---

## 5. Seed Credentials Summary

The seed script creates ready-to-use demo accounts for all three roles:

| Role | Email | Password | Details |
|---|---|---|---|
| **Admin** | `admin@healthcare.com` | `Password123!` | System Operations Admin |
| **Doctor 1** | `dr.jenkins@healthcare.com` | `Password123!` | Cardiology Specialist |
| **Doctor 2** | `dr.vance@healthcare.com` | `Password123!` | Dermatology Specialist (Scheduled Leave) |
| **Doctor 3** | `dr.rostova@healthcare.com` | `Password123!` | Pediatrics & Primary Care |
| **Patient 1** | `john.doe@example.com` | `Password123!` | Has completed & upcoming appointments |
| **Patient 2** | `emily.smith@example.com` | `Password123!` | Has upcoming appointment |

---

## 6. Running Automated Tests

Run the full automated integration, concurrency, hold, leave, and LLM test suite:
```bash
npm test
```

### Key Test Coverage:
1. `auth.test.js`: Registration, login, invalid credentials, JWT validation.
2. `concurrency.test.js`: **Critical test** - Simulates parallel requests for the exact same slot. Verifies 1 SUCCESS and 1 `SLOT_UNAVAILABLE` (0 duplicate bookings).
3. `hold.test.js`: 5-minute hold reservation, 2nd user block, hold expiry, slot release, booking post-expiry.
4. `leave.test.js`: Doctor leave application, existing appointment conflict detection, status update to `DOCTOR_LEAVE`, outbox notification queue, booking rejection on leave date.
5. `llm.test.js`: Pre-visit & post-visit summary parsing, error fallback, retry mechanism.

---

## 7. API Endpoints Reference

### Auth
- `POST /api/auth/register` - Patient Registration
- `POST /api/auth/login` - Login (Returns JWT)
- `POST /api/auth/logout` - Logout
- `GET  /api/auth/me` - Get Current User Profile

### Doctors & Availability
- `GET /api/doctors` - Search/Filter Doctors
- `GET /api/doctors/:id` - Get Doctor Details & Working Hours
- `GET /api/doctors/:doctorId/availability?date=YYYY-MM-DD` - Get Slot Availability

### Appointments
- `POST  /api/appointments/hold` - Hold slot for 5 minutes
- `POST  /api/appointments` - Confirm Appointment with Symptoms
- `GET   /api/appointments` - List User Appointments
- `GET   /api/appointments/:id` - Get Appointment Details & AI Summaries
- `POST  /api/appointments/:id/cancel` - Cancel Appointment
- `PATCH /api/appointments/:id/reschedule` - Reschedule Appointment

### Consultations & AI
- `POST /api/doctor/appointments/:id/consultation` - Submit Notes & Prescriptions
- `GET  /api/doctor/appointments/:id` - Get Consultation Details
- `POST /api/ai/pre-visit-summary/retry` - Retry AI Pre-Visit Summary
- `POST /api/ai/post-visit-summary/retry` - Retry AI Post-Visit Summary

### Calendar
- `GET  /api/calendar/google/connect` - Get OAuth Authorization URL
- `GET  /api/calendar/google/callback` - OAuth Callback Handler
- `POST /api/calendar/:appointmentId/sync` - Trigger Manual Event Sync

### Admin
- `GET    /api/admin/dashboard` - Get System Overview Metrics
- `POST   /api/admin/doctors` - Create Doctor Account
- `PATCH  /api/admin/doctors/:id` - Update Doctor Status / Details
- `POST   /api/admin/doctors/:id/leave` - Schedule Leave & Resolve Conflicts
- `GET    /api/admin/patients` - List Registered Patients
- `GET    /api/admin/appointments` - Master Appointment Ledger
- `GET    /api/admin/notifications` - Notification Outbox Logs

---

## 8. Google Calendar Setup Procedure

To enable Google Calendar OAuth 2.0 synchronization:

1. Go to [Google Cloud Console](https://console.cloud.google.com/).
2. Create a new project: `CareSync-Calendar`.
3. Navigate to **APIs & Services** > **Library** and enable **Google Calendar API**.
4. Navigate to **OAuth consent screen**, select **External**, and set App Name to `CareSync`.
5. Add scope: `https://www.googleapis.com/auth/calendar.events`.
6. Navigate to **Credentials** > **Create Credentials** > **OAuth client ID**.
7. Choose Application Type **Web Application**.
8. Add Authorized Redirect URI: `http://localhost:5000/api/calendar/google/callback`.
9. Copy `Client ID` and `Client Secret` to `.env`:
   ```env
   GOOGLE_CLIENT_ID=your_google_client_id
   GOOGLE_CLIENT_SECRET=your_google_client_secret
   GOOGLE_REDIRECT_URI=http://localhost:5000/api/calendar/google/callback
   ```
10. Restart application and click **Authorize Google Calendar Sync** from the portal settings.

---

## 9. Deployment Guide

### Database (Neon / Supabase)
1. Provision a PostgreSQL instance on [Neon](https://neon.tech/) or [Supabase](https://supabase.com/).
2. Set `DATABASE_URL` in target environment configuration.
3. Run `npx prisma db push` during deployment build step.

### Backend (Render / Railway)
1. Deploy `backend` subfolder as a Node.js web service.
2. Build Command: `npm install && npx prisma db push`
3. Start Command: `npm start`
4. Configure environment variables (`JWT_SECRET`, `DATABASE_URL`, `FRONTEND_URL`, `OPENAI_API_KEY`).

### Frontend (Vercel)
1. Import `frontend` subfolder into Vercel.
2. Build Command: `npm run build`
3. Output Directory: `dist`
4. Set Environment Variable: `VITE_API_URL` pointing to the deployed backend URL.

---

## 10. Medical Safety Compliance Notice

- The AI integration in this platform acts solely as an administrative formatting assistant.
- The AI does **NOT** independently diagnose patients, prescribe pharmaceuticals, or replace clinical judgment.
- All AI-generated content displays an explicit medical safety disclaimer requiring review by licensed physicians.