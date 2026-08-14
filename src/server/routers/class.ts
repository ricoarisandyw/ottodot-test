import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { createTRPCRouter, publicProcedure, adminProcedure } from '../trpc';

const trialClassSchema = z.object({
  id: z.string(),
  title: z.string(),
  subject: z.string(),
  startTime: z.string(),
  endTime: z.string(),
  maxCapacity: z.number(),
  confirmedCount: z.number(),
  remainingSeats: z.number(),
  isFull: z.boolean(),
});

export const classRouter = createTRPCRouter({
  list: publicProcedure
    .meta({
      openapi: {
        method: 'GET',
        path: '/trpc/class.list',
        tags: ['Classes'],
        summary: 'List Available Trial Classes (tRPC)',
        description: 'Returns all upcoming trial classes with real-time confirmed count and max capacity (4).',
      },
    })
    .input(z.void())
    .output(z.array(trialClassSchema))
    .query(async ({ ctx }) => {
      const classes = await ctx.prisma.trialClass.findMany({
        include: {
          bookings: {
            where: {
              status: 'CONFIRMED',
            },
          },
        },
        orderBy: {
          startTime: 'asc',
        },
      });

      return classes.map((c) => {
        const confirmedCount = c.bookings.length;
        const remainingSeats = Math.max(0, c.maxCapacity - confirmedCount);
        const isFull = confirmedCount >= c.maxCapacity;

        return {
          id: c.id,
          title: c.title,
          subject: c.subject,
          startTime: c.startTime.toISOString(),
          endTime: c.endTime.toISOString(),
          maxCapacity: c.maxCapacity,
          confirmedCount,
          remainingSeats,
          isFull,
        };
      });
    }),

  getById: publicProcedure
    .meta({
      openapi: {
        method: 'GET',
        path: '/trpc/class.getById',
        tags: ['Classes'],
        summary: 'Get Trial Class Details (tRPC)',
        description: 'Returns detailed information for a single trial class by ID.',
      },
    })
    .input(z.object({ classId: z.string() }))
    .output(trialClassSchema)
    .query(async ({ ctx, input }) => {
      const trialClass = await ctx.prisma.trialClass.findUnique({
        where: { id: input.classId },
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

      const confirmedCount = trialClass.bookings.length;
      const remainingSeats = Math.max(0, trialClass.maxCapacity - confirmedCount);
      const isFull = confirmedCount >= trialClass.maxCapacity;

      return {
        id: trialClass.id,
        title: trialClass.title,
        subject: trialClass.subject,
        startTime: trialClass.startTime.toISOString(),
        endTime: trialClass.endTime.toISOString(),
        maxCapacity: trialClass.maxCapacity,
        confirmedCount,
        remainingSeats,
        isFull,
      };
    }),

  roster: adminProcedure
    .meta({
      openapi: {
        method: 'GET',
        path: '/trpc/class.roster',
        tags: ['Classes'],
        summary: 'Admin: Get Class Roster (tRPC)',
        description: 'Returns confirmed students and parent contact information for a trial class. Requires ADMIN role.',
        protect: true,
      },
    })
    .input(z.object({ classId: z.string() }))
    .output(
      z.object({
        class: trialClassSchema,
        roster: z.array(
          z.object({
            bookingId: z.string(),
            studentName: z.string(),
            studentAge: z.number().nullable(),
            parentName: z.string(),
            parentEmail: z.string(),
            confirmedAt: z.string(),
          })
        ),
      })
    )
    .query(async ({ ctx, input }) => {
      const trialClass = await ctx.prisma.trialClass.findUnique({
        where: { id: input.classId },
        include: {
          bookings: {
            where: { status: 'CONFIRMED' },
            include: {
              student: true,
              user: true,
            },
            orderBy: { createdAt: 'asc' },
          },
        },
      });

      if (!trialClass) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Trial class not found',
        });
      }

      const confirmedCount = trialClass.bookings.length;
      const remainingSeats = Math.max(0, trialClass.maxCapacity - confirmedCount);
      const isFull = confirmedCount >= trialClass.maxCapacity;

      return {
        class: {
          id: trialClass.id,
          title: trialClass.title,
          subject: trialClass.subject,
          startTime: trialClass.startTime.toISOString(),
          endTime: trialClass.endTime.toISOString(),
          maxCapacity: trialClass.maxCapacity,
          confirmedCount,
          remainingSeats,
          isFull,
        },
        roster: trialClass.bookings.map((b) => ({
          bookingId: b.id,
          studentName: b.student.name,
          studentAge: b.student.age,
          parentName: b.user.name,
          parentEmail: b.user.email,
          confirmedAt: b.updatedAt.toISOString(),
        })),
      };
    }),
});
