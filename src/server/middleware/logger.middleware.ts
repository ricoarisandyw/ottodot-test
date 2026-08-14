import { middleware } from '../trpc-base';
import { logger } from '../../lib/logger';


/**
 * Timing & Structured Logging Middleware for tRPC procedures.
 * Logs start, duration, user context, and completion/error status.
 */
export const loggingMiddleware = middleware(async ({ path, type, next, ctx }) => {
  const start = performance.now();
  const userId = ctx.session?.user?.id ?? 'anonymous';
  const role = ctx.session?.user?.role ?? 'anonymous';

  logger.info(`tRPC request started`, {
    event: 'trpc:start',
    path,
    type,
    userId,
    role,
  });

  const result = await next();
  const durationMs = Math.round(performance.now() - start);

  if (!result.ok) {
    logger.error(`tRPC request error`, {
      event: 'trpc:error',
      path,
      type,
      userId,
      role,
      durationMs,
      error: result.error.message,
      code: result.error.code,
    });
  } else {
    logger.info(`tRPC request completed`, {
      event: 'trpc:complete',
      path,
      type,
      userId,
      role,
      durationMs,
    });
  }

  return result;
});
