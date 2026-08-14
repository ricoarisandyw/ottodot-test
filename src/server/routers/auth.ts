import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import bcrypt from 'bcryptjs';
import { createTRPCRouter, publicProcedure, protectedProcedure } from '../trpc';

export const authRouter = createTRPCRouter({
  signup: publicProcedure
    .meta({
      openapi: {
        method: 'POST',
        path: '/trpc/auth.signup',
        tags: ['Auth'],
        summary: 'Register New Account (tRPC)',
        description: 'Registers a new user account with role PARENT or ADMIN.',
      },
    })
    .input(
      z.object({
        name: z.string().min(2, 'Name must be at least 2 characters'),
        email: z.string().email('Please enter a valid email address'),
        password: z.string().min(6, 'Password must be at least 6 characters long'),
        role: z.enum(['PARENT', 'ADMIN']).default('PARENT'),
      })
    )
    .output(
      z.object({
        success: z.boolean(),
        message: z.string(),
        user: z.object({
          id: z.string(),
          name: z.string(),
          email: z.string(),
          role: z.string(),
          createdAt: z.date(),
        }),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const email = input.email.toLowerCase().trim();

      const existingUser = await ctx.prisma.user.findUnique({
        where: { email },
      });

      if (existingUser) {
        throw new TRPCError({
          code: 'CONFLICT',
          message: 'An account with this email already exists.',
        });
      }

      const hashedPassword = await bcrypt.hash(input.password, 10);

      const user = await ctx.prisma.user.create({
        data: {
          name: input.name.trim(),
          email,
          password: hashedPassword,
          role: input.role,
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          createdAt: true,
        },
      });

      return {
        success: true,
        message: 'Account created successfully.',
        user,
      };
    }),

  getSession: publicProcedure
    .meta({
      openapi: {
        method: 'GET',
        path: '/trpc/auth.getSession',
        tags: ['Auth'],
        summary: 'Get Current Session (tRPC)',
        description: 'Returns the current active user session.',
      },
    })
    .input(z.void())
    .output(z.any())
    .query(({ ctx }) => {
      return ctx.session;
    }),

  me: protectedProcedure
    .meta({
      openapi: {
        method: 'GET',
        path: '/trpc/auth.me',
        tags: ['Auth'],
        summary: 'Get Current User Profile & Children (tRPC)',
        description: 'Returns authenticated user profile details along with children list.',
        protect: true,
      },
    })
    .input(z.void())
    .output(
      z.object({
        id: z.string(),
        name: z.string(),
        email: z.string(),
        role: z.string(),
        students: z.array(
          z.object({
            id: z.string(),
            name: z.string(),
            age: z.number().nullable(),
          })
        ),
        createdAt: z.date(),
      })
    )
    .query(async ({ ctx }) => {
      const user = await ctx.prisma.user.findUnique({
        where: { id: ctx.session.user.id },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          students: {
            select: {
              id: true,
              name: true,
              age: true,
            },
          },
          createdAt: true,
        },
      });

      if (!user) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'User profile not found',
        });
      }

      return user;
    }),
});
