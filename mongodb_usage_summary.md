# MongoDB Usage Summary in Quiz Portal

This document outlines how and where MongoDB queries, aggregations, and indexes are utilized throughout the `quiz-portal-mongodb` backend codebase.

## 1. MongoDB Queries (CRUD Operations)

Standard Mongoose wrapper methods for MongoDB queries (like `.find`, `.findOne`, `.findById`, `.create`, `.updateOne`, etc.) are heavily utilized across various services and controllers to interact directly with documents.

### Locations & Uses:
- **`src/controllers/adminController.js`**:
  - Uses `.findById` extensively to locate quizzes, questions, specific concepts, and student sessions for admin inspection.
  - Uses `.find` to fetch all concepts and a student's session history (e.g., `QuizSession.find({ studentId: student.id })`).
  - Uses `.create`, `.save`, `.deleteOne`, and `.deleteMany` to manage the complete lifecycle of Quizzes, Questions, and User Sessions.
  
- **`src/controllers/studentController.js`**:
  - Uses `.find` to return available active quizzes (`Quiz.find({ status: 'active' })`) and the student's historical sessions.
  - Uses `.findOne` and `.findById` to fetch active quiz sessions specifically bound to the logged-in student.

- **`src/controllers/authController.js`**:
  - Uses `.findOne({ email })` for validating during login and user existence checks.
  - Uses `.create` for provisioning new user accounts.

- **`src/services/sessionService.js`**:
  - Uses `.find` to locate expired sessions automatically.
  - Uses `.findOne` to fetch a student's currently active iteration of a test.
  - Uses `.create` and `.save` to trace progress and automatically finalize scores upon completion.

- **`src/services/seedService.js`**:
  - Uses bulk queries (`.insertMany`) and upsert updates (`.updateOne`) to populate the system database rapidly on initialization.

---

## 2. Aggregations (Data Processing Pipeline)

Aggregation pipelines (`.aggregate()`) are used to execute complex data processing, metric computations, and relational joins directly inside MongoDB, maximizing performance by minimizing data sent to the Node app.

### Locations & Uses:
- **`src/services/quizService.js` (Recalculating MetaData)**:
  - Aggregates the `Question` collection to match the target `quizId`.
  - Uses `$group` to calculate the dynamically derived metrics: `questionCount` (via `$sum: 1`) and `totalMarks` (via `$sum: '$marks'`).
  
- **`src/controllers/adminController.js` (Listing Quizzes)**:
  - Uses `$lookup` to perform a left-outer join between the `quizzes` collection and `quizsessions`.
  - Uses `$project` to map out output fields and calculate the total `sessionCount` via `{ $size: '$sessions' }`.

- **`src/controllers/adminController.js` (Listing Students)**:
  - Filters using `{ $match: { role: 'student' } }`.
  - Uses `$lookup` to join the `users` collection with `quizsessions`, projecting the total number of attempts corresponding to each student.

- **`src/controllers/adminController.js` (Student Concept Progress)**:
  - Acts on the `QuizSession` model for completed/expired submissions.
  - Uses `$unwind` to break down the array of user `answers` into single documents.
  - Uses `$group` by concept ID to tally mastery metrics, calculating `total` questions encountered, `correct` answers, `score` aggregated, and total possible `total_marks` by concept dynamically per student.

---

## 3. Indexing (Query Optimization)

Both standalone field-level indices and optimized compound indices are explicitly defined into the Mongoose schemas to significantly speed up prevalent database lookup criteria and enforce distinct behaviors.

### Locations & Uses:

**Field-Level Indexing (defined natively with `index: true`):**
- **`Concept` (src/models/Concept.js):** 
  - `slug`: Optimized for extremely fast query lookups during seeding.
- **`User` (src/models/User.js):** 
  - `email`: Indexed for instantaneous authentication lookups.
  - `role`: Quickly partitions standard student accounts from admin accounts.
- **`Question` (src/models/Question.js):**
  - `quizId`: Makes bulk-fetching the questions relating to a specific Quiz efficient.
- **`Quiz` (src/models/Quiz.js):**
  - `status`: Designed to filter dynamically active vs drafted assignments almost instantly.
- **`QuizSession` (src/models/QuizSession.js):**
  - `quizId` and `studentId`: Essential for fast relationship tracing.
  - `status`: Fast isolation of active, submitted, and expired states.
  - `startedAt` & `expiresAt`: Necessary for efficient chronological sorting and tracking timeouts.

**Compound Indexing (designed for sophisticated query access patterns):**
- **`Question`**: 
  - `{ quizId: 1, orderIndex: 1 }`: Ensures queries loading a target quiz are returned linearly by the prescribed ordering effortlessly.
- **`Quiz`**: 
  - `{ status: 1, updatedAt: -1 }`: Automatically supports returning the freshest active or drafted quizzes to students or admins without needing in-memory sorting.
- **`QuizSession`**: 
  - `{ studentId: 1, status: 1, startedAt: -1 }`: Optimizes the query grabbing a student's most recently active or completely historical test attempts.
  - `{ quizId: 1, status: 1, startedAt: -1 }`: Optimizes admins looking linearly through progress on specific tests sorted chronologically.
