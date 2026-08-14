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
      where: {
        email: {
          in: ['booking_parent_test@ottodot.com', 'other_parent_booking@ottodot.com'],
        },
      },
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

  it('rejects booking creation if the trial class is already full (4/4)', async () => {
    const caller = appRouter.createCaller(
      createInnerTRPCContext({
        session: {
          user: parentUser,
          expires: new Date(Date.now() + 3600000).toISOString(),
        },
      })
    );

    // Fill the class to 4 confirmed students
    for (let i = 1; i <= 4; i++) {
      const dummyStudent = await prisma.student.create({
        data: { name: `Fill Child ${i}`, parentId: parentUser.id },
      });
      await prisma.booking.create({
        data: {
          studentId: dummyStudent.id,
          trialClassId: testClassId,
          userId: parentUser.id,
          status: 'CONFIRMED',
        },
      });
    }

    // Attempt to create a 5th booking
    await expect(
      caller.booking.create({
        studentId: student1Id,
        trialClassId: testClassId,
      })
    ).rejects.toThrowError(/This class is already full/);
  });

  it('prevents booking a student profile owned by another parent with FORBIDDEN error', async () => {
    const otherParent = await prisma.user.create({
      data: {
        name: 'Other Parent',
        email: 'other_parent_booking@ottodot.com',
        password: 'password123',
        role: 'PARENT',
      },
    });

    const otherStudent = await prisma.student.create({
      data: { name: 'Stranger Child', parentId: otherParent.id },
    });

    const caller = appRouter.createCaller(
      createInnerTRPCContext({
        session: {
          user: parentUser,
          expires: new Date(Date.now() + 3600000).toISOString(),
        },
      })
    );

    await expect(
      caller.booking.create({
        studentId: otherStudent.id,
        trialClassId: testClassId,
      })
    ).rejects.toThrowError('You can only book trials for your own children');
  });

  it('allows parent to retrieve their booking list via myBookings', async () => {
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

    const myBookings = await caller.booking.myBookings();
    expect(myBookings.length).toBeGreaterThanOrEqual(1);
    const found = myBookings.find((b) => b.id === booking.id);
    expect(found).toBeDefined();
    expect(found?.student?.id).toBe(student1Id);
    expect(found?.trialClass?.id).toBe(testClassId);
  });

  it('handles not found and unauthorized error paths across booking procedures', async () => {
    const caller = appRouter.createCaller(
      createInnerTRPCContext({
        session: {
          user: parentUser,
          expires: new Date(Date.now() + 3600000).toISOString(),
        },
      })
    );

    // Student not found
    await expect(
      caller.booking.create({
        studentId: 'non-existent-student',
        trialClassId: testClassId,
      })
    ).rejects.toThrowError('Student profile not found');

    // Trial class not found
    await expect(
      caller.booking.create({
        studentId: student1Id,
        trialClassId: 'non-existent-class',
      })
    ).rejects.toThrowError('Trial class not found');

    // Booking not found
    await expect(caller.booking.getStatus({ bookingId: 'non-existent-booking' })).rejects.toThrowError(
      'Booking not found'
    );
    await expect(caller.booking.cancel({ bookingId: 'non-existent-booking' })).rejects.toThrowError(
      'Booking not found'
    );
  });

  it('handles booking retries and blocks cancellation of confirmed bookings', async () => {
    const caller = appRouter.createCaller(
      createInnerTRPCContext({
        session: {
          user: parentUser,
          expires: new Date(Date.now() + 3600000).toISOString(),
        },
      })
    );

    // Create initial booking
    const booking1 = await caller.booking.create({
      studentId: student1Id,
      trialClassId: testClassId,
    });

    // Calling create again while PENDING returns same booking
    const bookingRepeat = await caller.booking.create({
      studentId: student1Id,
      trialClassId: testClassId,
    });
    expect(bookingRepeat.id).toBe(booking1.id);

    // Confirm booking
    await caller.booking.confirmPayment({ bookingId: booking1.id });

    // Attempting to cancel confirmed booking throws BAD_REQUEST
    await expect(caller.booking.cancel({ bookingId: booking1.id })).rejects.toThrowError(
      'Confirmed bookings cannot be cancelled via this payment page.'
    );

    // Test retry from CANCELLED booking
    const booking2 = await caller.booking.create({
      studentId: student2Id,
      trialClassId: testClassId,
    });
    await caller.booking.cancel({ bookingId: booking2.id });
    const retriedBooking = await caller.booking.create({
      studentId: student2Id,
      trialClassId: testClassId,
    });
    expect(retriedBooking.id).toBe(booking2.id);
    expect(retriedBooking.status).toBe('PENDING_PAYMENT');
  });

  it('blocks unauthorized parents from viewing or cancelling someone elses booking', async () => {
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

    const otherParent = await prisma.user.create({
      data: {
        name: 'Spy Parent',
        email: 'other_parent_booking@ottodot.com',
        password: 'password123',
        role: 'PARENT',
      },
    });

    const unauthorizedCaller = appRouter.createCaller(
      createInnerTRPCContext({
        session: {
          user: { id: otherParent.id, name: otherParent.name, email: otherParent.email, role: 'PARENT' },
          expires: new Date(Date.now() + 3600000).toISOString(),
        },
      })
    );

    await expect(unauthorizedCaller.booking.getStatus({ bookingId: booking.id })).rejects.toThrowError(
      'Unauthorized access to this booking'
    );
    await expect(unauthorizedCaller.booking.cancel({ bookingId: booking.id })).rejects.toThrowError(
      'Unauthorized access to this booking'
    );
  });
});



