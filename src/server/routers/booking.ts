import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { createTRPCRouter, protectedProcedure } from '../trpc';
import { createQueueMiddleware } from '../middleware/queue.middleware';
import {
  paymentQueue,
  paymentQueueEvents,
  PaymentJobData,
  PaymentJobResult,
} from '../queues/paymentQueue';

const paymentAttemptSchema = z
  .object({
    id: z.string(),
    bookingId: z.string(),
    amount: z.number(),
    status: z.string(),
    failureReason: z.string().nullable(),
    createdAt: z.coerce.date(),
  })
  .nullable();

const studentInfoSchema = z.object({
  id: z.string(),
  name: z.string(),
  age: z.number().nullable().optional(),
}).optional();

const trialClassInfoSchema = z.object({
  id: z.string(),
  title: z.string(),
  subject: z.string(),
  startTime: z.coerce.date().optional(),
  endTime: z.coerce.date().optional(),
  maxCapacity: z.number().optional(),
}).optional();

const bookingSchema = z.object({
  id: z.string(),
  studentId: z.string(),
  trialClassId: z.string(),
  userId: z.string(),
  status: z.string(),
  paymentAttempt: paymentAttemptSchema.optional(),
  student: studentInfoSchema,
  trialClass: trialClassInfoSchema,
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

const paymentQueueMiddleware = createQueueMiddleware<{
  bookingId: string;
  simulateFailure?: boolean;
  failureReason?: string;
}, PaymentJobData, PaymentJobResult>({
  queue: paymentQueue,
  queueEvents: paymentQueueEvents,
  jobName: 'PROCESS_PAYMENT',
  timeoutMs: 15000,
  mapInputToJobData: ({ ctx, input }) => ({
    bookingId: input.bookingId,
    userId: ctx.session!.user!.id,
    userRole: ctx.session!.user!.role,
    simulateFailure: input.simulateFailure,
    failureReason: input.failureReason,
  }),
});

export const bookingRouter = createTRPCRouter({
  create: protectedProcedure
    .meta({
      openapi: {
        method: 'POST',
        path: '/trpc/booking.create',
        tags: ['Bookings'],
        summary: 'Create Trial Booking (tRPC)',
        description: 'Initiates a trial booking with PENDING_PAYMENT status. Enforces child uniqueness and capacity limit.',
        protect: true,
      },
    })
    .input(
      z.object({
        studentId: z.string().min(1, 'Student ID is required'),
        trialClassId: z.string().min(1, 'Trial Class ID is required'),
      })
    )
    .output(bookingSchema)
    .mutation(async ({ ctx, input }) => {
      // 1. Verify student ownership
      const student = await ctx.prisma.student.findUnique({
        where: { id: input.studentId },
      });

      if (!student) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Student profile not found',
        });
      }

      if (student.parentId !== ctx.session.user.id && ctx.session.user.role !== 'ADMIN') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'You can only book trials for your own children',
        });
      }

      // 2. Verify trial class existence and capacity
      const trialClass = await ctx.prisma.trialClass.findUnique({
        where: { id: input.trialClassId },
        include: {
          bookings: {
            where: { status: 'CONFIRMED' },
          },
        },
      });

      if (!trialClass) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Trial class not found',
        });
      }

      if (trialClass.bookings.length >= trialClass.maxCapacity) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: `This class is already full (maximum capacity ${trialClass.maxCapacity} reached).`,
        });
      }

      // 3. Prevent duplicate bookings
      const existingBooking = await ctx.prisma.booking.findUnique({
        where: {
          studentId_trialClassId: {
            studentId: input.studentId,
            trialClassId: input.trialClassId,
          },
        },
        include: {
          paymentAttempt: true,
        },
      });

      if (existingBooking) {
        if (existingBooking.status === 'CONFIRMED') {
          throw new TRPCError({
            code: 'CONFLICT',
            message: 'This child is already confirmed for this trial class.',
          });
        }

        if (existingBooking.status === 'PENDING_PAYMENT') {
          return existingBooking;
        }

        // Allow retry if previously failed or cancelled
        if (existingBooking.status === 'PAYMENT_FAILED' || existingBooking.status === 'CANCELLED') {
          return await ctx.prisma.booking.update({
            where: { id: existingBooking.id },
            data: { status: 'PENDING_PAYMENT' },
            include: { paymentAttempt: true },
          });
        }
      }

      // 4. Create new pending booking
      return await ctx.prisma.booking.create({
        data: {
          studentId: input.studentId,
          trialClassId: input.trialClassId,
          userId: ctx.session.user.id,
          status: 'PENDING_PAYMENT',
        },
        include: {
          paymentAttempt: true,
        },
      });
    }),

  confirmPayment: protectedProcedure
    .meta({
      openapi: {
        method: 'POST',
        path: '/trpc/booking.confirmPayment',
        tags: ['Bookings'],
        summary: 'Confirm Payment via Queue Middleware (tRPC)',
        description: 'Executes mock payment and confirms seat reservation sequentially via BullMQ queue middleware.',
        protect: true,
      },
    })
    .input(
      z.object({
        bookingId: z.string().min(1, 'Booking ID is required'),
        simulateFailure: z.boolean().optional().default(false),
        failureReason: z.string().optional(),
      })
    )
    .output(
      z.object({
        success: z.boolean(),
        status: z.string(),
        booking: bookingSchema,
        message: z.string(),
      })
    )
    .use(paymentQueueMiddleware)
    .mutation(async ({ ctx }) => {
      return (ctx as any).jobResult as PaymentJobResult;
    }),

  getStatus: protectedProcedure
    .meta({
      openapi: {
        method: 'GET',
        path: '/trpc/booking.getStatus',
        tags: ['Bookings'],
        summary: 'Get Booking Status (tRPC)',
        description: 'Retrieves current status (PENDING_PAYMENT, CONFIRMED, PAYMENT_FAILED, CANCELLED) and receipt information.',
        protect: true,
      },
    })
    .input(z.object({ bookingId: z.string() }))
    .output(bookingSchema)
    .query(async ({ ctx, input }) => {
      const booking = await ctx.prisma.booking.findUnique({
        where: { id: input.bookingId },
        include: {
          student: true,
          trialClass: true,
          paymentAttempt: true,
        },
      });

      if (!booking) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Booking not found',
        });
      }

      if (booking.userId !== ctx.session.user.id && ctx.session.user.role !== 'ADMIN') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Unauthorized access to this booking',
        });
      }

      return booking;
    }),

  cancel: protectedProcedure
    .meta({
      openapi: {
        method: 'POST',
        path: '/trpc/booking.cancel',
        tags: ['Bookings'],
        summary: 'Cancel Booking (tRPC)',
        description: 'Cancels a pending or failed booking reservation.',
        protect: true,
      },
    })
    .input(z.object({ bookingId: z.string().min(1, 'Booking ID is required') }))
    .output(bookingSchema)
    .mutation(async ({ ctx, input }) => {
      const booking = await ctx.prisma.booking.findUnique({
        where: { id: input.bookingId },
        include: {
          student: true,
          trialClass: true,
          paymentAttempt: true,
        },
      });

      if (!booking) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Booking not found',
        });
      }

      if (booking.userId !== ctx.session.user.id && ctx.session.user.role !== 'ADMIN') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Unauthorized access to this booking',
        });
      }

      if (booking.status === 'CONFIRMED') {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Confirmed bookings cannot be cancelled via this payment page.',
        });
      }

      const cancelledBooking = await ctx.prisma.booking.update({
        where: { id: booking.id },
        data: { status: 'CANCELLED' },
        include: {
          student: true,
          trialClass: true,
          paymentAttempt: true,
        },
      });

      return cancelledBooking;
    }),

  myBookings: protectedProcedure
    .meta({
      openapi: {
        method: 'GET',
        path: '/trpc/booking.myBookings',
        tags: ['Bookings'],
        summary: 'List User Bookings (tRPC)',
        description: 'Returns all trial bookings for the authenticated user.',
        protect: true,
      },
    })
    .input(z.void())
    .output(z.array(bookingSchema))
    .query(async ({ ctx }) => {
      return await ctx.prisma.booking.findMany({
        where: {
          userId: ctx.session.user.id,
        },
        include: {
          student: true,
          trialClass: true,
          paymentAttempt: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
      });
    }),
});
