import {
  t,
  createTRPCRouter,
  middleware,
  createInnerTRPCContext,
  createTRPCContext,
  type Context,
  type CreateContextOptions,
} from './trpc-base';
import {
  loggingMiddleware,
  enforceUserIsAuthed,
  enforceUserIsAdmin,
} from './middleware';

export {
  t,
  createTRPCRouter,
  middleware,
  createInnerTRPCContext,
  createTRPCContext,
  type Context,
  type CreateContextOptions,
};

export const publicProcedure = t.procedure.use(loggingMiddleware);
export const protectedProcedure = publicProcedure.use(enforceUserIsAuthed);
export const adminProcedure = publicProcedure.use(enforceUserIsAdmin);

// Re-export middlewares
export {
  loggingMiddleware,
  enforceUserIsAuthed,
  enforceUserIsAdmin,
};
