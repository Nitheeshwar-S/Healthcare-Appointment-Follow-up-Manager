const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  // Clean existing data
  await prisma.notification.deleteMany();
  await prisma.calendarEvent.deleteMany();
  await prisma.calendarConnection.deleteMany();
  await prisma.medicationReminder.deleteMany();
  await prisma.postVisitSummary.deleteMany();
  await prisma.prescription.deleteMany();
  await prisma.consultation.deleteMany();
  await prisma.preVisitSummary.deleteMany();
  await prisma.slotHold.deleteMany();
  await prisma.appointment.deleteMany();
  await prisma.doctorLeave.deleteMany();
  await prisma.doctorWorkingHour.deleteMany();
  await prisma.doctorProfile.deleteMany();
  await prisma.patientProfile.deleteMany();
  await prisma.user.deleteMany();

  const defaultPasswordHash = await bcrypt.hash('Password123!', 10);

  // 1. Create Admin
  const admin = await prisma.user.create({
    data: {
      name: 'System Admin',
      email: 'admin@healthcare.com',
      passwordHash: defaultPasswordHash,
      role: 'ADMIN',
      phone: '+1-555-0100',
    },
  });
  console.log('✅ Admin created:', admin.email);

  // 2. Create Doctors
  const doc1 = await prisma.user.create({
    data: {
      name: 'Sarah Jenkins',
      email: 'dr.jenkins@healthcare.com',
      passwordHash: defaultPasswordHash,
      role: 'DOCTOR',
      phone: '+1-555-0101',
      doctorProfile: {
        create: {
          specialization: 'Cardiology',
          qualification: 'MD, FACC - Harvard Medical School',
          consultationDuration: 30,
          active: true,
          workingHours: {
            create: [
              { dayOfWeek: 1, startTime: '09:00', endTime: '13:00' },
              { dayOfWeek: 1, startTime: '14:00', endTime: '17:00' },
              { dayOfWeek: 2, startTime: '09:00', endTime: '17:00' },
              { dayOfWeek: 3, startTime: '09:00', endTime: '17:00' },
              { dayOfWeek: 4, startTime: '09:00', endTime: '17:00' },
              { dayOfWeek: 5, startTime: '09:00', endTime: '16:00' },
            ],
          },
        },
      },
    },
    include: { doctorProfile: true },
  });

  const doc2 = await prisma.user.create({
    data: {
      name: 'Marcus Vance',
      email: 'dr.vance@healthcare.com',
      passwordHash: defaultPasswordHash,
      role: 'DOCTOR',
      phone: '+1-555-0102',
      doctorProfile: {
        create: {
          specialization: 'Dermatology',
          qualification: 'MD - Johns Hopkins University',
          consultationDuration: 30,
          active: true,
          workingHours: {
            create: [
              { dayOfWeek: 1, startTime: '10:00', endTime: '16:00' },
              { dayOfWeek: 2, startTime: '10:00', endTime: '16:00' },
              { dayOfWeek: 3, startTime: '10:00', endTime: '16:00' },
              { dayOfWeek: 4, startTime: '10:00', endTime: '16:00' },
            ],
          },
        },
      },
    },
    include: { doctorProfile: true },
  });

  const doc3 = await prisma.user.create({
    data: {
      name: 'Elena Rostova',
      email: 'dr.rostova@healthcare.com',
      passwordHash: defaultPasswordHash,
      role: 'DOCTOR',
      phone: '+1-555-0103',
      doctorProfile: {
        create: {
          specialization: 'Pediatrics & Primary Care',
          qualification: 'MD, DCH - Mayo Clinic',
          consultationDuration: 30,
          active: true,
          workingHours: {
            create: [
              { dayOfWeek: 1, startTime: '08:30', endTime: '15:30' },
              { dayOfWeek: 2, startTime: '08:30', endTime: '15:30' },
              { dayOfWeek: 3, startTime: '08:30', endTime: '15:30' },
              { dayOfWeek: 5, startTime: '08:30', endTime: '14:00' },
            ],
          },
        },
      },
    },
    include: { doctorProfile: true },
  });

  console.log('✅ Doctors created:', doc1.name, doc2.name, doc3.name);

  // Add scheduled leave for Dr. Vance (Tomorrow + 3 days)
  const leaveDate = new Date();
  leaveDate.setDate(leaveDate.getDate() + 3);
  leaveDate.setUTCHours(0, 0, 0, 0);

  await prisma.doctorLeave.create({
    data: {
      doctorId: doc2.doctorProfile.id,
      leaveDate,
      reason: 'Attending Dermatology World Congress Seminar',
    },
  });

  // 3. Create Patients
  const patient1 = await prisma.user.create({
    data: {
      name: 'John Doe',
      email: 'john.doe@example.com',
      passwordHash: defaultPasswordHash,
      role: 'PATIENT',
      phone: '+1-555-0201',
      patientProfile: {
        create: {
          dateOfBirth: new Date('1990-05-15'),
          gender: 'Male',
          relevantProfileInformation: 'History of seasonal allergies and mild hypertension.',
        },
      },
    },
  });

  const patient2 = await prisma.user.create({
    data: {
      name: 'Emily Smith',
      email: 'emily.smith@example.com',
      passwordHash: defaultPasswordHash,
      role: 'PATIENT',
      phone: '+1-555-0202',
      patientProfile: {
        create: {
          dateOfBirth: new Date('1994-11-28'),
          gender: 'Female',
          relevantProfileInformation: 'No known drug allergies.',
        },
      },
    },
  });

  console.log('✅ Patients created:', patient1.email, patient2.email);

  // 4. Create Sample Past & Upcoming Appointments
  const today = new Date();
  const pastDate = new Date(today);
  pastDate.setDate(today.getDate() - 2);
  pastDate.setUTCHours(0, 0, 0, 0);

  const futureDate = new Date(today);
  futureDate.setDate(today.getDate() + 1);
  futureDate.setUTCHours(0, 0, 0, 0);

  // Past Completed Appointment with Doctor 1 & Patient 1
  const appt1 = await prisma.appointment.create({
    data: {
      bookingReference: 'REF-PAST01',
      patientId: patient1.id,
      doctorId: doc1.id,
      appointmentDate: pastDate,
      startTime: '09:00',
      endTime: '09:30',
      status: 'COMPLETED',
      symptoms: {
        mainSymptoms: 'Mild chest tightness during light jog, shortness of breath',
        duration: '3 days',
        severity: 'Moderate (5/10)',
        additionalSymptoms: 'Occasional dizziness in the morning',
        notes: 'No prior cardiac history in immediate family',
      },
    },
  });

  await prisma.preVisitSummary.create({
    data: {
      appointmentId: appt1.id,
      urgencyLevel: 'Medium',
      chiefComplaint: 'Patient reports 3-day history of exertional chest tightness and morning dizziness.',
      suggestedQuestions: [
        'Do symptoms worsen with specific physical activity levels?',
        'Have you noticed any palpitation or swelling in the lower extremities?',
        'What over-the-counter medications have you taken recently?'
      ],
      generationStatus: 'COMPLETED',
    },
  });

  const consultation1 = await prisma.consultation.create({
    data: {
      appointmentId: appt1.id,
      clinicalNotes: 'ECG performed in office showed normal sinus rhythm. Mild elevation in resting heart rate. Advised lipid panel and resting stress test.',
      diagnosis: 'Benign Exertional Chest Discomfort / Mild Stress Response',
      followUpInstructions: 'Return in 2 weeks for lipid panel review. Avoid strenuous exercise until test results return.',
      prescriptions: {
        create: [
          {
            medicationName: 'Metoprolol Succinate',
            dosage: '25mg',
            frequency: 'Once daily',
            duration: '14 days',
            instructions: 'Take once daily in the morning with food.',
          },
        ],
      },
    },
    include: { prescriptions: true },
  });

  await prisma.postVisitSummary.create({
    data: {
      consultationId: consultation1.id,
      summary: 'Your ECG test came back normal today. Your doctor has prescribed a mild daily medication to help stabilize your heart rate and requested a routine blood test.',
      medications: [
        {
          name: 'Metoprolol Succinate 25mg',
          schedule: 'Once daily (09:00 AM)',
          instructions: 'Take with breakfast',
        },
      ],
      followUpSteps: [
        'Schedule lipid panel blood test within 7 days',
        'Follow up appointment in 2 weeks',
      ],
      generationStatus: 'COMPLETED',
    },
  });

  // Upcoming Confirmed Appointment
  const appt2 = await prisma.appointment.create({
    data: {
      bookingReference: 'REF-FUTUR01',
      patientId: patient2.id,
      doctorId: doc2.id,
      appointmentDate: futureDate,
      startTime: '10:00',
      endTime: '10:30',
      status: 'CONFIRMED',
      symptoms: {
        mainSymptoms: 'Persistent skin rash on forearm with redness and itching',
        duration: '1 week',
        severity: 'Mild (3/10)',
        additionalSymptoms: 'Dry skin patch',
        notes: 'Tried hydrocortisone cream with minimal relief',
      },
    },
  });

  await prisma.preVisitSummary.create({
    data: {
      appointmentId: appt2.id,
      urgencyLevel: 'Low',
      chiefComplaint: 'Patient presents with 1-week history of itchy localized forearm rash resistant to OTC hydrocortisone.',
      suggestedQuestions: [
        'Have you introduced new soaps, detergents, or plants recently?',
        'Is there any scaling, oozing, or warmth in the affected skin region?',
        'Does itching disturb your sleep at night?'
      ],
      generationStatus: 'COMPLETED',
    },
  });

  console.log('✅ Sample appointments & consultations created successfully!');
  console.log('====================================================');
  console.log('🔑 SEED CREDENTIALS SUMMARY:');
  console.log('   Admin:    admin@healthcare.com / Password123!');
  console.log('   Doctor 1: dr.jenkins@healthcare.com / Password123!');
  console.log('   Doctor 2: dr.vance@healthcare.com / Password123!');
  console.log('   Doctor 3: dr.rostova@healthcare.com / Password123!');
  console.log('   Patient 1: john.doe@example.com / Password123!');
  console.log('   Patient 2: emily.smith@example.com / Password123!');
  console.log('====================================================');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
