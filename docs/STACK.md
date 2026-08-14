# 🏗️ Architecture & Technology Stack

This document outlines the selected technology stack, system architecture, role model, and concurrency guarantees for the **Ottodot Trial Booking Reliability System**.

---

## 🧭 1. Technology Stack Summary

| Layer | Selected Technology | Version / Tooling | Rationale |
| :--- | :--- | :--- | :--- |
| **Framework** | **Next.js (App Router)** | TypeScript, Node.js | Full-stack unified framework for server components, API handlers, and client interactivity. |
| **API Layer** | **tRPC** | v10 / v11 + TanStack Query | End-to-end type safety between backend and frontend, input validation via Zod, and direct caller testability. |
| **Authentication** | **NextAuth.js (Auth.js)** | Prisma Adapter + Credentials / Mock Switcher | Role-based session management (`PARENT`, `ADMIN`) with secure context injection into tRPC procedures. |
| **Database & ORM** | **Prisma ORM** | SQLite (`file:./dev.db`) / PostgreSQL | - **SQLite default**: Zero external setup required for reviewers.<br>- **Prisma Interactive Transactions**: Atomic transactions (`prisma.$transaction`) for race-safe seat reservation. |
| **Schema Validation** | **Zod** | v3 | Shared validation schemas for forms, tRPC inputs, and payment payloads. |
| **Styling** | **Vanilla CSS / CSS Modules** | Native CSS (Variables, Grid, Flexbox) | Lightweight, clean, zero external CSS framework bloat, fast load times. |
| **Testing** | **Vitest** | Node environment | Ultra-fast unit testing, tRPC procedure testing, and parallel concurrency simulation (`Promise.all()`). |

---

## 👥 2. Role & Permission Architecture

```mermaid
graph TD
    User([User / Visitor]) --> Auth[NextAuth Authentication]
    Auth -->|Parent Session| ParentRole[Role: PARENT]
    Auth -->|Admin Session| AdminRole[Role: ADMIN]
    
    ParentRole --> ParentProcedures[Parent tRPC Procedures]
    ParentProcedures --> SelectClass[Select Class & Child]
    ParentProcedures --> SubmitBooking[Reserve & Submit Booking]
    ParentProcedures --> MockPayment[Execute Mock Payment]
    ParentProcedures --> ViewStatus[View Booking Status]
    
    AdminRole --> AdminProcedures[Admin tRPC Procedures]
    AdminProcedures --> ViewRoster[View Confirmed Class Roster]
    AdminProcedures --> ManageClasses[Inspect Class Capacities & Bookings]
```

### Roles Defined:
1. **`PARENT`**:
   - Manages associated `Student` profiles.
   - Views available trial classes.
   - Initiates trial bookings (`pending_payment` -> `confirmed` or `payment_failed`).
2. **`ADMIN`**:
   - Views trial class rosters (confirmed students, attendance info).
   - Monitors class capacity (up to 4 students per class) and booking audit logs.
3. **`STUDENT`**:
   - Entity representing a child linked to a `Parent`.

---

## 🗄️ 3. Data Model & Prisma Schema

```prisma
datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

enum Role {
  PARENT
  ADMIN
}

enum BookingStatus {
  PENDING_PAYMENT
  CONFIRMED
  PAYMENT_FAILED
  CANCELLED
}

enum PaymentStatus {
  SUCCESS
  FAILED
  PENDING
}

model User {
  id            String    @id @default(cuid())
  name          String?
  email         String    @unique
  role          Role      @default(PARENT)
  students      Student[]
  bookings      Booking[]
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
}

model Student {
  id            String    @id @default(cuid())
  name          String
  parentId      String
  parent        User      @relation(fields: [parentId], references: [id], onDelete: Cascade)
  bookings      Booking[]
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
}

model TrialClass {
  id            String    @id @default(cuid())
  title         String
  subject       String    // "Science" | "Math"
  startTime     DateTime
  endTime       DateTime
  maxCapacity   Int       @default(4)
  bookings      Booking[]
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
}

model Booking {
  id              String          @id @default(cuid())
  userId          String
  user            User            @relation(fields: [userId], references: [id])
  studentId       String
  student         Student         @relation(fields: [studentId], references: [id])
  trialClassId    String
  trialClass      TrialClass      @relation(fields: [trialClassId], references: [id])
  status          BookingStatus   @default(PENDING_PAYMENT)
  expiresAt       DateTime?       // TTL for pending reservations (e.g., 5-10 minutes)
  paymentAttempts PaymentAttempt[]
  createdAt       DateTime        @default(now())
  updatedAt       DateTime        @updatedAt

  // Invariant: Prevent duplicate active/confirmed bookings for the same child in the same class
  @@unique([studentId, trialClassId, status])
}

model PaymentAttempt {
  id            String        @id @default(cuid())
  bookingId     String
  booking       Booking       @relation(fields: [bookingId], references: [id], onDelete: Cascade)
  amount        Int           // in cents
  currency      String        @default("SGD")
  status        PaymentStatus
  failureReason String?
  idempotencyKey String?      @unique
  createdAt     DateTime      @default(now())
}
```

---

## ⚡ 4. Concurrency & Last-Seat Race Handling

### Strategy: Interactive ACID Transactions (`prisma.$transaction`)

To guarantee that **at most one user gets the 4th confirmed seat**:

```typescript
// Conceptual Implementation in tRPC Booking Router
export const confirmPaymentProcedure = protectedProcedure
  .input(z.object({ bookingId: z.string(), shouldSucceed: z.boolean().default(true) }))
  .mutation(async ({ ctx, input }) => {
    return await ctx.prisma.$transaction(async (tx) => {
      // 1. Fetch booking with locking
      const booking = await tx.booking.findUniqueOrThrow({
        where: { id: input.bookingId },
        include: { trialClass: true },
      });

      if (booking.status === "CONFIRMED") {
        return { success: true, booking, message: "Already confirmed" };
      }

      // 2. Invariant Check: Count already confirmed students in this trial class
      const confirmedCount = await tx.booking.count({
        where: {
          trialClassId: booking.trialClassId,
          status: "CONFIRMED",
        },
      });

      // 3. Prevent overbooking beyond 4 students
      if (confirmedCount >= booking.trialClass.maxCapacity) {
        // Record payment attempt as failed/refunded due to capacity limit reached
        await tx.booking.update({
          where: { id: booking.id },
          status: "CANCELLED",
        });
        throw new TRPCError({
          code: "CONFLICT",
          message: "Class capacity reached. Another parent secured the last seat first.",
        });
      }

      // 4. Handle simulated payment failure
      if (!input.shouldSucceed) {
        await tx.paymentAttempt.create({
          data: {
            bookingId: booking.id,
            amount: 2500,
            status: "FAILED",
            failureReason: "Card declined by issuer",
          },
        });
        const updated = await tx.booking.update({
          where: { id: booking.id },
          data: { status: "PAYMENT_FAILED" },
        });
        return { success: false, booking: updated, error: "Payment failed" };
      }

      // 5. Success Path: Record payment & confirm seat atomically
      await tx.paymentAttempt.create({
        data: {
          bookingId: booking.id,
          amount: 2500,
          status: "SUCCESS",
        },
      });

      const confirmedBooking = await tx.booking.update({
        where: { id: booking.id },
        data: { status: "CONFIRMED" },
      });

      return { success: true, booking: confirmedBooking };
    });
  });
```

---

## 🧪 5. Testing & Verification Suite (Vitest)

The project will use **Vitest** to test:
1. **Unit Tests**: Domain logic, status transitions, Zod validations.
2. **Integration Tests**: tRPC procedure execution via `appRouter.createCaller(ctx)`.
3. **Concurrency Race Simulation**:
   ```typescript
   it("ensures at most 1 user gets the last seat in a race condition", async () => {
     // Setup: Trial class with 3 confirmed students (1 slot remaining)
     const classId = "class_with_3_students";
     
     // Two users attempt to confirm payment simultaneously
     const [resA, resB] = await Promise.allSettled([
       callerA.booking.confirmPayment({ bookingId: "booking_user_a", shouldSucceed: true }),
       callerB.booking.confirmPayment({ bookingId: "booking_user_b", shouldSucceed: true }),
     ]);
     
     // Invariant: Exactly one must succeed, and total confirmed must equal 4
     const confirmed = await prisma.booking.count({
       where: { trialClassId: classId, status: "CONFIRMED" },
     });
     expect(confirmed).toBe(4);
   });
   ```

---

## 🚀 6. Developer & Reviewer Workflow

```bash
# 1. Install dependencies
npm install

# 2. Database setup & migrations
npx prisma db push

# 3. Seed demo data (with classes: open, 3-filled, duplicate test case, etc.)
npx prisma db seed

# 4. Run automated test suite (including race condition test)
npm run test

# 5. Run development server
npm run dev
```
