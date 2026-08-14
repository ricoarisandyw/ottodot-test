import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import path from 'path';

export default async function globalSetup() {
  const dbPath = path.resolve(process.cwd(), 'test.db');
  console.log(`\n🗄️  [Playwright Global Setup] Initializing test database at: ${dbPath}`);

  const db = new Database(dbPath);

  // Enable foreign keys and WAL mode for better concurrency
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  // Ensure tables exist
  db.exec(`
    CREATE TABLE IF NOT EXISTS "User" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "email" TEXT NOT NULL,
      "name" TEXT NOT NULL,
      "password" TEXT NOT NULL,
      "role" TEXT NOT NULL DEFAULT 'PARENT',
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE UNIQUE INDEX IF NOT EXISTS "User_email_key" ON "User"("email");

    CREATE TABLE IF NOT EXISTS "Student" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "name" TEXT NOT NULL,
      "age" INTEGER,
      "parentId" TEXT NOT NULL,
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "Student_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
    );

    CREATE TABLE IF NOT EXISTS "TrialClass" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "title" TEXT NOT NULL,
      "subject" TEXT NOT NULL,
      "startTime" DATETIME NOT NULL,
      "endTime" DATETIME NOT NULL,
      "maxCapacity" INTEGER NOT NULL DEFAULT 4,
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS "Booking" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "studentId" TEXT NOT NULL,
      "trialClassId" TEXT NOT NULL,
      "userId" TEXT NOT NULL,
      "status" TEXT NOT NULL DEFAULT 'PENDING_PAYMENT',
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "Booking_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
      CONSTRAINT "Booking_trialClassId_fkey" FOREIGN KEY ("trialClassId") REFERENCES "TrialClass" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
      CONSTRAINT "Booking_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
    );
    CREATE UNIQUE INDEX IF NOT EXISTS "Booking_studentId_trialClassId_key" ON "Booking"("studentId", "trialClassId");

    CREATE TABLE IF NOT EXISTS "PaymentAttempt" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "bookingId" TEXT NOT NULL,
      "amount" REAL NOT NULL DEFAULT 25.0,
      "status" TEXT NOT NULL,
      "failureReason" TEXT,
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "PaymentAttempt_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking" ("id") ON DELETE CASCADE ON UPDATE CASCADE
    );
    CREATE UNIQUE INDEX IF NOT EXISTS "PaymentAttempt_bookingId_key" ON "PaymentAttempt"("bookingId");
  `);

  // Clean and reseed base auth accounts
  db.exec(`
    DELETE FROM "PaymentAttempt";
    DELETE FROM "Booking";
    DELETE FROM "Student";
    DELETE FROM "User";
  `);

  const passwordHash = await bcrypt.hash('password123', 10);

  const insertUser = db.prepare(`
    INSERT INTO "User" (id, email, name, password, role, createdAt, updatedAt)
    VALUES (?, ?, ?, ?, ?, datetime('now'), datetime('now'))
  `);

  const insertStudent = db.prepare(`
    INSERT INTO "Student" (id, name, age, parentId, createdAt)
    VALUES (?, ?, ?, ?, datetime('now'))
  `);

  // Admin
  insertUser.run('admin-test-id', 'admin@ottodot.com', 'Admin Ottodot', passwordHash, 'ADMIN');

  // Parent 1
  insertUser.run('parent1-test-id', 'parent1@ottodot.com', 'Sarah Tan (Parent 1)', passwordHash, 'PARENT');
  insertStudent.run('student-leo-id', 'Leo Tan', 8, 'parent1-test-id');
  insertStudent.run('student-lucas-id', 'Lucas Wong', 8, 'parent1-test-id');

  // Parent 2
  insertUser.run('parent2-test-id', 'parent2@ottodot.com', 'David Lim (Parent 2)', passwordHash, 'PARENT');
  insertStudent.run('student-maya-id', 'Maya Lim', 7, 'parent2-test-id');

  db.close();
  console.log(`✅ [Playwright Global Setup] test.db initialized & seeded successfully with test users.\n`);
}
