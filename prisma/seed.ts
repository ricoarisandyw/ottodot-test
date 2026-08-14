import bcrypt from 'bcryptjs';
import { prisma } from '../src/server/db';

async function main() {
  console.log('🌱 Starting database seeding...');

  // Clean existing records
  await prisma.paymentAttempt.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.trialClass.deleteMany();
  await prisma.student.deleteMany();
  await prisma.user.deleteMany();

  const defaultPassword = await bcrypt.hash('password123', 10);

  // 1. Create Admin Account
  const admin = await prisma.user.create({
    data: {
      email: 'admin@ottodot.com',
      name: 'Admin Ottodot',
      password: defaultPassword,
      role: 'ADMIN',
    },
  });
  console.log('✅ Created Admin:', admin.email);

  // 2. Create Parent Accounts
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
  console.log('✅ Created Parents: parent1, parent2, parent3');

  // 3. Create Students
  const student1 = await prisma.student.create({
    data: {
      name: 'Leo Tan',
      age: 8,
      parentId: parent1.id,
    },
  });

  const student2 = await prisma.student.create({
    data: {
      name: 'Maya Lim',
      age: 7,
      parentId: parent2.id,
    },
  });

  const student3 = await prisma.student.create({
    data: {
      name: 'Noah Rostova',
      age: 9,
      parentId: parent3.id,
    },
  });

  const extraStudent1 = await prisma.student.create({
    data: {
      name: 'Lucas Wong',
      age: 8,
      parentId: parent1.id,
    },
  });

  const extraStudent2 = await prisma.student.create({
    data: {
      name: 'Sophia Chen',
      age: 9,
      parentId: parent2.id,
    },
  });

  // 4. Create Trial Classes
  const now = new Date();
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const dayAfterTomorrow = new Date(now.getTime() + 48 * 60 * 60 * 1000);

  // Class 1: Available (0/4 booked)
  const classOpen = await prisma.trialClass.create({
    data: {
      title: '🧪 Fun Science Explorer: Chemical Reactions',
      subject: 'Science',
      startTime: new Date(tomorrow.setHours(10, 0, 0, 0)),
      endTime: new Date(tomorrow.setHours(11, 0, 0, 0)),
      maxCapacity: 4,
    },
  });

  // Class 2: Near Full (3/4 booked - 1 seat remaining)
  const classNearFull = await prisma.trialClass.create({
    data: {
      title: '📐 Math Olympiad Tactics & Logic Puzzles',
      subject: 'Mathematics',
      startTime: new Date(tomorrow.setHours(14, 0, 0, 0)),
      endTime: new Date(tomorrow.setHours(15, 0, 0, 0)),
      maxCapacity: 4,
    },
  });

  // Add 3 confirmed bookings to classNearFull
  const nearFullStudents = [student1, student2, extraStudent1];
  for (const st of nearFullStudents) {
    const booking = await prisma.booking.create({
      data: {
        studentId: st.id,
        trialClassId: classNearFull.id,
        userId: st.parentId,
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

  // Class 3: Full (4/4 booked)
  const classFull = await prisma.trialClass.create({
    data: {
      title: '🚀 Junior Space Academy & Rocket Physics',
      subject: 'Astronomy & Physics',
      startTime: new Date(dayAfterTomorrow.setHours(16, 0, 0, 0)),
      endTime: new Date(dayAfterTomorrow.setHours(17, 0, 0, 0)),
      maxCapacity: 4,
    },
  });

  // Add 4 confirmed bookings to classFull
  const fullStudents = [student1, student2, student3, extraStudent2];
  for (const st of fullStudents) {
    const booking = await prisma.booking.create({
      data: {
        studentId: st.id,
        trialClassId: classFull.id,
        userId: st.parentId,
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

  console.log('✅ Seeding completed successfully!');
  console.log('📋 Test Accounts:');
  console.log('   Admin:    admin@ottodot.com / password123');
  console.log('   Parent 1: parent1@ottodot.com / password123');
  console.log('   Parent 2: parent2@ottodot.com / password123');
}

main()
  .catch((e) => {
    console.error('❌ Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
