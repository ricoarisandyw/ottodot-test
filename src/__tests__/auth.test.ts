import { describe, it, expect, beforeEach } from 'vitest';
import bcrypt from 'bcryptjs';
import { appRouter } from '../server/routers/_app';
import { createInnerTRPCContext } from '../server/trpc';
import { prisma } from '../lib/prisma';


describe('Authentication & RBAC Tests', () => {
  const testEmail = 'test_parent_auth@ottodot.com';

  beforeEach(async () => {
    // Clean up test user
    await prisma.user.deleteMany({
      where: { email: { in: [testEmail, 'test_admin_auth@ottodot.com'] } },
    });
  });

  it('successfully creates a new PARENT user with hashed password', async () => {
    const caller = appRouter.createCaller(createInnerTRPCContext({ session: null }));

    const res = await caller.auth.signup({
      name: 'Test Parent',
      email: testEmail,
      password: 'mypassword123',
      role: 'PARENT',
    });

    expect(res.success).toBe(true);
    expect(res.user.email).toBe(testEmail);
    expect(res.user.role).toBe('PARENT');

    // Verify DB record and password hashing
    const dbUser = await prisma.user.findUnique({
      where: { email: testEmail },
    });
    expect(dbUser).toBeDefined();
    expect(dbUser?.name).toBe('Test Parent');
    expect(dbUser?.password).not.toBe('mypassword123');

    const isMatch = await bcrypt.compare('mypassword123', dbUser!.password);
    expect(isMatch).toBe(true);
  });

  it('rejects duplicate user signup with CONFLICT error', async () => {
    const caller = appRouter.createCaller(createInnerTRPCContext({ session: null }));

    // First signup
    await caller.auth.signup({
      name: 'Initial User',
      email: testEmail,
      password: 'password123',
      role: 'PARENT',
    });

    // Duplicate attempt
    await expect(
      caller.auth.signup({
        name: 'Duplicate User',
        email: testEmail,
        password: 'anotherpassword',
        role: 'PARENT',
      })
    ).rejects.toThrowError('An account with this email already exists.');
  });

  it('validates password length and email format via Zod', async () => {
    const caller = appRouter.createCaller(createInnerTRPCContext({ session: null }));

    // Short password
    await expect(
      caller.auth.signup({
        name: 'Short Pass User',
        email: 'valid@example.com',
        password: '123',
        role: 'PARENT',
      })
    ).rejects.toThrow();

    // Invalid email
    await expect(
      caller.auth.signup({
        name: 'Bad Email User',
        email: 'not-an-email',
        password: 'password123',
        role: 'PARENT',
      })
    ).rejects.toThrow();
  });

  it('fetches authenticated profile via auth.me for logged in user', async () => {
    // Create user in DB
    const hashedPassword = await bcrypt.hash('password123', 10);
    const user = await prisma.user.create({
      data: {
        name: 'Active Parent',
        email: testEmail,
        password: hashedPassword,
        role: 'PARENT',
      },
    });

    const caller = appRouter.createCaller(
      createInnerTRPCContext({
        session: {
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: 'PARENT',
          },
          expires: new Date(Date.now() + 3600000).toISOString(),
        },
      })
    );

    const profile = await caller.auth.me();
    expect(profile.id).toBe(user.id);
    expect(profile.email).toBe(testEmail);
    expect(profile.role).toBe('PARENT');
  });

  it('rejects unauthenticated access to auth.me', async () => {
    const unauthedCaller = appRouter.createCaller(createInnerTRPCContext({ session: null }));

    await expect(unauthedCaller.auth.me()).rejects.toThrowError('You must be logged in to access this resource');
  });

  it('returns current session via auth.getSession', async () => {
    const caller = appRouter.createCaller(
      createInnerTRPCContext({
        session: {
          user: { id: 'dummy-id', name: 'Test', email: 'test@example.com', role: 'PARENT' },
          expires: new Date(Date.now() + 3600000).toISOString(),
        },
      })
    );

    const session = await caller.auth.getSession();
    expect(session?.user?.id).toBe('dummy-id');

    const nullCaller = appRouter.createCaller(createInnerTRPCContext({ session: null }));
    const nullSession = await nullCaller.auth.getSession();
    expect(nullSession).toBeNull();
  });

  it('throws NOT_FOUND when auth.me user is missing in database', async () => {
    const caller = appRouter.createCaller(
      createInnerTRPCContext({
        session: {
          user: { id: 'deleted-user-id', name: 'Ghost', email: 'ghost@example.com', role: 'PARENT' },
          expires: new Date(Date.now() + 3600000).toISOString(),
        },
      })
    );

    await expect(caller.auth.me()).rejects.toThrowError('User profile not found');
  });
});

