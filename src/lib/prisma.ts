import path from 'path';
import { PrismaClient } from '../generated/prisma/client';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient() {
  const isTest = process.env.NODE_ENV === 'test' || process.env.VITEST === 'true';
  const dbUrl = isTest
    ? (process.env.DATABASE_URL_TEST || 'file:./test.db')
    : (process.env.DATABASE_URL || 'file:./dev.db');
  const resolvedUrl = dbUrl.startsWith('file:./')
    ? `file:${path.resolve(process.cwd(), dbUrl.slice(7))}`
    : dbUrl;
  const adapter = new PrismaBetterSqlite3({ url: resolvedUrl });
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
