import { Queue, Worker, QueueEvents, Job } from 'bullmq';
import { redisOptions } from '../../lib/redis';

import { prisma } from '../../lib/prisma';
import { TRPCError } from '@trpc/server';


export const PAYMENT_QUEUE_NAME =
  process.env.NODE_ENV === 'test' || process.env.VITEST === 'true'
    ? 'payment-processing-test'
    : 'payment-processing';


export interface PaymentJobData {
  bookingId: string;
  userId: string;
  userRole: string;
  simulateFailure?: boolean;
  failureReason?: string;
}

export interface PaymentJobResult {
  success: boolean;
  status: string;
  booking: any;
  message: string;
}

const globalForPaymentQueue = globalThis as unknown as {
  paymentQueue: Queue<any, any, any> | undefined;
  paymentQueueEvents: QueueEvents | undefined;
};

export const paymentQueue: Queue<any, any, any> =
  globalForPaymentQueue.paymentQueue ??
  new Queue(PAYMENT_QUEUE_NAME, {
    connection: redisOptions as any,
    defaultJobOptions: {
      attempts: 1,
      removeOnComplete: {
        count: 1000,
        age: 3600,
      },
      removeOnFail: {
        count: 1000,
      },
    },
  });

export const paymentQueueEvents =
  globalForPaymentQueue.paymentQueueEvents ??
  new QueueEvents(PAYMENT_QUEUE_NAME, {
    connection: redisOptions as any,
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPaymentQueue.paymentQueue = paymentQueue;
  globalForPaymentQueue.paymentQueueEvents = paymentQueueEvents;
}

/**
 * Core business logic for processing payment & atomic seat allocation.
 * Enforces:
 * 1. Sequential processing in FIFO order via BullMQ concurrency: 1 (or per-class serial queue)
 * 2. Strict capacity check within database transaction
 * 3. Race condition prevention (whoever pays first secures the remaining seat)
 */
export async function processPaymentJobLogic(
  data: PaymentJobData
): Promise<PaymentJobResult> {
  const { bookingId, userId, userRole, simulateFailure, failureReason } = data;

  return await prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUnique({
      where: { id: bookingId },
      include: {
        trialClass: true,
        student: true,
        paymentAttempt: true,
      },
    });

    if (!booking) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Booking record not found',
      });
    }



    if (booking.userId !== userId && userRole !== 'ADMIN') {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Unauthorized access to this booking',
      });
    }

    // Idempotency: If already confirmed, return success
    if (booking.status === 'CONFIRMED') {
      return {
        success: true,
        status: 'CONFIRMED',
        booking,
        message: 'Booking is already confirmed.',
      };
    }

    // Handle simulated payment failure
    if (simulateFailure) {
      const reason = failureReason || 'Card declined / simulated payment failure';
      await tx.paymentAttempt.upsert({
        where: { bookingId: booking.id },
        create: {
          bookingId: booking.id,
          amount: 25.0,
          status: 'FAILED',
          failureReason: reason,
        },
        update: {
          status: 'FAILED',
          failureReason: reason,
        },
      });

      const updatedBooking = await tx.booking.update({
        where: { id: booking.id },
        data: { status: 'PAYMENT_FAILED' },
        include: {
          paymentAttempt: true,
          student: true,
          trialClass: true,
        },
      });

      return {
        success: false,
        status: 'PAYMENT_FAILED',
        booking: updatedBooking,
        message: `Payment failed: ${reason}`,
      };
    }

    // Concurrency Guard: Recount confirmed seats inside transaction
    const confirmedCount = await tx.booking.count({
      where: {
        trialClassId: booking.trialClassId,
        status: 'CONFIRMED',
      },
    });

    if (confirmedCount >= booking.trialClass.maxCapacity) {
      // Class filled up before this payment reached the front of the queue
      const reason = `Class reached maximum capacity (${booking.trialClass.maxCapacity}) before payment completion`;
      await tx.paymentAttempt.upsert({
        where: { bookingId: booking.id },
        create: {
          bookingId: booking.id,
          amount: 25.0,
          status: 'FAILED',
          failureReason: reason,
        },
        update: {
          status: 'FAILED',
          failureReason: reason,
        },
      });

      const updatedBooking = await tx.booking.update({
        where: { id: booking.id },
        data: { status: 'PAYMENT_FAILED' },
        include: {
          paymentAttempt: true,
          student: true,
          trialClass: true,
        },
      });

      return {
        success: false,
        status: 'PAYMENT_FAILED',
        booking: updatedBooking,
        message: `Class reached maximum capacity (${booking.trialClass.maxCapacity} students) before payment completion. Payment failed.`,
      };
    }

    // Success flow: Record payment and confirm seat
    await tx.paymentAttempt.upsert({
      where: { bookingId: booking.id },
      create: {
        bookingId: booking.id,
        amount: 25.0,
        status: 'SUCCESS',
        failureReason: null,
      },
      update: {
        status: 'SUCCESS',
        failureReason: null,
      },
    });

    const confirmedBooking = await tx.booking.update({
      where: { id: booking.id },
      data: { status: 'CONFIRMED' },
      include: {
        paymentAttempt: true,
        student: true,
        trialClass: true,
      },
    });

    return {
      success: true,
      status: 'CONFIRMED',
      booking: confirmedBooking,
      message: 'Payment successful! Seat confirmed.',
    };
  });
}

export function createPaymentWorker() {
  return new Worker<PaymentJobData, PaymentJobResult>(
    PAYMENT_QUEUE_NAME,
    async (job: Job<PaymentJobData, PaymentJobResult>) => {
      return await processPaymentJobLogic(job.data);
    },
    {
      connection: redisOptions as any,
      concurrency: 1, // Concurrency 1 ensures strict FIFO serial execution for queue race handling
    }
  );
}
