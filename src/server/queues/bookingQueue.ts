import { Queue, Worker, Job, QueueEvents } from 'bullmq';
import { redisOptions } from '../../lib/redis';

export const BOOKING_QUEUE_NAME =
  process.env.NODE_ENV === 'test' || process.env.VITEST === 'true'
    ? 'booking-events-test'
    : 'booking-events';


export type BookingJobData =
  | {
      type: 'PAYMENT_TIMEOUT';
      bookingId: string;
      classId: string;
      studentId: string;
    }
  | {
      type: 'BOOKING_CONFIRMED_NOTIFICATION';
      bookingId: string;
      parentId: string;
    };

// Global queue singleton pattern for Next.js hot-reloading
const globalForQueue = globalThis as unknown as {
  bookingQueue: Queue<any> | undefined;
};

export const bookingQueue: Queue<any> =
  globalForQueue.bookingQueue ??
  new Queue(BOOKING_QUEUE_NAME, {
    connection: redisOptions as any,
    defaultJobOptions: {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 1000,
      },
      removeOnComplete: {
        count: 1000,
      },
      removeOnFail: {
        count: 1000,
      },
    },
  });

if (process.env.NODE_ENV !== 'production') {
  globalForQueue.bookingQueue = bookingQueue;
}

export function createBookingWorker(
  processor: (job: Job<BookingJobData>) => Promise<void>
) {
  return new Worker<BookingJobData>(BOOKING_QUEUE_NAME, processor, {
    connection: redisOptions as any,
    concurrency: 5,
  });
}
