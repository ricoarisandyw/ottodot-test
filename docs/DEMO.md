# 🎬 Video Walkthrough & Live Demo Checklist (`DEMO.md`)

> **Target Video Duration**: 5 – 8 minutes  
> **Key Objective**: Demonstrate backend reliability, concurrency race handling, data invariants, and core full-stack booking flows.

---

## ⚙️ 0. Pre-Flight Setup & Environment Check
- [ ] **Docker / Redis Running**: `docker compose up -d` (for BullMQ queue).
- [ ] **Fresh Database Seed**: Run `pnpm db:seed` to ensure all 5 test scenarios are in standard initial state.
- [ ] **App Server Running**: `pnpm dev` at `http://localhost:3000`.
- [ ] **Browser Prep**: Open two separate browser profiles / incognito windows for concurrency testing.

---

## ⏱️ Timeline & Step-by-Step Demo Script

### 1️⃣ Introduction & Architecture Summary (~1:00 min)
- [ ] **Introduction**: State your name, role, and the goal (Ottodot Trial Booking Reliability System).
- [ ] **Tech Stack Overview**:
  - Next.js (App Router) + tRPC (type-safe APIs + OpenAPI)
  - Prisma ORM + SQLite
  - BullMQ + Redis for atomic race-condition resolution
  - NextAuth (Parent & Admin roles)
- [ ] **Data Model & Invariants**:
  - Max capacity = 4 confirmed students per class.
  - Invariant layers (DB unique constraints + queue serialized processing + atomic transactions).

---

### 2️⃣ Core Scenarios Live Demonstration (~3:30 min)

#### ✅ Scenario A: Happy Path Trial Booking (`SEED-01`)
- [x] **Login**: `parent3@ottodot.com` (`password123`).
- [x] **Action**: Choose child `Noah Rostova` ➔ Select `🧪 Fun Science Explorer: Chemical Reactions` (0/4 booked).
- [x] **Submit & Mock Pay**: Complete checkout.
- [x] **Verification**: Status transitions to `CONFIRMED`, class capacity updates from `0/4` to `1/4`.

#### 🛡️ Scenario B: Duplicate Booking Prevention (`SEED-03`)
- [ ] **Login**: `parent1@ottodot.com` (`password123`).
- [ ] **Action**: Attempt to book `Leo Tan` for `📐 Math Olympiad Tactics` (already confirmed in seed).
- [ ] **Verification**: UI / tRPC blocks duplicate booking attempt with clear error (`Student already booked for this trial class`), backed by `@@unique([studentId, trialClassId])`.

#### 💳 Scenario C: Payment Failure & Roster Isolation (`SEED-04`)
- [ ] **Login**: `parent1@ottodot.com` (`password123`).
- [ ] **Step 1 (Parent View)**:
  - Navigate to `/booking` (under "Your Trial Bookings") or `/payment`.
  - Locate `Lucas Wong`'s pre-seeded booking for `🎨 Creative Coding & Game Logic`.
  - **Observe**: Status is `PAYMENT_FAILED` (Amount: `$25 • FAILED` / Card declined simulation).
- [ ] **Step 2 (Admin View & Roster Isolation)**:
  - Sign out or open Admin tab logged in as `admin@ottodot.com` (`password123`).
  - Open `/admin/roster` and inspect `🎨 Creative Coding & Game Logic`.
- [ ] **Verification**:
  - Confirmed attendee roster is **`0 / 4`** (Lucas Wong is **not** on the confirmed roster).
  - Open class seats remain untouched (`4 / 4` seats still available for other parents).

#### 🏁 Scenario D: Last-Seat Concurrency Race Condition (`SEED-02`) *(CRITICAL)*
- [ ] **Target Class**: `📐 Math Olympiad Tactics & Logic Puzzles` (currently **3/4 Confirmed** — exactly 1 seat left).
- [ ] **Setup Side-by-Side Windows**:
  - **Window 1 (User A)**: `parent1@ottodot.com` selecting `Lucas Wong`.
  - **Window 2 (User B)**: `parent2@ottodot.com` selecting `Sophia Chen`.
- [ ] **Action**: Both proceed to payment simultaneously.
- [ ] **Result**:
  - **Winner (User B)**: Successfully completes payment ➔ Booking `CONFIRMED` (Class reaches `4/4`).
  - **Runner-Up (User A)**: Rejected cleanly with `409 Conflict / Class full` (handled via BullMQ queue serialization).
  - **Verification**: Exactly 4 confirmed bookings, zero overbooking.

---

### 3️⃣ Admin Roster & Audit View (~1:00 min)
- [ ] **Login as Admin**: `admin@ottodot.com` (`password123`).
- [ ] **Navigate**: Open `/admin/roster` (or inspect roster API output).
- [ ] **Verification**:
  - Show confirmed attendee lists per class.
  - Verify total counts strictly match expected caps (`4/4`, `1/4`, `0/4`).
  - Confirm failed/cancelled attempts do not pollute teacher rosters.

---

### 4️⃣ Automated Tests & Verification (~1:00 min)
- [ ] **Terminal Execution**: Run `pnpm test` / `vitest run`.
- [ ] **Highlight Test Suites**:
  - Concurrency & race condition test suite.
  - Capacity boundary & duplicate prevention tests.
  - OpenAPI spec / schema contract tests.

---

### 5️⃣ Conclusion, Tradeoffs & What's Next (~0:30 min)
- [ ] **Tradeoffs Accepted**: Chosen queue/worker vs pessimistic DB locking.
- [ ] **Monitoring Strategy**: Winston structured logging (`logs/[timestamp].log`).
- [ ] **Future Enhancements**: Real-time WebSocket seat updates, webhook idempotency keys.

---

## 📋 Quick Reference Table

| Check | Scenario | Class Tested | Account Used | Child Used | Expected Outcome |
| :---: | :--- | :--- | :--- | :--- | :--- |
| [ ] | **Happy Path** | `Fun Science Explorer` (0/4) | `parent3@ottodot.com` | `Noah Rostova` | `CONFIRMED` (1/4) |
| [ ] | **Duplicate Block** | `Math Olympiad Tactics` | `parent1@ottodot.com` | `Leo Tan` | `409 Conflict` (Already booked) |
| [ ] | **Payment Failure** | `Creative Coding` | `parent1@ottodot.com` | `Lucas Wong` | `PAYMENT_FAILED` (0/4 confirmed on admin roster) |
| [ ] | **Last-Seat Race** | `Math Olympiad Tactics` (3/4) | `parent1` vs `parent2` | `Lucas` vs `Sophia` | Only 1 winner, 1 rejected |
| [ ] | **Admin Roster** | `/admin/roster` | `admin@ottodot.com` | *All* | Roster accuracy & audit |
| [ ] | **Test Suite** | `pnpm test` | *CLI* | *N/A* | All test suites passing |
