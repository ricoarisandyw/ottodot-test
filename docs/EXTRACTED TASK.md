# 📌 Extracted Tasks: Ottodot Trial Booking Reliability

An actionable summary and task breakdown extracted from the core challenge, linked directly to source requirements in [[TASK]].

---

## ⏱️ 1. Project Constraints & Scope
- [ ] **Timebox**: Cap effort at 3–4 hours. If incomplete, document next steps in README. ([[TASK#^timebox]])
- [ ] **Capacity Rule**: Strictly capped at **4 students per trial class**. ([[TASK#^class-capacity]])
- [ ] **Scope Limitation**: Implement **trial booking only** (no regular enrollment). ([[TASK#^scope-trial-only]])
- [ ] **Frontend Expectation**: Polished frontend is **not** required; focus on data model, backend logic, invariants, and verification. ([[TASK#^frontend-scope]])
- [ ] **Evaluation Priority**: Correct backend behavior & race/edge-case handling > UI polish. ([[TASK#^eval-priority]])

---

## 🛡️ 2. Core Invariants & Edge Cases
The booking engine **must guarantee**:
1. [ ] **No Duplicate Bookings**: Prevent duplicate confirmed bookings for the same child and class. ([[TASK#^invariant-no-duplicate]])
2. [ ] **No Overbooking**: Never exceed 4 confirmed students in a class. ([[TASK#^invariant-no-overbooking]])
3. [ ] **Safe Payment Failure**: A failed payment attempt must never add a child to the confirmed roster. ([[TASK#^invariant-payment-failure]])
4. [ ] **Last-Seat Race Resolution**: Ensure that **at most one user** secures the final available seat when multiple users compete simultaneously. ([[TASK#^last-seat-invariant]], [[TASK#^invariant-race-condition]])

---

## 🏁 3. Required Technical Scenario: Last-Seat Race
Handle this specific sequence:
```mermaid
sequenceDiagram
    autonumber
    actor A as User A
    actor B as User B
    participant S as Booking System
    A->>S: Selects last available slot & initiates payment
    B->>S: Selects same last slot & initiates payment
    B->>S: Completes payment first & confirms booking
    A->>S: Tries to complete payment afterwards (Rejected / Refunded / Handled)
```
- [ ] Implement race resolution logic. ([[TASK#^race-scenario]])
- [ ] Document chosen approach, rationale, and accepted tradeoffs in `README.md`. ([[TASK#^readme-approach]], [[TASK#^readme-why]], [[TASK#^readme-tradeoffs]])

---

## 🔄 4. User & Admin Flows
- [ ] **Step 1: Class Selection**: Parent selects a child and picks an available trial class. ([[TASK#^flow-select]])
- [ ] **Step 2: Submission**: Parent submits trial booking. ([[TASK#^flow-submit]])
- [ ] **Step 3: Mock Payment**: Record mock payment step and result. ([[TASK#^flow-payment]])
- [ ] **Step 4: Status Display**: Display booking status to parent post-submission. ([[TASK#^flow-status]])
- [ ] **Step 5: Admin / Teacher Roster**: Endpoint or view showing confirmed roster per class. ([[TASK#^flow-roster]])

---

## 🗄️ 5. Backend Design & Schema Requirements
- [ ] **Data Model / Entities**: ([[TASK#^backend-schema]], [[TASK#^suggested-entities]], [[TASK#^dataset-format]])
  - `parents`
  - `students`
  - `trial_classes` (max capacity = 4)
  - `bookings`
  - `payment_attempts`
- [ ] **Booking Status Lifecycle**: Support statuses like `pending_payment`, `confirmed`, `payment_failed`, `cancelled`. ([[TASK#^booking-statuses]])
- [ ] **API / Actions**: Clean API endpoints, server actions, or backend service functions. ([[TASK#^backend-endpoints]])
- [ ] **Layering Strategy**: Define which validation/invariants belong to UI, backend logic, database constraints (e.g. transactions, locks, unique indexes), or background jobs. ([[TASK#^backend-responsibility-layering]])

---

## 🌱 6. Required Seed Data & Test Cases
Provide seed data or quick setup commands demonstrating:
- [ ] **Scenario 1**: A trial class with open available seats. ([[TASK#^seed-available]])
- [ ] **Scenario 2**: A trial class with exactly 3 confirmed students (1 seat remaining). ([[TASK#^seed-near-full]])
- [ ] **Scenario 3**: A duplicate booking attempt for the same child and class. ([[TASK#^seed-duplicate]])
- [ ] **Scenario 4**: A payment failure simulation showing the student is not added to confirmed roster. ([[TASK#^seed-payment-failure]])
- [ ] **Scenario 5 (Race Test)**: Automated concurrency/race test for 2 users competing for the 4th seat. ([[TASK#^last-seat-invariant]])

---

## 📦 7. Deliverables Checklist
- [ ] **Public GitHub Repository** (No ZIP files). ([[TASK#^submit-repo]])
- [ ] **Implementation & Synthetic Data / Seed Setup**. ([[TASK#^seed-setup]])
- [ ] **Automated Tests / Verification Steps**. ([[TASK#^eval-tests]])
- [ ] **`README.md`**:
  - [ ] How to run the solution ([[TASK#^readme-run]])
  - [ ] What was built & time spent ([[TASK#^readme-built]], [[TASK#^readme-time]])
  - [ ] Assumptions made ([[TASK#^readme-assumptions]])
  - [ ] Key architecture & backend decisions ([[TASK#^readme-arch]])
  - [ ] Deliberate scope cuts ([[TASK#^readme-cuts]])
  - [ ] Production monitoring strategy ([[TASK#^readme-monitoring]])
  - [ ] Next steps with more time ([[TASK#^readme-future]])
- [ ] **`AI_USAGE.md`**:
  - [ ] AI tools used & purpose ([[TASK#^ai-tools]], [[TASK#^ai-purpose]])
  - [ ] Where AI accelerated development ([[TASK#^ai-acceleration]])
  - [ ] Where AI output was corrected or rejected ([[TASK#^ai-correction]])
  - [ ] What to change in future AI workflow ([[TASK#^ai-workflow-change]])
  - [ ] Verification method for final code ([[TASK#^ai-verification]])
- [ ] **Video Walkthrough (5–8 minutes)**: Screen recording explaining approach, last-seat race handling, and tradeoffs. ([[TASK#^submit-video]])
