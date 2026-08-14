# 🧪 End-to-End (E2E) & Integration Testing Plan

This document outlines the complete test suite for the **Ottodot Trial Booking Reliability System**, detailing test scenarios, pre-conditions, step-by-step executions, expected invariants, and direct Obsidian wikilinks to the specific requirements being solved in [[TASK]].

---

## 📊 1. Test Suite Matrix Overview

| Test ID | Category | Scenario Description | Primary Invariant Verified | Solved Requirement & Section |
| :--- | :--- | :--- | :--- | :--- |
| **`E2E-01`** | **Happy Path** | Complete Parent Trial Booking & Mock Payment Flow | Booking transitions `PENDING_PAYMENT` ➔ `CONFIRMED`. | - [[TASK#^flow-select]]<br>- [[TASK#^flow-submit]]<br>- [[TASK#^flow-payment]]<br>- [[TASK#^flow-status]]<br>- [[TASK#^seed-available]] |
| **`E2E-02`** | **Admin Flow** | Admin Roster Inspection & Student Attendance View | Confirmed student appears in roster; class count increments. | - [[TASK#^flow-roster]]<br>- [[TASK#^class-capacity]] |
| **`E2E-03`** | **Edge Case** | Payment Failure & Safe Rollback | Child is **NOT** added to roster; seat remains available. | - [[TASK#^invariant-payment-failure]]<br>- [[TASK#^seed-payment-failure]]<br>- [[TASK#^backend-failure-handling]] |
| **`E2E-04`** | **Edge Case** | Duplicate Booking Prevention (Same Child + Class) | System rejects second booking with conflict error. | - [[TASK#^invariant-no-duplicate]]<br>- [[TASK#^seed-duplicate]]<br>- [[TASK#^backend-duplicate-prevention]] |
| **`E2E-05`** | **Concurrency** | **Last-Seat Race Condition (2 Users Competing for 4th Slot)** | **Exactly 1 user confirmed**; total confirmed strictly = 4. | - [[TASK#^last-seat-invariant]]<br>- [[TASK#^race-scenario]]<br>- [[TASK#^invariant-race-condition]]<br>- [[TASK#^seed-near-full]] |
| **`E2E-06`** | **Boundary** | Attempting to Book an Already Full Class (4/4) | UI disables selection; backend returns `409 Conflict`. | - [[TASK#^class-capacity]]<br>- [[TASK#^invariant-no-overbooking]] |
| **`E2E-07`** | **Security / RBAC** | Role-Based Access Control & Route Guarding | Parents cannot access `/admin`; unauthenticated redirected. | - [[TASK#^flow-roster]]<br>- [[TASK#^eval-backend]] |

---

## 🔍 2. Detailed Test Specifications

### `E2E-01`: Complete Parent Trial Booking (Happy Path)
* **Target Requirements Solved**:
  * Selection flow: [[TASK#^flow-select]]
  * Submission flow: [[TASK#^flow-submit]]
  * Mock payment: [[TASK#^flow-payment]]
  * Status display: [[TASK#^flow-status]]
  * Available seats seed scenario: [[TASK#^seed-available]]
* **Goal**: Validate that a parent can select a child, pick an open class, reserve a slot, pay, and see confirmation.
* **Pre-conditions**:
  * Authenticated as `Parent (User 1)`.
  * Class `Class-A` has 2/4 seats booked (2 available).
* **Execution Steps**:
  1. Navigate to `/booking`.
  2. Select child `Student 1` from the dropdown.
  3. Select `Class-A` (Science Trial - 10:00 AM).
  4. Click **"Proceed to Booking"** (`booking.create` tRPC mutation).
  5. On payment screen, verify booking status shows `PENDING_PAYMENT`.
  6. Click **"Pay SGD 25.00 (Mock Success)"** (`booking.confirmPayment`).
* **Expected Invariants & Assertions**:
  * [ ] Response status is `200 OK` / tRPC success.
  * [ ] Booking status updates to `CONFIRMED`.
  * [ ] Confirmation screen displays booking reference, student name, and class schedule.
  * [ ] Class `Class-A` available seats updates from 2 ➔ 1.

---

### `E2E-02`: Admin Roster Inspection & Capacity Verification
* **Target Requirements Solved**:
  * Admin / Teacher roster API and output: [[TASK#^flow-roster]]
  * 4 students per class capacity awareness: [[TASK#^class-capacity]]
* **Goal**: Verify teachers/admins have an accurate, real-time roster of confirmed students.
* **Pre-conditions**:
  * Authenticated as `Admin`.
  * `Class-A` has 3 confirmed students (`Student 1`, `Student 2`, `Student 3`).
* **Execution Steps**:
  1. Navigate to `/admin/roster`.
  2. Select `Class-A`.
* **Expected Invariants & Assertions**:
  * [ ] Capacity badge displays `3/4 Confirmed (1 Seat Remaining)`.
  * [ ] Roster table lists all 3 students with parent contact info and confirmation timestamps.
  * [ ] Any unconfirmed or failed booking attempts do **not** appear on the confirmed roster table.

---

### `E2E-03`: Payment Failure Handling & Safe Rollback
* **Target Requirements Solved**:
  * Invariant: Payment failure without adding child to confirmed roster: [[TASK#^invariant-payment-failure]]
  * Seed data: Payment failure case: [[TASK#^seed-payment-failure]]
  * Backend payment failure handling: [[TASK#^backend-failure-handling]]
* **Goal**: Ensure payment failure never adds the student to the confirmed roster and leaves the seat open.
* **Pre-conditions**:
  * Authenticated as `Parent (User 2)`.
  * Class `Class-B` has 3/4 seats booked (1 seat remaining).
* **Execution Steps**:
  1. Select child `Student 2` and class `Class-B`.
  2. Create booking reservation (`status: PENDING_PAYMENT`).
  3. On payment screen, click **"Simulate Payment Failure (Card Declined)"** (`shouldSucceed: false`).
* **Expected Invariants & Assertions**:
  * [ ] Payment attempt record created with `status: FAILED` and `failureReason: "Card declined"`.
  * [ ] Booking status transitions to `PAYMENT_FAILED`.
  * [ ] User is presented with clear error state and "Retry Payment" option.
  * [ ] Admin roster for `Class-B` still shows `3/4 Confirmed` (`Student 2` is **not** on the roster).
  * [ ] The 4th seat remains open for other parents to book.

---

### `E2E-04`: Duplicate Booking Prevention
* **Target Requirements Solved**:
  * Invariant: Prevent duplicate confirmed bookings for same child and class: [[TASK#^invariant-no-duplicate]]
  * Seed data: Duplicate booking attempt scenario: [[TASK#^seed-duplicate]]
  * Backend duplicate prevention strategy: [[TASK#^backend-duplicate-prevention]]
* **Goal**: Prevent duplicate confirmed bookings for the same child in the same trial class.
* **Pre-conditions**:
  * `Student 1` already has a `CONFIRMED` booking in `Class-A`.
* **Execution Steps**:
  1. Parent attempts to create another booking for `Student 1` in `Class-A`.
* **Expected Invariants & Assertions**:
  * [ ] Database unique constraint or tRPC validation catches the duplicate: `@@unique([studentId, trialClassId])`.
  * [ ] tRPC mutation returns `TRPCError` with code `BAD_REQUEST` or `CONFLICT`.
  * [ ] UI displays error banner: *"Student is already enrolled in this trial class."*
  * [ ] Total confirmed seats in `Class-A` remains unchanged.

---

### `E2E-05`: Last-Seat Race Condition (Concurrency Test)
* **Target Requirements Solved**:
  * Last-seat race scenario: [[TASK#^race-scenario]]
  * Core Invariant: At most one user can end up with confirmed booking for last seat: [[TASK#^last-seat-invariant]]
  * Invariant handling requirement: [[TASK#^invariant-race-condition]]
  * Seed data: Class with exactly 3 confirmed students: [[TASK#^seed-near-full]]
  * Backend race handling documentation: [[TASK#^backend-race-handling]], [[TASK#^readme-approach]]
* **Goal**: Explicitly verify that when two users compete simultaneously for the final slot, at most **one** user succeeds and no overbooking occurs.
* **Pre-conditions**:
  * Class `Class-Race` has **exactly 3 confirmed students** (Capacity = 4, 1 seat remaining).
  * User A (`Student A`) and User B (`Student B`) both hold pending reservations.
* **Execution Steps (Simulated Concurrent Execution)**:
  1. User A and User B concurrently submit `booking.confirmPayment` requests via `Promise.allSettled`.
  2. Database processes requests inside interactive transactions (`prisma.$transaction`).
* **Expected Invariants & Assertions**:
  * [ ] Exactly **one** user receives `{ status: "CONFIRMED", success: true }`.
  * [ ] The other user receives `{ status: "CANCELLED" / "REJECTED", error: "Class capacity reached" }`.
  * [ ] Query `prisma.booking.count({ where: { trialClassId: "Class-Race", status: "CONFIRMED" } })` returns **strictly `4`** (never 5).
  * [ ] Admin roster shows exactly 4 students.

---

### `E2E-06`: Attempting to Book an Already Full Class (4/4)
* **Target Requirements Solved**:
  * Hard class cap of 4 students: [[TASK#^class-capacity]]
  * Prevent overbooking beyond 4 confirmed students: [[TASK#^invariant-no-overbooking]]
* **Goal**: Verify UI and backend boundaries when a class is at maximum capacity (4/4).
* **Pre-conditions**:
  * Class `Class-Full` has 4 confirmed students.
* **Execution Steps**:
  1. Navigate to `/booking`.
  2. Inspect `Class-Full`.
  3. Attempt direct API submission to `booking.create` for `Class-Full`.
* **Expected Invariants & Assertions**:
  * [ ] UI shows class disabled with badge **"Class Full (4/4)"**.
  * [ ] Direct tRPC call fails with `CONFLICT` (`"This trial class has reached its maximum capacity of 4 students."`).

---

### `E2E-07`: Role-Based Access Control & Route Guarding
* **Target Requirements Solved**:
  * Teacher/Admin roster isolation: [[TASK#^flow-roster]]
  * Backend and data-model judgment: [[TASK#^eval-backend]]
  * Layering checks across UI/backend: [[TASK#^backend-responsibility-layering]]
* **Goal**: Ensure parents cannot view admin rosters and unauthenticated users cannot book.
* **Execution Steps & Assertions**:
  * [ ] Unauthenticated `GET /booking` ➔ redirected to `/auth/signin`.
  * [ ] Parent user `GET /admin/roster` ➔ returns `403 Forbidden` / redirects to `/booking`.
  * [ ] Admin user `GET /admin/roster` ➔ returns `200 OK` with full class controls.

---

## ⚡ 3. Automated Concurrency Test Implementation (Vitest)
* **Solved Requirements**: [[TASK#^last-seat-invariant]], [[TASK#^eval-tests]]

```typescript
// tests/concurrency.test.ts
import { describe, it, expect } from 'vitest';
import { prisma } from '../src/lib/prisma';
import { appRouter } from '../src/server/routers/_app';
import { createInnerTRPCContext } from '../src/server/trpc';

describe('Last-Seat Race Condition Invariant', () => {
  it('allows at most 1 user to confirm the 4th seat when 2 users race', async () => {
    // 1. Seed class with 3 confirmed students ([[TASK#^seed-near-full]])
    const trialClass = await prisma.trialClass.create({
      data: {
        title: 'Science Concurrency Lab',
        subject: 'Science',
        startTime: new Date(),
        endTime: new Date(Date.now() + 3600000),
        maxCapacity: 4,
      },
    });

    // Create 3 existing confirmed bookings
    for (let i = 1; i <= 3; i++) {
      const student = await prisma.student.create({ data: { name: `Existing ${i}`, parentId: 'seed-parent' } });
      await prisma.booking.create({
        data: { studentId: student.id, trialClassId: trialClass.id, userId: 'seed-parent', status: 'CONFIRMED' },
      });
    }

    // 2. Setup 2 competing users with pending reservations ([[TASK#^race-scenario]])
    const userA = await prisma.user.create({ data: { email: 'userA@test.com', role: 'PARENT' } });
    const studentA = await prisma.student.create({ data: { name: 'Child A', parentId: userA.id } });
    const bookingA = await prisma.booking.create({
      data: { studentId: studentA.id, trialClassId: trialClass.id, userId: userA.id, status: 'PENDING_PAYMENT' },
    });

    const userB = await prisma.user.create({ data: { email: 'userB@test.com', role: 'PARENT' } });
    const studentB = await prisma.student.create({ data: { name: 'Child B', parentId: userB.id } });
    const bookingB = await prisma.booking.create({
      data: { studentId: studentB.id, trialClassId: trialClass.id, userId: userB.id, status: 'PENDING_PAYMENT' },
    });

    // 3. Create tRPC Callers
    const callerA = appRouter.createCaller(createInnerTRPCContext({ session: { user: userA } }));
    const callerB = appRouter.createCaller(createInnerTRPCContext({ session: { user: userB } }));

    // 4. Concurrent Payment Execution
    const results = await Promise.allSettled([
      callerA.booking.confirmPayment({ bookingId: bookingA.id, shouldSucceed: true }),
      callerB.booking.confirmPayment({ bookingId: bookingB.id, shouldSucceed: true }),
    ]);

    const successes = results.filter((r) => r.status === 'fulfilled' && r.value.success);
    const failures = results.filter((r) => r.status === 'rejected' || (r.status === 'fulfilled' && !r.value.success));

    // 5. Invariant Assertions ([[TASK#^last-seat-invariant]])
    expect(successes.length).toBe(1);
    expect(failures.length).toBe(1);

    const totalConfirmed = await prisma.booking.count({
      where: { trialClassId: trialClass.id, status: 'CONFIRMED' },
    });
    expect(totalConfirmed).toBe(4); // STRICT INVARIANT: Must NEVER be 5
  });
});
```

---

## 🎬 4. Video Walkthrough Demo Script (5–8 Minutes)
* **Solved Requirements**: [[TASK#^submit-video]], [[TASK#^readme-approach]], [[TASK#^readme-tradeoffs]]

For the submission video recording, run through this sequence:
1. **Introduction (1 min)**: State approach, stack (Next.js + tRPC + Prisma), and invariants enforced.
2. **Parent Booking Flow (2 mins)**: Demo booking selection, mock payment success, and booking status change ([[TASK#^flow-select]], [[TASK#^flow-status]]).
3. **Payment Failure Demo (1 min)**: Demonstrate failed payment simulation and show child is excluded from roster ([[TASK#^invariant-payment-failure]]).
4. **Last-Seat Race Demonstration (2 mins)**: Run automated concurrency test in terminal (`npm test`) showing 2 simultaneous buyers and zero overbooking ([[TASK#^last-seat-invariant]]).
5. **Admin Roster & Tradeoffs Summary (1–2 mins)**: Show admin view and summarize database locking vs queue tradeoffs ([[TASK#^flow-roster]], [[TASK#^readme-tradeoffs]]).
