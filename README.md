# Quiz Portal MongoDB

This project now includes:

- `frontend/`: the existing React + Vite quiz portal UI
- `backend/`: a new Express + MongoDB backend designed for quiz delivery, analytics, and admin management

## Backend Design

The backend uses MongoDB in a way that covers practical MongoDB topics:

- `users` collection for students and admins with unique email and roll number handling
- `concepts` collection for MongoDB learning topics
- `quizzes` collection for quiz metadata and rollout state
- `questions` collection referenced by quiz and concept
- `quizsessions` collection with embedded answer snapshots and event trails for stable reporting
- aggregation pipelines for quiz counts, student history, and concept mastery analytics
- indexes on auth, quiz status, ordering, session ownership, and expiry-related lookups

## Seeded Content

The seed creates:

- Admin user: `admin@quizportal.dev` / `Admin@123`
- Demo student: `student@quizportal.dev` / `Student@123`
- MongoDB topic quizzes covering:
  - documents and collections
  - CRUD
  - schema design
  - query operators
  - indexes
  - aggregation pipeline
  - transactions
  - replication
  - sharding
  - security and change streams

## Local Setup

You now have local env files ready to use:

- [backend/.env.example](/Users/ananya/Desktop/quiz-portal-mongodb/backend/.env.example) as the template
- [frontend/.env.example](/Users/ananya/Desktop/quiz-portal-mongodb/frontend/.env.example) as the template
- actual local files created in `backend/.env` and `frontend/.env.local`

You also have helper scripts:

- `npm run setup:local`
- `npm run mongo:start`
- `npm run mongo:stop`
- `npm run seed:local`

## Run Locally

1. Run the one-time local setup:

```bash
cd /Users/ananya/Desktop/quiz-portal-mongodb
npm run setup:local
```

2. Start or reuse local MongoDB:

```bash
cd /Users/ananya/Desktop/quiz-portal-mongodb
npm run mongo:start
```

3. Seed the database:

```bash
cd /Users/ananya/Desktop/quiz-portal-mongodb
npm run seed:local
```

4. In one terminal:

```bash
cd /Users/ananya/Desktop/quiz-portal-mongodb/backend
npm run dev
```

5. In another terminal:

```bash
cd /Users/ananya/Desktop/quiz-portal-mongodb/frontend
npm run dev
```

The frontend defaults to `/api` and the Vite dev server proxies requests to `http://localhost:4000`.

Local MongoDB data will live under:

```bash
/Users/ananya/Desktop/quiz-portal-mongodb/.local/mongodb
```
