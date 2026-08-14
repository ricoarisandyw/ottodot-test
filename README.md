## Videos
Tutorial Video : https://youtu.be/x1wcTsv-AQI
Proof that my works is under 4 hours : https://youtu.be/iwOMTRXnlp4

## Models
1. PARENT is included as USER because students don't have account control, meaning only 2 roles, which I believe makes one model enough.
2. `Student` is the Parent's child. The relation is many-to-one because many children can have one parent.
3. `Payment Attempt` contains statuses "success", "failed", and "cancel". It is to maintain the analytics layer.

## Why I chose tRPC
As a Fullstack developer, I chose Next.js.
Following the task, I analyzed that the requirement is mostly about the backend.
I chose tRPC, which is closest to the API pattern. There are middlewares and OpenAPI support as well. tRPC is also super easy to use with the Next.js frontend because it is already type-safe.

## How do I prevent duplicate booking?
- Disable button
- Database checking
	- Booking once
	- Booking one class

## How do I handle payment failure?
Payment failure happens when a parent loses the race to book against another parent. To achieve the accountability principle, we should keep track / log it by setting the status to `PAYMENT_FAILED`.

## How do I handle competing for the last seat?
I am using BullMQ. In simple terms, it is a Redis wrapper (fastest key-value database). It can update data in milliseconds. Whoever pays first gets the seat.
The queue job is sent before the user pays to check the winning condition. When won, it continues to payment. When lost, the payment will not continue.

## Backend Layering

1. Backend paths/routes are managed using Next.js dynamic app routes:
![[image-path.png|138]]
2. Server code is grouped in the `server` folder. `lib` is for code using third-party libraries, and `utils` is for code without external libraries (like string processing):
![[image-server.png|182]]

## How to run this app
1. Prerequisites: Node.js, pnpm, and Docker.
2. Install packages with `pnpm install`.
3. Database installation:
	1. Generate the database client using `npx prisma generate`.
	2. Push the database schema using `npx prisma db push`.
	3. Seed the database using `pnpm run db:seed`.
4. Message queue setup:
	1. Run `docker compose up -d`.
5. Run `pnpm run dev` or `pnpm run start`.

## What was built
Trial booking system with race condition handling.

### Assumptions made
- No need to create data from scratch (seed data is provided).
- UI does not need to be fancy, so I just followed what AI generated for me.
- I am allowed to use Docker to run fast databases like Redis.
- Payment is simply clicking "pay", with no need to provide external gateway options.

### Key Architecture & Decisions

## Scope Cuts
- You mentioned trial classes, which I treat similarly to a movie ticket booking system. Therefore, there are no recurring classes.

## Production & Monitoring Strategy
- Monitored using Winston, which writes logs to `logs/[timestamp].log`.

## If I had more time
- I would design a high-level view to define modular scope. However, because the requirements were already detailed, there was no immediate need to do it.
- I call the higher level the "situation layer". It is less technical, but if I could break down the system from top to bottom, AI would have an easier time understanding the whole project.