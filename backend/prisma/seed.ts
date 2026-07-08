import { PrismaClient, Role, UserStatus, HolidayType } from '@prisma/client';
import * as bcryptjs from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const hashedPassword = await bcryptjs.hash('Admin@123', 12);
  const trainerPassword = await bcryptjs.hash('Trainer@123', 12);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@school.com' },
    update: {},
    create: {
      email: 'admin@school.com',
      password: hashedPassword,
      role: Role.ADMIN,
      status: UserStatus.ACTIVE,
      emailVerifiedAt: new Date(),
      trainerProfile: {
        create: {
          employeeId: 'ADM-001',
          fullName: 'System Admin',
          mobileNumber: '9876543210',
          email: 'admin@school.com',
          qualification: 'MBA',
          department: 'Administration',
          joiningDate: new Date('2024-01-01'),
        },
      },
    },
  });

  const trainer = await prisma.user.upsert({
    where: { email: 'trainer@school.com' },
    update: {},
    create: {
      email: 'trainer@school.com',
      password: trainerPassword,
      role: Role.TRAINER,
      status: UserStatus.ACTIVE,
      emailVerifiedAt: new Date(),
      trainerProfile: {
        create: {
          employeeId: 'TR-001',
          fullName: 'Demo Trainer',
          mobileNumber: '9876543211',
          email: 'trainer@school.com',
          qualification: 'M.Sc Computer Science',
          department: 'Computer Science',
          joiningDate: new Date('2024-06-01'),
          specialization: 'Robotics, Programming',
          bio: 'Experienced trainer with 5 years of teaching experience.',
        },
      },
    },
  });

  const academicYear = await prisma.academicYear.upsert({
    where: { name: '2026-27' },
    update: {},
    create: {
      name: '2026-27',
      startDate: new Date('2026-04-01'),
      endDate: new Date('2027-03-31'),
      isCurrent: true,
    },
  });

  const robotics = await prisma.course.upsert({
    where: { id: 'robotics-001' },
    update: {},
    create: {
      id: 'robotics-001',
      name: 'Robotics',
      code: 'ROB101',
      description: 'Learn robotics fundamentals, sensors, actuators, and programming.',
    },
  });

  const cs = await prisma.course.upsert({
    where: { id: 'cs-001' },
    update: {},
    create: {
      id: 'cs-001',
      name: 'Computer Science',
      code: 'CS101',
      description: 'Computer science fundamentals including programming, logic, and computing.',
    },
  });

  const roboticsSubs = [
    { name: 'Robotics Fundamentals', code: 'RF101' },
    { name: 'Sensors & Actuators', code: 'SA101' },
    { name: 'Robotics Programming', code: 'RP101' },
  ];

  for (const sub of roboticsSubs) {
    await prisma.subject.upsert({
      where: { id: `robotics-${sub.code}` },
      update: {},
      create: {
        id: `robotics-${sub.code}`,
        name: sub.name,
        code: sub.code,
        courseId: robotics.id,
      },
    });
  }

  const csSubs = [
    { name: 'Programming Basics', code: 'PB101' },
    { name: 'Computational Thinking', code: 'CT101' },
    { name: 'Web Fundamentals', code: 'WF101' },
  ];

  for (const sub of csSubs) {
    await prisma.subject.upsert({
      where: { id: `cs-${sub.code}` },
      update: {},
      create: {
        id: `cs-${sub.code}`,
        name: sub.name,
        code: sub.code,
        courseId: cs.id,
      },
    });
  }

  const gradeNames = [
    { name: '6', level: 6 },
    { name: '7', level: 7 },
    { name: '8', level: 8 },
  ];

  for (const g of gradeNames) {
    await prisma.grade.upsert({
      where: { id: `grade-${g.name}` },
      update: {},
      create: {
        id: `grade-${g.name}`,
        name: g.name,
        level: g.level,
      },
    });
  }

  const sectionNames = ['Jasmin', 'Rose', 'Lily', 'Vedantu'];

  for (const g of gradeNames) {
    const gradeRec = await prisma.grade.findUnique({ where: { id: `grade-${g.name}` } });
    if (!gradeRec) continue;
    for (const sectionName of sectionNames) {
      const sectionId = `section-${g.name}-${sectionName}`;
      await prisma.section.upsert({
        where: { id: sectionId },
        update: {},
        create: {
          id: sectionId,
          name: sectionName,
          gradeId: gradeRec.id,
          academicYearId: academicYear.id,
        },
      });
    }
  }

  const holidays = [
    { name: 'Republic Day', date: new Date('2027-01-26'), type: HolidayType.NATIONAL },
    { name: 'Independence Day', date: new Date('2026-08-15'), type: HolidayType.NATIONAL },
    { name: 'Gandhi Jayanti', date: new Date('2026-10-02'), type: HolidayType.NATIONAL },
    { name: 'Diwali', date: new Date('2026-10-31'), type: HolidayType.FESTIVAL },
    { name: 'Christmas', date: new Date('2026-12-25'), type: HolidayType.FESTIVAL },
    { name: 'Summer Vacation Start', date: new Date('2027-05-01'), type: HolidayType.SUMMER_VACATION },
    { name: 'Winter Vacation Start', date: new Date('2026-12-28'), type: HolidayType.WINTER_VACATION },
  ];

  for (const holiday of holidays) {
    await prisma.holiday.upsert({
      where: { academicYearId_date: { academicYearId: academicYear.id, date: holiday.date } },
      update: {},
      create: {
        academicYearId: academicYear.id,
        name: holiday.name,
        date: holiday.date,
        type: holiday.type,
      },
    });
  }

  console.log('Seed completed successfully');
  console.log(`Admin: admin@school.com / Admin@123`);
  console.log(`Trainer: trainer@school.com / Trainer@123`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
