## Models
1. PARENT included as USER because student don't have account control mean only 2 roles which I believe one models is enough.
2. `Student` is Parent's child. The relation is many to one because many children can has one parent.
3. `Payment Attempt` containing status "success", "failed", "cancel". it's to maintain analytics layer.

## Why I choose tRPC
As a Fullstack developer, I choose Next.js
Following the task, I analyze the requirement is mostly about backend.
I choose tRPC which closest to API pattern. There's middleware, open api also. tRPC also super easy to be used with frontend of Next.js because it's type safe already.

## How do I prevent duplicate booking?
- Disable button
- Database checking
	- Booking once
	- Booking one class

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


## How to run this app
1. I assume you already has node & npm & docker
2. install package with `npm install`
3. database installation
	1. generate the database code using `npx prisma generate`
	2. install the database schema `npx prisma db push`
	3. seed the database `npm run db:seed`
4. message queue installation
	1. run `docker compose up -d`
5. run `npm run dev` atau `npm run start`

## What was built
Trial booking system with race condition

### Assumption made
- no need to add data from 0
- UI no need to be fancy, so I just follow what AI given to me
- I am allowed to use docker to preparing fast database like redis
- payment is simply click "pay", no need to provide any options.

### Key Architecture & Decision

## Scope Cuts
- you mention trial class. Which I think same as booking movie ticket system. so there's no recurring class.
- payment is 

## Production & Monitoring Strategy
- Monitored using winston which write the files to folder `logs/[timestamp].txt`

## If I got more time
- I will do the high level view to see modular scope. But because the requirement already detail then no need to do it.
- I call higher level is situation layer. it's less technical but I think if I could breakdown from the top to bottom then AI will easier to understanding whole project.