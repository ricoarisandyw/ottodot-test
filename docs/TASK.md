# Ottodot Senior Full-Stack Engineer Take-Home

**Trial Booking Reliability** | **AI tools welcome** | ==**Timebox: 3–4 hours**== ^timebox

Please cap your time at 4 hours. If you run out of time, leave notes on what you would do next . We encourage you to use AI tools. We are interested in how you steer it, question it, and ship something great.

## Context

Ottodot runs live online science and math classes for kids. Parents need to book and pay a trial class for their child, and our team needs an accurate roster before class starts.

Trial classes are capped at ==**4 students per class**==. Your task is to build the smallest working slice of a trial booking system that behaves correctly under important edge cases. ^class-capacity

## What To Build

Implement ==**trial booking only**==. ==Do not implement regular enrollment==. ^scope-trial-only

Your solution should allow:

1. ==A parent to choose a child and pick an available trial class==. ^flow-select
2. ==A parent to submit a trial booking==. ^flow-submit
3. ==A mock payment step or payment result to be recorded==. ^flow-payment
4. ==The booking status to be shown after submission==. ^flow-status
5. ==An admin or teacher to see the trial class roster or a simple roster API/output==. ^flow-roster

Your solution **must prevent or handle**:

- ==duplicate confirmed bookings for the same child and class== ^invariant-no-duplicate
- ==overbooking beyond 4 confirmed students== ^invariant-no-overbooking
- ==payment failure without incorrectly adding the child to the confirmed roster== ^invariant-payment-failure
- ==the last-seat race condition described below== ^invariant-race-condition

==A polished frontend is **not required**==. A simple UI is useful, but we care more about the data model, backend logic, invariants, tests, and your explanation. A CLI, script, API endpoint, server action, or minimal app is fine if it shows your thinking clearly. ^frontend-scope

## Required Technical Scenario: Last-Seat Race

Please explicitly handle or explain this scenario:

1. User A selects the last available slot and moves to payment.
2. User B selects the same slot.
3. User B completes payment first and confirms the booking.
4. User A then tries to complete payment. ^race-scenario

Your implementation must ensure that ==**at most one user can end up with a confirmed booking for the last available seat**==. ^last-seat-invariant

In your `README.md`, explain:

- ==the approach you chose== ^readme-approach
- ==why you chose it== ^readme-why
- ==what tradeoffs you accepted== ^readme-tradeoffs

## Backend Design Requirements

In your `README.md`, include a short backend/design section covering:

- ==your data model or schema== ^backend-schema
- ==the key API endpoints, server actions, or backend functions== ^backend-endpoints
- booking statuses used, such as ==`pending_payment`, `confirmed`, `payment_failed`, `cancelled`==, or similar ^booking-statuses
- ==how you prevent duplicate bookings== ^backend-duplicate-prevention
- ==how you handle payment failure== ^backend-failure-handling
- ==how you handle two users competing for the last seat== ^backend-race-handling
- ==which checks belong in the UI, backend, database, or background job== ^backend-responsibility-layering

### Suggested Model

Use a small synthetic dataset. You can create it in any format you prefer: seed file, JSON, CSV, SQLite, Postgres, Supabase, or in-memory data. ^dataset-format

Useful concepts may include:

- `parents`
- `students`
- `trial_classes`
- `bookings`
- `payment_attempts` ^suggested-entities

_You may add fields if useful, but keep the model small._

## Seed Data And Edge Cases

Please include seed data or setup steps so we can run the demo quickly. ^seed-setup

Include enough cases to show:

- ==a class with available seats== ^seed-available
- ==a class with exactly 3 confirmed students== ^seed-near-full
- ==a duplicate booking attempt for the same child and class== ^seed-duplicate
- ==a payment failure case== ^seed-payment-failure

## What To Submit

1. Please submit a link to a ==public GitHub repo== containing your implementation containing: ^submit-repo

    - `README.md`
    - your implementation
    - synthetic data or setup instructions
    - tests or clear verification steps
    - `AI_USAGE.md`
    - _Note: Zip files are not accepted._

2. A link to a ==short video walkthrough (5–8 minutes)== — screen recording of you running the solution and briefly explaining your approach, the last-seat race handling, and any tradeoffs. Loom, YouTube (unlisted), or similar is fine. ^submit-video

## README Requirements

Your `README.md` should explain:

- ==how to run your solution== ^readme-run
- ==what you built== ^readme-built
- ==time spent== ^readme-time
- ==assumptions you made== ^readme-assumptions
- ==key architecture and backend decisions== ^readme-arch
- ==what you deliberately cut== ^readme-cuts
- ==what you would monitor after release== ^readme-monitoring
- ==what you would do next with more time== ^readme-future

## AI_USAGE.md Requirements

Your `AI_USAGE.md` should explain:

- ==which AI tools you used== ^ai-tools
- ==what you used AI for== ^ai-purpose
- ==one place where AI helped you move faster== ^ai-acceleration
- ==one place where you disagreed with, corrected, or rejected AI output== ^ai-correction
- ==what you would change about your AI workflow if you had to do this again== ^ai-workflow-change
- ==how you verified the final implementation== ^ai-verification

## Evaluation

We will look for:

- ==backend and data-model judgment== ^eval-backend
- ==correctness under payment and double-booking edge cases== ^eval-correctness
- ==a working full-stack or backend-led flow== ^eval-flow
- ==sensible tests or verification== ^eval-tests
- ==clear scope control== ^eval-scope
- ==clear communication== ^eval-comm

==_Please prioritize correct backend behavior, clear edge-case handling, and verification over frontend polish or feature breadth._== ^eval-priority
