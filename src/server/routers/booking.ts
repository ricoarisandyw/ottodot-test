import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { createTRPCRouter, protectedProcedure } from '../trpc';

const paymentAttemptSchema = z
  .object({
    id: z.string(),
    bookingId: z.string(),
    amount: z.number(),
    status: z.string(),
    failureReason: z.string().nullable(),
    createdAt: z.date(),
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
  startTime: z.date().optional(),
  endTime: z.date().optional(),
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
  createdAt: z.date(),
  updatedAt: z.date(),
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
        summary: 'Confirm Payment with Atomic Concurrency Check (tRPC)',
        description: 'Executes mock payment and atomically confirms the seat reservation within a Prisma transaction.',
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
    .mutation(async ({ ctx, input }) => {
      // Execute atomically within a Prisma transaction to eliminate race conditions
      return await ctx.prisma.$transaction(async (tx) => {
        const booking = await tx.booking.findUnique({
          where: { id: input.bookingId },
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

        if (booking.userId !== ctx.session.user.id && ctx.session.user.role !== 'ADMIN') {
          throw new TRPCError({
            code: 'FORBIDDEN',
            message: 'Unauthorized access to this booking',
          });
        }

        // If already confirmed, return idempotently
        if (booking.status === 'CONFIRMED') {
          return {
            success: true,
            status: 'CONFIRMED',
            booking,
            message: 'Booking is already confirmed.',
          };
        }

        // Handle simulated payment failure
        if (input.simulateFailure) {
          const reason = input.failureReason || 'Card declined / simulated payment failure';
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
            include: { paymentAttempt: true },
          });

          return {
            success: false,
            status: 'PAYMENT_FAILED',
            booking: updatedBooking,
            message: reason ? `Payment failed: ${reason}` : 'Payment simulation failed. Student was not added to the class roster.',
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
          // Class filled up before payment confirmation
          await tx.paymentAttempt.upsert({
            where: { bookingId: booking.id },
            create: {
              bookingId: booking.id,
              amount: 25.0,
              status: 'FAILED',
              failureReason: 'Class reached maximum capacity (4) before payment completion',
            },
            update: {
              status: 'FAILED',
              failureReason: 'Class reached maximum capacity (4) before payment completion',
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
            message: 'Class reached maximum capacity (4 students) before payment completion. Payment failed.',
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
          include: { paymentAttempt: true },
        });

        return {
          success: true,
          status: 'CONFIRMED',
          booking: confirmedBooking,
          message: 'Payment successful! Seat confirmed on class roster.',
        };
      });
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
