# 🧪 Database Seed Test Verification Guide (`TEST-SEED.md`)

This guide details the test data seeded in the database by [prisma/seed.ts](file:///Users/riocarisandy/Documents/Work/BookingTrial/prisma/seed.ts) and provides step-by-step verification instructions for all 5 core challenge scenarios outlined in [[docs/EXTRACTED TASK.md]] and [[docs/TASK.md]].

---

## 📊 1. Seed Scenarios & Invariant Matrix

| Scenario ID | Class Name | State / Roster | Primary Invariant Verified | Linked Requirement |
| :--- | :--- | :--- | :--- | :--- |
| **`SEED-01`** | `🧪 Fun Science Explorer: Chemical Reactions` | **0 / 4 Confirmed** (4 open seats) | Open class booking happy path | [[TASK#^seed-available]], [[TASK#^flow-select]] |
| **`SEED-02`** | `📐 Math Olympiad Tactics & Logic Puzzles` | **3 / 4 Confirmed** (1 open seat remaining) | Last-Seat Race Condition resolution (2 users compete for 4th seat) | [[TASK#^seed-near-full]], [[TASK#^last-seat-invariant]], [[TASK#^race-scenario]] |
| **`SEED-03`** | `📐 Math Olympiad Tactics & Logic Puzzles` | **Pre-booked**: `Leo Tan` (Child of Parent 1) | Duplicate booking prevention (same child + class) | [[TASK#^seed-duplicate]], [[TASK#^invariant-no-duplicate]] |
| **`SEED-04`** | `🎨 Creative Coding & Game Logic` | **0 / 4 Confirmed** (1 `PAYMENT_FAILED` booking) | Failed payment does **not** add student to confirmed roster | [[TASK#^seed-payment-failure]], [[TASK#^invariant-payment-failure]] |
| **`SEED-05`** | `🚀 Junior Space Academy & Rocket Physics` | **4 / 4 Confirmed** (0 open seats) | Full class boundary check (rejection of bookings beyond capacity) | [[TASK#^class-capacity]], [[TASK#^invariant-no-overbooking]] |

---

## 🔑 2. Seeded Test Credentials

All accounts use the standard password: `password123`.

| Role | Email | Name | Associated Children (Students) | Primary Test Purpose |
| :--- | :--- | :--- | :--- | :--- |
| **`ADMIN`** | `admin@ottodot.com` | Admin Ottodot | *N/A* | View admin roster `/admin/roster`, inspect confirmed attendee counts. |
| **`PARENT`** | `parent1@ottodot.com` | Sarah Tan | 1. **Leo Tan** (Age 8)<br>2. **Lucas Wong** (Age 8) | • Test duplicate booking (`Leo Tan` in `SEED-02`)<br>• Concurrency Race User A (`Lucas Wong` in `SEED-02`) |
| **`PARENT`** | `parent2@ottodot.com` | David Lim | 1. **Maya Lim** (Age 7)<br>2. **Sophia Chen** (Age 9) | • Concurrency Race User B (`Sophia Chen` in `SEED-02`) |
| **`PARENT`** | `parent3@ottodot.com` | Elena Rostova | 1. **Noah Rostova** (Age 9) | • Happy path booking on open class (`SEED-01`) |

---

## 🔍 3. Step-by-Step Verification Procedures

### 🧪 Step 1: Execute Seed Script
Run the seeding command in terminal:
```bash
pnpm db:seed
```
*Expected Console Output*:
- Database tables cleaned.
- Admin and 3 Parent accounts created.
- 5 Students created.
- 4 Trial Classes initialized across all 5 test scenarios.

---

### 🧪 Step 2: Verify Scenario 1 — Open Class Booking (Happy Path)
* **Goal**: Confirm that any parent can select an open class and complete a booking.
* **Target Class**: `🧪 Fun Science Explorer: Chemical Reactions` (0/4 booked).
* **Test Flow**:
  1. Login as `parent3@ottodot.com`.
  2. Select child `Noah Rostova`.
  3. Select `Fun Science Explorer`.
  4. Submit booking & trigger mock payment (`SUCCESS`).
* **Expected Invariant**:
  - Booking transitions to `CONFIRMED`.
  - Class roster increments from 0 ➔ 1 / 4.

---

### 🧪 Step 3: Verify Scenario 2 & 5 — Last-Seat Concurrency Race (Scenario 5 in Task)
* **Goal**: Validate that when 2 parents compete for the 4th (last) seat, **strictly only 1 succeeds** and the 2nd is rejected/handled safely.
* **Target Class**: `📐 Math Olympiad Tactics & Logic Puzzles` (3/4 already booked: `Leo Tan`, `Maya Lim`, `Noah Rostova`).
* **Test Flow**:
  1. Open two browser windows / incognito sessions:
     - Window A: Logged in as `parent1@ottodot.com` selecting `Lucas Wong`.
     - Window B: Logged in as `parent2@ottodot.com` selecting `Sophia Chen`.
  2. Both navigate to `Math Olympiad Tactics` and click proceed to booking concurrently.
  3. Window B completes payment first.
  4. Window A attempts to complete payment second.
* **Expected Invariant**:
  - Window B receives `CONFIRMED` booking.
  - Window A receives `409 Conflict / Class full` error (or refund notice).
  - Admin roster confirms strictly 4/4 students (no overbooking beyond 4).

---

### 🧪 Step 4: Verify Scenario 3 — Duplicate Booking Prevention
* **Goal**: Verify that a parent cannot book the same child into the same class more than once.
* **Target Class**: `📐 Math Olympiad Tactics & Logic Puzzles`.
* **Test Flow**:
  1. Login as `parent1@ottodot.com`.
  2. Attempt to create a booking for `Leo Tan` in `Math Olympiad Tactics` (who is already confirmed in seed data).
* **Expected Invariant**:
  - Request is blocked with `409 Conflict` / `"Student already booked for this trial class"`.
  - Database unique constraint `@@unique([studentId, trialClassId])` prevents duplicate record creation.

---

### 🧪 Step 5: Verify Scenario 4 — Payment Failure & Roster Isolation
* **Goal**: Confirm that a failed payment attempt never adds a student to the confirmed roster.
* **Target Class**: `🎨 Creative Coding & Game Logic`.
* **Seed State**: Contains a pre-seeded booking for `Lucas Wong` with status `PAYMENT_FAILED` and `failureReason: 'Card declined'`.
* **Test Flow**:
  1. Login as `admin@ottodot.com` and inspect `/admin/roster` for `🎨 Creative Coding & Game Logic`.
  2. Query confirmed bookings for this class.
* **Expected Invariant**:
  - Confirmed student count is **0 / 4**.
  - `Lucas Wong` is **not** present in the confirmed roster.
  - All 4 seats remain open for other parents to book.

---

### 🧪 Step 6: Verify Scenario 5 — Full Class Rejection
* **Goal**: Confirm that attempting to book a class with 4/4 confirmed students is immediately rejected.
* **Target Class**: `🚀 Junior Space Academy & Rocket Physics` (4/4 confirmed).
* **Test Flow**:
  1. Login as `parent3@ottodot.com` with `Noah Rostova` or any parent.
  2. Attempt to book `Junior Space Academy`.
* **Expected Invariant**:
  - UI shows "Sold Out / Class Full".
  - Direct API submission returns `409 Conflict: Trial class is already full`.

---

## ⚡ 4. Automated Verification Commands

You can run automated vitest tests that verify these exact database invariants:
```bash
pnpm test
```
