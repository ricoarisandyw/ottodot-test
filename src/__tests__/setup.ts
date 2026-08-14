import { beforeAll, afterAll, beforeEach } from 'vitest';
import { prisma } from '../server/db';

beforeAll(async () => {
  // Ensure DB connected
  await prisma.$connect();
});

afterAll(async () => {
  await prisma.$disconnect();
});
