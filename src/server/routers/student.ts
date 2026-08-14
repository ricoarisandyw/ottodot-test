import { z } from 'zod';
import { createTRPCRouter, protectedProcedure } from '../trpc';

const studentSchema = z.object({
  id: z.string(),
  name: z.string(),
  age: z.number().nullable(),
  parentId: z.string(),
  createdAt: z.date(),
});

export const studentRouter = createTRPCRouter({
  list: protectedProcedure
    .meta({
      openapi: {
        method: 'GET',
        path: '/trpc/student.list',
        tags: ['Students'],
        summary: 'List Associated Children / Students (tRPC)',
        description: 'Returns all student profiles associated with the authenticated parent account.',
        protect: true,
      },
    })
    .input(z.void())
    .output(z.array(studentSchema))
    .query(async ({ ctx }) => {
      return await ctx.prisma.student.findMany({
        where: {
          parentId: ctx.session.user.id,
        },
        orderBy: {
          createdAt: 'desc',
        },
      });
    }),

  create: protectedProcedure
    .meta({
      openapi: {
        method: 'POST',
        path: '/trpc/student.create',
        tags: ['Students'],
        summary: 'Create Student Profile (tRPC)',
        description: 'Creates a new student profile linked to the authenticated parent account.',
        protect: true,
      },
    })
    .input(
      z.object({
        name: z.string().min(1, 'Child name is required').trim(),
        age: z.number().int().min(3, 'Age must be at least 3').max(18, 'Age must be at most 18').optional(),
      })
    )
    .output(studentSchema)
    .mutation(async ({ ctx, input }) => {
      const student = await ctx.prisma.student.create({
        data: {
          name: input.name,
          age: input.age ?? null,
          parentId: ctx.session.user.id,
        },
      });

      return student;
    }),
});
