import { initTRPC } from '@trpc/server';
import { type Session } from 'next-auth';
import superjson from 'superjson';
import { type OpenApiMeta } from 'trpc-openapi';
import { auth } from './auth';
import { prisma } from '../lib/prisma';
import { logger } from '../lib/logger';


export interface CreateContextOptions {
  session: Session | null;
}

export const createInnerTRPCContext = (opts: CreateContextOptions) => {
  return {
    session: opts.session,
    prisma,
    logger,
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

export const t = initTRPC
  .context<Context>()
  .meta<OpenApiMeta>()
  .create({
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
export const middleware = t.middleware;
