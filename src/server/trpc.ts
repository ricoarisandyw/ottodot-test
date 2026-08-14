import { initTRPC } from '@trpc/server';
import { type Session } from 'next-auth';
import superjson from 'superjson';
import { auth } from './auth';
import { prisma } from './db';
import {
  enforceUserIsAuthed,
  enforceUserIsAdmin,
} from './middleware/auth.middleware';

export interface CreateContextOptions {
  session: Session | null;
}

export const createInnerTRPCContext = (opts: CreateContextOptions) => {
  return {
    session: opts.session,
    prisma,
  };
};

export const createTRPCContext = async () => {
  let session: Session | null = null;
  try {
    session = await auth();
  } catch (err) {
    session = null;
  }
  return createInnerTRPCContext({
    session,
  });
};

export type Context = Awaited<ReturnType<typeof createTRPCContext>>;

const t = initTRPC.context<Context>().create({
  transformer: superjson,
  errorFormatter({ shape, error }) {
    return {
      ...shape,
      data: {
        ...shape.data,
        zodError:
          error.cause instanceof Error ? error.cause.message : null,
      },
    };
  },
});

export const createTRPCRouter = t.router;
export const publicProcedure = t.procedure;
export const middleware = t.middleware;

export const protectedProcedure = t.procedure.use(enforceUserIsAuthed);
export const adminProcedure = t.procedure.use(enforceUserIsAdmin);

