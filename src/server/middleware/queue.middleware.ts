import { TRPCError } from '@trpc/server';
import { Queue, QueueEvents } from 'bullmq';
import { middleware, Context } from '../trpc';

export interface QueueMiddlewareOptions<TInput, TJobData, TJobResult> {
  queue: Queue<any, any, any>;
  queueEvents: QueueEvents;
  jobName: string;
  timeoutMs?: number;
  mapInputToJobData: (opts: { ctx: Context; input: TInput }) => TJobData | Promise<TJobData>;
}

/**
 * Reusable Queue Middleware for tRPC procedures.
 *
 * Intercepts the procedure call, dispatches a BullMQ job, awaits
 * worker completion via QueueEvents, and attaches `jobResult` to the context.
 * Guarantees strict FIFO execution order for concurrent requests.
 */
export function createQueueMiddleware<TInput = any, TJobData = any, TJobResult = any>(
  options: QueueMiddlewareOptions<TInput, TJobData, TJobResult>
) {
  return middleware(async ({ ctx, input, next }) => {
    const timeoutMs = options.timeoutMs ?? 15000;

    try {
      // 1. Map context & input to job data
      const jobData = await options.mapInputToJobData({
        ctx,
        input: input as TInput,
      });

      // 2. Add job to BullMQ queue
      const job = await (options.queue as any).add(options.jobName, jobData, {
        attempts: 1,
        removeOnComplete: {
          count: 1000,
          age: 3600,
        },
        removeOnFail: {
          count: 1000,
        },
      });

      // 3. Await worker completion via QueueEvents
      const result = await job.waitUntilFinished(options.queueEvents, timeoutMs);

      // 4. Pass result to downstream resolver
      return next({
        ctx: {
          ...ctx,
          jobResult: result,
        },
      });
    } catch (err: any) {
      if (err instanceof TRPCError) {
        throw err;
      }

      if (err.message && err.message.includes('timed out')) {
        throw new TRPCError({
          code: 'TIMEOUT',
          message: `Queue processing timed out after ${timeoutMs}ms`,
          cause: err,
        });
      }

      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: err.message || 'Queue job processing failed',
        cause: err,
      });
    }
  });
}
