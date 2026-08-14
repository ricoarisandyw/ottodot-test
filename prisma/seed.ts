import bcrypt from 'bcryptjs';
import { prisma } from '../src/lib/prisma';


async function main() {
  console.log('🌱 Starting database seeding for Ottodot Trial Booking System...\n');

  // Clean existing records (respecting cascading and foreign keys)
  await prisma.paymentAttempt.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.trialClass.deleteMany();
  await prisma.student.deleteMany();
  await prisma.user.deleteMany();

  const defaultPassword = await bcrypt.hash('password123', 10);

  // ==========================================
  // 1. Create Users (Admin & Parents)
  // ==========================================
  const admin = await prisma.user.create({
    data: {
      email: 'admin@ottodot.com',
      name: 'Admin Ottodot',
      password: defaultPassword,
      role: 'ADMIN',
    },
  });

  const parent1 = await prisma.user.create({
    data: {
      email: 'parent1@ottodot.com',
      name: 'Sarah Tan (Parent 1)',
      password: defaultPassword,
      role: 'PARENT',
    },
  });

  const parent2 = await prisma.user.create({
    data: {
      email: 'parent2@ottodot.com',
      name: 'David Lim (Parent 2)',
      password: defaultPassword,
      role: 'PARENT',
    },
  });

  const parent3 = await prisma.user.create({
    data: {
      email: 'parent3@ottodot.com',
      name: 'Elena Rostova (Parent 3)',
      password: defaultPassword,
      role: 'PARENT',
    },
  });

  console.log('👥 Created Users:');
  console.log(`   - Admin:    ${admin.email} (Role: ADMIN)`);
  console.log(`   - Parent 1: ${parent1.email}`);
  console.log(`   - Parent 2: ${parent2.email}`);
  console.log(`   - Parent 3: ${parent3.email}\n`);

  // ==========================================
  // 2. Create Students
  // ==========================================
  // Parent 1's children
  const studentLeo = await prisma.student.create({
    data: {
      name: 'Leo Tan',
      age: 8,
      parentId: parent1.id,
    },
  });

  const studentLucas = await prisma.student.create({
    data: {
      name: 'Lucas Wong',
      age: 8,
      parentId: parent1.id,
    },
  });

  // Parent 2's children
  const studentMaya = await prisma.student.create({
    data: {
      name: 'Maya Lim',
      age: 7,
      parentId: parent2.id,
    },
  });

  const studentSophia = await prisma.student.create({
    data: {
      name: 'Sophia Chen',
      age: 9,
      parentId: parent2.id,
    },
  });

  // Parent 3's child
  const studentNoah = await prisma.student.create({
    data: {
      name: 'Noah Rostova',
      age: 9,
      parentId: parent3.id,
    },
  });

  console.log('👶 Created Students:');
  console.log(`   - Parent 1: Leo Tan (${studentLeo.id}), Lucas Wong (${studentLucas.id})`);
  console.log(`   - Parent 2: Maya Lim (${studentMaya.id}), Sophia Chen (${studentSophia.id})`);
  console.log(`   - Parent 3: Noah Rostova (${studentNoah.id})\n`);

  // ==========================================
  // 3. Create Trial Classes & Scenarios
  // ==========================================
  const now = new Date();
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const dayAfterTomorrow = new Date(now.getTime() + 48 * 60 * 60 * 1000);
  const threeDaysLater = new Date(now.getTime() + 72 * 60 * 60 * 1000);

  // SCENARIO 1: Open Available Class (0/4 Confirmed)
  const classOpen = await prisma.trialClass.create({
    data: {
      title: '🧪 Fun Science Explorer: Chemical Reactions',
      subject: 'Science',
      startTime: new Date(tomorrow.setHours(10, 0, 0, 0)),
      endTime: new Date(tomorrow.setHours(11, 0, 0, 0)),
      maxCapacity: 4,
    },
  });

  // SCENARIO 2 & 3: Near-Full Class (3/4 Confirmed - 1 Seat Remaining)
  // Used for: Last-seat race test & Duplicate booking test (Leo Tan already booked)
  const classNearFull = await prisma.trialClass.create({
    data: {
      title: '📐 Math Olympiad Tactics & Logic Puzzles',
      subject: 'Mathematics',
      startTime: new Date(tomorrow.setHours(14, 0, 0, 0)),
      endTime: new Date(tomorrow.setHours(15, 0, 0, 0)),
      maxCapacity: 4,
    },
  });

  const nearFullStudents = [
    { student: studentLeo, parent: parent1 },
    { student: studentMaya, parent: parent2 },
    { student: studentNoah, parent: parent3 },
  ];

  for (const { student, parent } of nearFullStudents) {
    const booking = await prisma.booking.create({
      data: {
        studentId: student.id,
        trialClassId: classNearFull.id,
        userId: parent.id,
        status: 'CONFIRMED',
      },
    });
    await prisma.paymentAttempt.create({
      data: {
        bookingId: booking.id,
        amount: 25.0,
        status: 'SUCCESS',
      },
    });
  }

  // SCENARIO 4: Payment Failure Simulation (0/4 Confirmed Roster)
  // Has 1 PAYMENT_FAILED booking with FAILED PaymentAttempt.
  // Proves child is NOT added to confirmed roster and seats remain 4/4 available.
  const classPaymentFail = await prisma.trialClass.create({
    data: {
      title: '🎨 Creative Coding & Game Logic',
      subject: 'Computer Science',
      startTime: new Date(dayAfterTomorrow.setHours(10, 0, 0, 0)),
      endTime: new Date(dayAfterTomorrow.setHours(11, 0, 0, 0)),
      maxCapacity: 4,
    },
  });

  const failedBooking = await prisma.booking.create({
    data: {
      studentId: studentLucas.id,
      trialClassId: classPaymentFail.id,
      userId: parent1.id,
      status: 'PAYMENT_FAILED',
    },
  });

  await prisma.paymentAttempt.create({
    data: {
      bookingId: failedBooking.id,
      amount: 25.0,
      status: 'FAILED',
      failureReason: 'Card declined: Insufficient funds (Mock Simulation)',
    },
  });

  // SCENARIO 5: Full Class (4/4 Confirmed - 0 Seats Remaining)
  // Tests rejection when booking an already full class
  const classFull = await prisma.trialClass.create({
    data: {
      title: '🚀 Junior Space Academy & Rocket Physics',
      subject: 'Astronomy & Physics',
      startTime: new Date(threeDaysLater.setHours(16, 0, 0, 0)),
      endTime: new Date(threeDaysLater.setHours(17, 0, 0, 0)),
      maxCapacity: 4,
    },
  });

  const fullClassRoster = [
    { student: studentLeo, parent: parent1 },
    { student: studentMaya, parent: parent2 },
    { student: studentNoah, parent: parent3 },
    { student: studentSophia, parent: parent2 },
  ];

  for (const { student, parent } of fullClassRoster) {
    const booking = await prisma.booking.create({
      data: {
        studentId: student.id,
        trialClassId: classFull.id,
        userId: parent.id,
        status: 'CONFIRMED',
      },
    });
    await prisma.paymentAttempt.create({
      data: {
        bookingId: booking.id,
        amount: 25.0,
        status: 'SUCCESS',
      },
    });
  }

  // ==========================================
  // Summary Log
  // ==========================================
  console.log('🏫 Seeded Classes & Test Scenarios:');
  console.log(`   1. [OPEN: 0/4]        "${classOpen.title}" (ID: ${classOpen.id})`);
  console.log(`   2. [NEAR-FULL: 3/4]   "${classNearFull.title}" (ID: ${classNearFull.id})`);
  console.log(`      ↳ Confirmed Students: Leo Tan, Maya Lim, Noah Rostova (1 seat left for race test)`);
  console.log(`   3. [PAYMENT FAIL: 0/4] "${classPaymentFail.title}" (ID: ${classPaymentFail.id})`);
  console.log(`      ↳ Failed Booking: Lucas Wong (PAYMENT_FAILED - 0 confirmed students on roster)`);
  console.log(`   4. [FULL: 4/4]        "${classFull.title}" (ID: ${classFull.id})`);
  console.log(`      ↳ Confirmed Students: Leo, Maya, Noah, Sophia (0 seats left)`);

  console.log('\n🔑 Test Accounts (Password: password123):');
  console.log('   - Admin:    admin@ottodot.com');
  console.log('   - Parent 1: parent1@ottodot.com (Children: Leo Tan, Lucas Wong)');
  console.log('   - Parent 2: parent2@ottodot.com (Children: Maya Lim, Sophia Chen)');
  console.log('   - Parent 3: parent3@ottodot.com (Children: Noah Rostova)');
  console.log('\n✅ Seeding finished successfully!\n');
}

main()
  .catch((e) => {
    console.error('❌ Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
