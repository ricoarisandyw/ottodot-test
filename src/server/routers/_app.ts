import { createTRPCRouter } from '../trpc';
import { authRouter } from './auth';
import { classRouter } from './class';
import { studentRouter } from './student';
import { bookingRouter } from './booking';

export const appRouter = createTRPCRouter({
  auth: authRouter,
  class: classRouter,
  student: studentRouter,
  booking: bookingRouter,
});

export type AppRouter = typeof appRouter;
