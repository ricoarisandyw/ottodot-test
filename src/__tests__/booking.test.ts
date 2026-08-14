import { describe, it, expect, beforeEach } from 'vitest';
import bcrypt from 'bcryptjs';
import { appRouter } from '../server/routers/_app';
import { createInnerTRPCContext } from '../server/trpc';
import { prisma } from '../lib/prisma';


describe('Booking & Student Router Tests', () => {
  let parentUser: { id: string; name: string; email: string; role: 'PARENT' };
  let student1Id: string;
  let student2Id: string;
  let testClassId: string;

  beforeEach(async () => {
    // Clean up
    await prisma.paymentAttempt.deleteMany();
    await prisma.booking.deleteMany();
    await prisma.trialClass.deleteMany();
    await prisma.student.deleteMany();
    await prisma.user.deleteMany({
      where: { email: 'booking_parent_test@ottodot.com' },
    });

    const defaultPassword = await bcrypt.hash('password123', 10);
    const parent = await prisma.user.create({
      data: {
        name: 'Booking Parent',
        email: 'booking_parent_test@ottodot.com',
        password: defaultPassword,
        role: 'PARENT',
      },
    });
    parentUser = { id: parent.id, name: parent.name, email: parent.email, role: 'PARENT' };

    const st1 = await prisma.student.create({
      data: { name: 'Alice Child', age: 7, parentId: parent.id },
    });
    student1Id = st1.id;

    const st2 = await prisma.student.create({
      data: { name: 'Bob Child', age: 9, parentId: parent.id },
    });
    student2Id = st2.id;

    const trialClass = await prisma.trialClass.create({
      data: {
        title: 'Math Marvels',
        subject: 'Mathematics',
        startTime: new Date(Date.now() + 86400000),
        endTime: new Date(Date.now() + 90000000),
        maxCapacity: 4,
      },
    });
    testClassId = trialClass.id;
  });

  it('allows parent to list and create student profiles', async () => {
    const caller = appRouter.createCaller(
      createInnerTRPCContext({
        session: {
          user: parentUser,
          expires: new Date(Date.now() + 3600000).toISOString(),
        },
      })
    );

    const initialList = await caller.student.list();
    expect(initialList.length).toBe(2);

    const newStudent = await caller.student.create({
      name: 'Charlie Child',
      age: 6,
    });
    expect(newStudent.name).toBe('Charlie Child');
    expect(newStudent.parentId).toBe(parentUser.id);

    const updatedList = await caller.student.list();
    expect(updatedList.length).toBe(3);
  });

  it('creates booking in PENDING_PAYMENT status and confirms via successful payment', async () => {
    const caller = appRouter.createCaller(
      createInnerTRPCContext({
        session: {
          user: parentUser,
          expires: new Date(Date.now() + 3600000).toISOString(),
        },
      })
    );

    // Step 1: Create booking
    const booking = await caller.booking.create({
      studentId: student1Id,
      trialClassId: testClassId,
    });

    expect(booking.status).toBe('PENDING_PAYMENT');
    expect(booking.studentId).toBe(student1Id);

    // Step 2: Confirm Payment
    const paymentResult = await caller.booking.confirmPayment({
      bookingId: booking.id,
      simulateFailure: false,
    });

    expect(paymentResult.success).toBe(true);
    expect(paymentResult.status).toBe('CONFIRMED');
    expect(paymentResult.booking.status).toBe('CONFIRMED');

    // Step 3: Verify Status Query
    const status = await caller.booking.getStatus({ bookingId: booking.id });
    expect(status.status).toBe('CONFIRMED');
    expect(status.paymentAttempt?.status).toBe('SUCCESS');
  });

  it('prevents duplicate booking for the same child in the same trial class', async () => {
    const caller = appRouter.createCaller(
      createInnerTRPCContext({
        session: {
          user: parentUser,
          expires: new Date(Date.now() + 3600000).toISOString(),
        },
      })
    );

    // Create & Confirm first booking
    const booking = await caller.booking.create({
      studentId: student1Id,
      trialClassId: testClassId,
    });
    await caller.booking.confirmPayment({
      bookingId: booking.id,
      simulateFailure: false,
    });

    // Attempt second booking for same student and class
    await expect(
      caller.booking.create({
        studentId: student1Id,
        trialClassId: testClassId,
      })
    ).rejects.toThrowError('This child is already confirmed for this trial class.');
  });

  it('handles simulated payment failure safely without reserving a confirmed seat', async () => {
    const caller = appRouter.createCaller(
      createInnerTRPCContext({
        session: {
          user: parentUser,
          expires: new Date(Date.now() + 3600000).toISOString(),
        },
      })
    );

    // Create booking
    const booking = await caller.booking.create({
      studentId: student2Id,
      trialClassId: testClassId,
    });

    // Simulate payment failure
    const paymentResult = await caller.booking.confirmPayment({
      bookingId: booking.id,
      simulateFailure: true,
    });

    expect(paymentResult.success).toBe(false);
    expect(paymentResult.status).toBe('PAYMENT_FAILED');

    // Verify class list confirmed count remains 0
    const publicCaller = appRouter.createCaller(createInnerTRPCContext({ session: null }));
    const classes = await publicCaller.class.list();
    const targetClass = classes.find((c) => c.id === testClassId);
    expect(targetClass?.confirmedCount).toBe(0);
    expect(targetClass?.remainingSeats).toBe(4);
  });

  it('allows cancelling a pending booking reservation', async () => {
    const caller = appRouter.createCaller(
      createInnerTRPCContext({
        session: {
          user: parentUser,
          expires: new Date(Date.now() + 3600000).toISOString(),
        },
      })
    );

    const booking = await caller.booking.create({
      studentId: student1Id,
      trialClassId: testClassId,
    });
    expect(booking.status).toBe('PENDING_PAYMENT');

    const cancelled = await caller.booking.cancel({
      bookingId: booking.id,
    });
    expect(cancelled.status).toBe('CANCELLED');

    const statusCheck = await caller.booking.getStatus({ bookingId: booking.id });
    expect(statusCheck.status).toBe('CANCELLED');
  });
});
