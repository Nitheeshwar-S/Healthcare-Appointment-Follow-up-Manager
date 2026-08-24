# Healthcare Appointment & Follow-up Manager — System Design

## 1. Architecture Overview
The platform follows a decoupled, three-tier architecture comprising a React (Vite) single-page frontend, a Node.js/Express REST API backend, a PostgreSQL relational database with Prisma ORM, an LLM service layer (OpenAI with mock fallback), and background job workers for outbox notifications, medication reminders, slot hold cleanup, and Google Calendar synchronization.

```
React SPA  <--->  Express REST API  <--->  PostgreSQL (Prisma)
                        |
                        +--->  LLM Abstraction (OpenAI / Fallback)
                        +--->  Google Calendar API (OAuth 2.0)
                        +--->  Notification Outbox Worker (SMTP)
```

## 2. Database Design & Integrity
Data is normalized across 15 entities (`User`, `DoctorProfile`, `DoctorWorkingHour`, `DoctorLeave`, `PatientProfile`, `Appointment`, `SlotHold`, `PreVisitSummary`, `Consultation`, `Prescription`, `PostVisitSummary`, `MedicationReminder`, `Notification`, `CalendarConnection`, `CalendarEvent`). Primary keys are UUIDs, with cascading deletes on child relations and composite indexes on search query fields (`doctorId`, `appointmentDate`, `status`, `expiresAt`).

## 3. Double-Booking Prevention Strategy
Concurrent double-booking protection is enforced at the database transaction level, avoiding reliance on vulnerable frontend pre-checks or unisolated `findFirst()` read-then-write logic.
1. Booking requests execute within an isolated Prisma interactive transaction (`prisma.$transaction`).
2. An explicit atomic check is performed on existing bookings matching `(doctorId, appointmentDate, startTime, status IN ['CONFIRMED', 'PENDING'])`.
3. A unique composite index `@@unique([doctorId, appointmentDate, startTime, status])` acts as a database guard.
4. Concurrent transactions attempting duplicate slot insertion receive a `409 SLOT_UNAVAILABLE` error, guaranteeing that exactly 1 request succeeds under high parallel load.

## 4. Slot Hold Reservation Mechanism
To prevent race conditions during symptom entry, patients reserve slots via a 5-minute temporary hold (`SLOT_HOLD_MINUTES=5`).
- Status pipeline: `AVAILABLE` -> `HELD` -> `CONFIRMED` / `EXPIRED`.
- When patient holds a slot, a `SlotHold` row is written with `expiresAt = NOW() + 5m`.
- Active non-expired holds block other users from reserving or booking the slot.
- Expired holds are ignored during availability evaluation and automatically purged by a background worker (`startHoldCleanupJob`).

## 5. Doctor Leave Conflict Resolution
When an administrator records doctor leave (`DoctorLeave`):
1. An atomic database transaction identifies all existing appointments on that date with status `CONFIRMED`, `PENDING`, or `RESCHEDULED`.
2. Affected appointment statuses are updated to `DOCTOR_LEAVE` without deleting records.
3. Outbox notification tasks (`Notification`) are queued to alert affected patients via email with appointment references and rescheduling links.
4. Google Calendar deletion jobs (`CalendarEvent`) are enqueued.
5. New booking requests for that doctor on the leave date are strictly rejected at the backend level.

## 6. Notification Failure & Outbox Reliability
Email delivery uses an asynchronous Transactional Outbox Pattern to decouple messaging from database transactions:
- Appointment operations commit a `Notification` record (`status: PENDING`).
- A background worker polls pending items and attempts SMTP delivery.
- On failure, notifications update to `FAILED`, incrementing `retryCount` with exponential backoff (`2^retryCount` minutes) up to 5 attempts.
- Email provider downtime never causes appointment transactions to rollback.

## 7. LLM Failure & Safety Strategy
The LLM abstraction layer (`services/llm/`) abstracts OpenAI calls and handles network failures gracefully:
- If OpenAI API key is missing or calls fail/timeout, the system degrades to a rule-based fallback provider.
- `generationStatus` is flagged as `FAILED`, preserving raw patient symptoms and doctor clinical notes in the database.
- Appointment creation and consultation saving succeed regardless of LLM status. Manual retry endpoints (`/api/ai/*/retry`) allow asynchronous re-generation.

## 8. Google Calendar Integration Strategy
Google Calendar sync operates asynchronously via OAuth 2.0 authorization tokens stored securely in `CalendarConnection`.
- Sync tasks (event creation, rescheduling updates, cancellation deletions) are queued post-transaction.
- If Google API calls fail, appointment state remains intact, failures are logged, and sync retry tasks process in the background.

## 9. Security Considerations
- Password Hashing: `bcrypt` with salt round 10.
- Auth: JWT token authentication with expiration and role authorization middleware (`PATIENT`, `DOCTOR`, `ADMIN`).
- Rate Limiting: `express-rate-limit` enforced on authentication routes.
- Security Headers: `helmet` enabled.
- Data Sanitization: Password hashes, API keys, and OAuth tokens are excluded from API payloads and log outputs.

## 10. Scalability Considerations
- Stateless Express application layer supports horizontal scaling behind a load balancer.
- PostgreSQL database handles read scaling via replica instances and connection pooling (Prisma Accelerate / PgBouncer).
- Queue architecture easily scales from interval polling to Redis-backed BullMQ workers as volume grows.
