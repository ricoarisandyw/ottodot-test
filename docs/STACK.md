---
status: DONE
---

# 🏗️ Architecture & Technology Stack

This document outlines the selected technology stack, system architecture, role model, and concurrency guarantees for the **Ottodot Trial Booking Reliability System**.

---

## 🧭 1. Technology Stack Summary

| Layer                 | Selected Technology           | Version / Tooling                            | Rationale                                                                                                                                                                               |
| :-------------------- | :---------------------------- | :------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Framework**         | **Next.js (App Router)**      | TypeScript, Node.js                          | Full-stack unified framework for server components, API handlers, and client interactivity.                                                                                             |
| **API Layer**         | **tRPC**                      | v10 / v11 + TanStack Query                   | End-to-end type safety between backend and frontend, input validation via Zod, and direct caller testability.                                                                           |
| **Authentication**    | **NextAuth.js (Auth.js)**     | Prisma Adapter + Credentials / Mock Switcher | Role-based session management (`PARENT`, `ADMIN`) with secure context injection into tRPC procedures.                                                                                   |
| **Database & ORM**    | **Prisma 7 ORM**              | SQLite (`file:./dev.db`) / PostgreSQL        | - **SQLite default**: Zero external setup required for reviewers.<br>- **Prisma Interactive Transactions**: Atomic transactions (`prisma.$transaction`) for race-safe seat reservation. |
| **Schema Validation** | **Zod**                       | v3                                           | Shared validation schemas for forms, tRPC inputs, and payment payloads.                                                                                                                 |
| **Styling**           | **Vanilla CSS / CSS Modules** | Native CSS (Variables, Grid, Flexbox)        | Lightweight, clean, zero external CSS framework bloat, fast load times.                                                                                                                 |
| **Testing**           | **Vitest**                    | Node environment                             | Ultra-fast unit testing, tRPC procedure testing, and parallel concurrency simulation (`Promise.all()`).                                                                                 |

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
