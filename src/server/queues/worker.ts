import { Job } from 'bullmq';
import { createBookingWorker, BookingJobData } from './bookingQueue';
import { createPaymentWorker } from './paymentQueue';
import { prisma } from '../../lib/prisma';

console.log('🚀 Starting BullMQ Workers (Payment & Booking)...');

// 1. Payment Worker (concurrency: 1 for strict FIFO race handling)
const paymentWorker = createPaymentWorker();

paymentWorker.on('completed', (job) => {
  console.log(`✅ [Payment Job ${job.id}] Processed successfully.`);
});

paymentWorker.on('failed', (job, err) => {
  console.error(`❌ [Payment Job ${job?.id}] Failed with error:`, err.message);
});

// 2. Booking Background Worker (timeouts, notifications)
const bookingWorker = createBookingWorker(async (job: Job<BookingJobData>) => {
  console.log(`[Booking Job ${job.id}] Processing job type: ${job.data.type}`);

  switch (job.data.type) {
    case 'PAYMENT_TIMEOUT': {
      const { bookingId } = job.data;
      const booking = await prisma.booking.findUnique({
        where: { id: bookingId },
      });

      if (booking && booking.status === 'PENDING_PAYMENT') {
        console.log(`[Booking Job ${job.id}] Booking ${bookingId} timed out. Marking as CANCELLED.`);
        await prisma.booking.update({
          where: { id: bookingId },
          data: { status: 'CANCELLED' },
        });
      }
      break;
    }

    case 'BOOKING_CONFIRMED_NOTIFICATION': {
      const { bookingId, parentId } = job.data;
      console.log(`[Booking Job ${job.id}] Sending confirmation notification for booking ${bookingId} to parent ${parentId}`);
      break;
    }

    default: {
      console.warn(`[Booking Job ${job.id}] Unknown job type:`, (job.data as any)?.type);
    }
  }
});

bookingWorker.on('completed', (job) => {
  console.log(`✅ [Booking Job ${job.id}] Completed successfully.`);
});

bookingWorker.on('failed', (job, err) => {
  console.error(`❌ [Booking Job ${job?.id}] Failed with error:`, err.message);
});

async function shutdown() {
  console.log('Shutting down BullMQ workers...');
  await Promise.all([paymentWorker.close(), bookingWorker.close()]);
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
