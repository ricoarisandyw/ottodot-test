import { describe, it, expect, beforeEach } from 'vitest';
import bcrypt from 'bcryptjs';
import { appRouter } from '../server/routers/_app';
import { createInnerTRPCContext } from '../server/trpc';
import { prisma } from '../lib/prisma';


describe('Last-Seat Concurrency & Race Condition Tests', () => {
  let parentA: { id: string; name: string; email: string; role: 'PARENT' };
  let parentB: { id: string; name: string; email: string; role: 'PARENT' };
  let childAId: string;
  let childBId: string;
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
          in: ['parent_a_race@ottodot.com', 'parent_b_race@ottodot.com', 'initial_parent@ottodot.com'],
        },
      },
    });

    const defaultPassword = await bcrypt.hash('password123', 10);

    // Initial parent to occupy 3 seats
    const initialParent = await prisma.user.create({
      data: {
        name: 'Initial Parent',
        email: 'initial_parent@ottodot.com',
        password: defaultPassword,
        role: 'PARENT',
      },
    });

    // Create trial class with capacity 4
    const trialClass = await prisma.trialClass.create({
      data: {
        title: 'High Demand Science Camp',
        subject: 'Science',
        startTime: new Date(Date.now() + 86400000),
        endTime: new Date(Date.now() + 90000000),
        maxCapacity: 4,
      },
    });
    testClassId = trialClass.id;

    // Seed 3 confirmed bookings (1 seat remaining)
    for (let i = 1; i <= 3; i++) {
      const student = await prisma.student.create({
        data: {
          name: `Seat Occupant ${i}`,
          age: 8,
          parentId: initialParent.id,
        },
      });

      const booking = await prisma.booking.create({
        data: {
          studentId: student.id,
          trialClassId: trialClass.id,
          userId: initialParent.id,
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

    // Create User A & User B
    const userA = await prisma.user.create({
      data: {
        name: 'User A',
        email: 'parent_a_race@ottodot.com',
        password: defaultPassword,
        role: 'PARENT',
      },
    });
    parentA = { id: userA.id, name: userA.name, email: userA.email, role: 'PARENT' };

    const childA = await prisma.student.create({
      data: { name: 'Child A', age: 7, parentId: userA.id },
    });
    childAId = childA.id;

    const userB = await prisma.user.create({
      data: {
        name: 'User B',
        email: 'parent_b_race@ottodot.com',
        password: defaultPassword,
        role: 'PARENT',
      },
    });
    parentB = { id: userB.id, name: userB.name, email: userB.email, role: 'PARENT' };

    const childB = await prisma.student.create({
      data: { name: 'Child B', age: 8, parentId: userB.id },
    });
    childBId = childB.id;
  });

  it('guarantees at most ONE user secures the final seat when 2 users race simultaneously', async () => {
    const callerA = appRouter.createCaller(
      createInnerTRPCContext({
        session: {
          user: parentA,
          expires: new Date(Date.now() + 3600000).toISOString(),
        },
      })
    );

    const callerB = appRouter.createCaller(
      createInnerTRPCContext({
        session: {
          user: parentB,
          expires: new Date(Date.now() + 3600000).toISOString(),
        },
      })
    );

    // Both users initiate booking creation for the last remaining seat
    const bookingA = await callerA.booking.create({
      studentId: childAId,
      trialClassId: testClassId,
    });

    const bookingB = await callerB.booking.create({
      studentId: childBId,
      trialClassId: testClassId,
    });

    expect(bookingA.status).toBe('PENDING_PAYMENT');
    expect(bookingB.status).toBe('PENDING_PAYMENT');

    // Simulate simultaneous payment confirmation race
    const results = await Promise.all([
      callerA.booking.confirmPayment({ bookingId: bookingA.id }),
      callerB.booking.confirmPayment({ bookingId: bookingB.id }),
    ]);

    const successes = results.filter((r) => r.success);
    const failures = results.filter((r) => !r.success);

    // Exactly one must succeed and one must fail due to capacity limit
    expect(successes.length).toBe(1);
    expect(failures.length).toBe(1);
    expect(successes[0].status).toBe('CONFIRMED');
    expect(failures[0].status).toBe('PAYMENT_FAILED');

    // Verify DB state: total confirmed bookings must be EXACTLY 4 (never 5)
    const confirmedBookings = await prisma.booking.findMany({
      where: {
        trialClassId: testClassId,
        status: 'CONFIRMED',
      },
    });
    expect(confirmedBookings.length).toBe(4);

    // Verify the losing booking is recorded as PAYMENT_FAILED with a FAILED payment attempt
    const failedBookings = await prisma.booking.findMany({
      where: {
        trialClassId: testClassId,
        status: 'PAYMENT_FAILED',
      },
      include: {
        paymentAttempt: true,
      },
    });
    expect(failedBookings.length).toBe(1);
    expect(failedBookings[0].status).toBe('PAYMENT_FAILED');
    expect(failedBookings[0].paymentAttempt?.status).toBe('FAILED');

    // Verify public class listing reflects full capacity (0 seats remaining)
    const publicCaller = appRouter.createCaller(createInnerTRPCContext({ session: null }));
    const classDetail = await publicCaller.class.getById({ classId: testClassId });
    expect(classDetail.confirmedCount).toBe(4);
    expect(classDetail.remainingSeats).toBe(0);
    expect(classDetail.isFull).toBe(true);
  });
});
