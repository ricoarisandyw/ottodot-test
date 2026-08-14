import { describe, it, expect, beforeEach } from 'vitest';
import bcrypt from 'bcryptjs';
import { appRouter } from '../server/routers/_app';
import { createInnerTRPCContext } from '../server/trpc';
import { prisma } from '../lib/prisma';


describe('Trial Class Router Tests', () => {
  let adminUser: { id: string; name: string; email: string; role: 'ADMIN' };
  let parentUser: { id: string; name: string; email: string; role: 'PARENT' };
  let testClassId: string;

  beforeEach(async () => {
    // Clean up previous test artifacts
    await prisma.paymentAttempt.deleteMany();
    await prisma.booking.deleteMany();
    await prisma.trialClass.deleteMany();
    await prisma.student.deleteMany();
    await prisma.user.deleteMany({
      where: {
        email: {
          in: ['admin_class_test@ottodot.com', 'parent_class_test@ottodot.com'],
        },
      },
    });

    const defaultPassword = await bcrypt.hash('password123', 10);

    const admin = await prisma.user.create({
      data: {
        name: 'Admin Tester',
        email: 'admin_class_test@ottodot.com',
        password: defaultPassword,
        role: 'ADMIN',
      },
    });
    adminUser = { id: admin.id, name: admin.name, email: admin.email, role: 'ADMIN' };

    const parent = await prisma.user.create({
      data: {
        name: 'Parent Tester',
        email: 'parent_class_test@ottodot.com',
        password: defaultPassword,
        role: 'PARENT',
      },
    });
    parentUser = { id: parent.id, name: parent.name, email: parent.email, role: 'PARENT' };

    const student = await prisma.student.create({
      data: {
        name: 'Little Tommy',
        age: 8,
        parentId: parent.id,
      },
    });

    // Create a trial class with 1 confirmed booking
    const trialClass = await prisma.trialClass.create({
      data: {
        title: 'Roblox Lua Coding',
        subject: 'Coding',
        startTime: new Date(Date.now() + 86400000),
        endTime: new Date(Date.now() + 90000000),
        maxCapacity: 4,
      },
    });
    testClassId = trialClass.id;

    await prisma.booking.create({
      data: {
        studentId: student.id,
        trialClassId: trialClass.id,
        userId: parent.id,
        status: 'CONFIRMED',
      },
    });
  });

  it('allows public query of trial classes with real-time seat counts', async () => {
    const caller = appRouter.createCaller(createInnerTRPCContext({ session: null }));
    const classes = await caller.class.list();

    expect(classes.length).toBeGreaterThan(0);
    const target = classes.find((c) => c.id === testClassId);
    expect(target).toBeDefined();
    expect(target?.title).toBe('Roblox Lua Coding');
    expect(target?.confirmedCount).toBe(1);
    expect(target?.remainingSeats).toBe(3);
    expect(target?.isFull).toBe(false);
  });

  it('allows public query of a specific trial class by ID', async () => {
    const caller = appRouter.createCaller(createInnerTRPCContext({ session: null }));
    const detail = await caller.class.getById({ classId: testClassId });

    expect(detail.id).toBe(testClassId);
    expect(detail.confirmedCount).toBe(1);
    expect(detail.remainingSeats).toBe(3);
  });

  it('allows ADMIN to view class roster', async () => {
    const adminCaller = appRouter.createCaller(
      createInnerTRPCContext({
        session: {
          user: adminUser,
          expires: new Date(Date.now() + 3600000).toISOString(),
        },
      })
    );

    const roster = await adminCaller.class.roster({ classId: testClassId });
    expect(roster.class.id).toBe(testClassId);
    expect(roster.roster.length).toBe(1);
    expect(roster.roster[0].studentName).toBe('Little Tommy');
    expect(roster.roster[0].parentEmail).toBe('parent_class_test@ottodot.com');
  });

  it('blocks PARENT from viewing class roster with FORBIDDEN error', async () => {
    const parentCaller = appRouter.createCaller(
      createInnerTRPCContext({
        session: {
          user: parentUser,
          expires: new Date(Date.now() + 3600000).toISOString(),
        },
      })
    );

    await expect(parentCaller.class.roster({ classId: testClassId })).rejects.toThrowError(
      'Admin access required for this action'
    );
  });

  it('throws NOT_FOUND when querying non-existent class by ID or roster', async () => {
    const caller = appRouter.createCaller(createInnerTRPCContext({ session: null }));
    await expect(caller.class.getById({ classId: 'non-existent-id' })).rejects.toThrowError(
      'Trial class not found'
    );

    const adminCaller = appRouter.createCaller(
      createInnerTRPCContext({
        session: {
          user: adminUser,
          expires: new Date(Date.now() + 3600000).toISOString(),
        },
      })
    );
    await expect(adminCaller.class.roster({ classId: 'non-existent-id' })).rejects.toThrowError(
      'Trial class not found'
    );
  });
});

