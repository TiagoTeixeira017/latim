import { PrismaClient, ExperienceLevel, Sex, SurgeryType } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // ─── Doctors ───────────────────────────────────────────────────────────────
  const doctors = await Promise.all([
    prisma.doctor.create({
      data: {
        name: 'Dra. Ana Costa',
        birthDate: new Date('1975-03-12'),
        specialty: 'ORTHOPEDICS',
        experienceLevel: ExperienceLevel.HIGH,
      },
    }),
    prisma.doctor.create({
      data: {
        name: 'Dr. Bruno Ferreira',
        birthDate: new Date('1982-07-22'),
        specialty: 'ORTHOPEDICS',
        experienceLevel: ExperienceLevel.MEDIUM,
      },
    }),
    prisma.doctor.create({
      data: {
        name: 'Dra. Carla Mendes',
        birthDate: new Date('1970-11-05'),
        specialty: 'CARDIOLOGY',
        experienceLevel: ExperienceLevel.HIGH,
      },
    }),
    prisma.doctor.create({
      data: {
        name: 'Dr. David Sousa',
        birthDate: new Date('1988-02-18'),
        specialty: 'CARDIOLOGY',
        experienceLevel: ExperienceLevel.LOW,
      },
    }),
    prisma.doctor.create({
      data: {
        name: 'Dra. Elena Rodrigues',
        birthDate: new Date('1973-09-30'),
        specialty: 'NEUROLOGY',
        experienceLevel: ExperienceLevel.HIGH,
      },
    }),
    prisma.doctor.create({
      data: {
        name: 'Dr. Francisco Lima',
        birthDate: new Date('1980-04-14'),
        specialty: 'GENERAL_SURGERY',
        experienceLevel: ExperienceLevel.MEDIUM,
      },
    }),
    prisma.doctor.create({
      data: {
        name: 'Dr. Gabriel Santos',
        birthDate: new Date('1968-12-01'),
        specialty: 'GENERAL_SURGERY',
        experienceLevel: ExperienceLevel.HIGH,
      },
    }),
    prisma.doctor.create({
      data: {
        name: 'Dra. Helena Pereira',
        birthDate: new Date('1985-06-25'),
        specialty: 'UROLOGY',
        experienceLevel: ExperienceLevel.MEDIUM,
      },
    }),
    prisma.doctor.create({
      data: {
        name: 'Dra. Isabel Martins',
        birthDate: new Date('1978-08-09'),
        specialty: 'OPHTHALMOLOGY',
        experienceLevel: ExperienceLevel.HIGH,
      },
    }),
    prisma.doctor.create({
      data: {
        name: 'Dr. João Alves',
        birthDate: new Date('1983-01-17'),
        specialty: 'GYNECOLOGY',
        experienceLevel: ExperienceLevel.MEDIUM,
      },
    }),
  ]);

  console.log(`✅ Created ${doctors.length} doctors`);

  // ─── Rooms ─────────────────────────────────────────────────────────────────
  const rooms = await Promise.all([
    prisma.room.create({
      data: {
        name: 'OR-1',
        supportedSpecialties: ['ORTHOPEDICS', 'GENERAL_SURGERY'],
        available: true,
      },
    }),
    prisma.room.create({
      data: {
        name: 'OR-2',
        supportedSpecialties: ['CARDIOLOGY', 'NEUROLOGY'],
        available: true,
      },
    }),
    prisma.room.create({
      data: {
        name: 'OR-3',
        supportedSpecialties: ['GENERAL_SURGERY', 'UROLOGY'],
        available: true,
      },
    }),
    prisma.room.create({
      data: {
        name: 'OR-4',
        supportedSpecialties: ['OPHTHALMOLOGY', 'GYNECOLOGY'],
        available: true,
      },
    }),
    prisma.room.create({
      data: {
        name: 'OR-5',
        supportedSpecialties: ['ORTHOPEDICS', 'CARDIOLOGY', 'NEUROLOGY'],
        available: true,
      },
    }),
  ]);

  console.log(`✅ Created ${rooms.length} rooms`);

  // ─── Patients & Surgeries ──────────────────────────────────────────────────
  const patientData = [
    { name: 'Maria Oliveira', age: 67, sex: Sex.FEMALE },
    { name: 'João Nunes', age: 54, sex: Sex.MALE },
    { name: 'Rosa Carvalho', age: 72, sex: Sex.FEMALE },
    { name: 'António Silva', age: 45, sex: Sex.MALE },
    { name: 'Fernanda Castro', age: 61, sex: Sex.FEMALE },
    { name: 'Rui Pinto', age: 38, sex: Sex.MALE },
    { name: 'Leonor Teixeira', age: 55, sex: Sex.FEMALE },
    { name: 'Manuel Correia', age: 49, sex: Sex.MALE },
  ];

  const surgeryData = [
    {
      specialty: 'ORTHOPEDICS',
      duration: 120,
      urgencyLevel: 3,
      delayRisk: 0.4,
      type: SurgeryType.ELECTIVE,
    },
    {
      specialty: 'CARDIOLOGY',
      duration: 240,
      urgencyLevel: 9,
      delayRisk: 0.85,
      type: SurgeryType.URGENT,
    },
    {
      specialty: 'NEUROLOGY',
      duration: 300,
      urgencyLevel: 8,
      delayRisk: 0.9,
      type: SurgeryType.URGENT,
    },
    {
      specialty: 'GENERAL_SURGERY',
      duration: 90,
      urgencyLevel: 5,
      delayRisk: 0.3,
      type: SurgeryType.ELECTIVE,
    },
    {
      specialty: 'UROLOGY',
      duration: 150,
      urgencyLevel: 4,
      delayRisk: 0.5,
      type: SurgeryType.ELECTIVE,
    },
    {
      specialty: 'GENERAL_SURGERY',
      duration: 75,
      urgencyLevel: 7,
      delayRisk: 0.7,
      type: SurgeryType.URGENT,
    },
    {
      specialty: 'OPHTHALMOLOGY',
      duration: 60,
      urgencyLevel: 2,
      delayRisk: 0.2,
      type: SurgeryType.ELECTIVE,
    },
    {
      specialty: 'GYNECOLOGY',
      duration: 180,
      urgencyLevel: 6,
      delayRisk: 0.6,
      type: SurgeryType.ELECTIVE,
    },
  ];

  for (let i = 0; i < patientData.length; i++) {
    const patient = await prisma.patient.create({ data: patientData[i] });

    await prisma.surgery.create({
      data: {
        patientId: patient.id,
        ...surgeryData[i],
      },
    });

    // Add HPR for high-risk patients
    if (surgeryData[i].urgencyLevel >= 7) {
      await prisma.hPR.create({
        data: {
          patientId: patient.id,
          priorityScore: surgeryData[i].urgencyLevel * 10 + surgeryData[i].delayRisk * 5,
        },
      });
    }
  }

  console.log(`✅ Created ${patientData.length} patients with surgeries`);
  console.log('✅ Seed completed successfully');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
