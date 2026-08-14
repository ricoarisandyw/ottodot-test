## Models
1. PARENT included as USER because student don't have account control mean only 2 roles which I believe one models is enough.
2. `Student` is Parent's child. The relation is many to one because many children can has one parent.
3. `Payment Attempt` containing status "success", "failed", "cancel". it's to maintain analytics layer.

## Why I choose tRPC
As a Fullstack developer, I choose Next.js
Following the task, I analyze the requirement is mostly about backend.
I choose tRPC which closest to API pattern. There's middleware, open api also. tRPC also super easy to be used with frontend of Next.js because it's type safe already.

## How do I prevent duplicate booking?

## How do I handle payment failure?
Payment failure is happen when the parent lost the race to book from another parent. To achieve accountability principal, we should keep track / log it with giving status PAYMENT_FAILURE.

## How do I handle compete for last seat?
I am using BullMQ. in simple way, it's redis wrapper (fastest KV database). it can update data in milisecond. Whoever paid first, they will got the seat.
The queue being sent before user paid to check winning condition. when win, then continue to payment. when lost, then payment won't continue.

## Backend Layering

1. Backend path/route is managed using Next.js dynamic app route
![[image-path.png|138]]
2. Server code is grouped in folder `server`. lib for code using library, utils for code without library (like string processing).
![[image-server.png|182]]
