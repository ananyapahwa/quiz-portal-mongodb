# MongoDB Usage Report for the Quiz Portal Project

## 1. Introduction

This report explains how MongoDB is used in the `quiz-portal-mongodb` project. The application is a full-stack quiz portal with a React + Vite frontend and an Express.js backend. MongoDB is used as the primary database, and all database access is implemented in the backend through Mongoose, which acts as the Object Data Modeling (ODM) layer.

The main objective of this report is to identify the MongoDB features used in the project and clearly show where each query appears in the codebase. The report also evaluates the project in terms of CRUD operations, aggregation pipelines, indexing, array-based document design, update operators, and related MongoDB concepts.

## 2. Technology Stack and Database Approach

The project uses the following backend stack:

- Node.js
- Express.js
- MongoDB
- Mongoose

MongoDB access is not written using the raw `mongodb` driver in the application code. Instead, the backend uses Mongoose models such as `User`, `Quiz`, `Question`, `Concept`, and `QuizSession`. This means the project still uses MongoDB queries, but they are written using Mongoose methods like `find`, `findOne`, `findById`, `create`, `aggregate`, `updateOne`, `deleteMany`, and `findByIdAndUpdate`.

The database connection is established in `backend/src/config/db.js` through:

```js
mongoose.set('strictQuery', true);
await mongoose.connect(env.mongoUri);
```

This confirms that the project is fully backed by MongoDB and that Mongoose is the interface used to read and write documents.

## 3. Collections and Data Model

The project uses five main collections.

| Collection | Mongoose Model | Purpose |
| --- | --- | --- |
| `users` | `User` | Stores admin and student accounts |
| `concepts` | `Concept` | Stores MongoDB topic concepts used to tag quiz questions |
| `quizzes` | `Quiz` | Stores quiz metadata such as title, duration, status, and marks summary |
| `questions` | `Question` | Stores quiz questions, answer options, marks, and concept references |
| `quizsessions` | `QuizSession` | Stores each student attempt, answer snapshots, timing data, and event history |

The schema design uses both referenced and embedded data:

- Referenced fields are used for relationships, such as `quizId`, `studentId`, and `conceptIds`.
- Embedded arrays are used for stable snapshots and analytics, such as `options`, `answers`, `events`, and `concepts` inside a quiz session.

This mixed schema design is appropriate for a quiz system because it keeps frequently queried parent-child relationships linked by `ObjectId`, while preserving immutable per-session answer history inside the session document itself.

## 4. Arrays and Embedded Documents Used in the Project

Arrays are an important part of this project’s MongoDB design. The following array-based fields are defined:

- `Question.options` in `backend/src/models/Question.js`
- `Question.conceptIds` in `backend/src/models/Question.js`
- `QuizSession.answers` in `backend/src/models/QuizSession.js`
- `QuizSession.events` in `backend/src/models/QuizSession.js`
- `answers.options` in `backend/src/models/QuizSession.js`
- `answers.concepts` in `backend/src/models/QuizSession.js`

This shows that the project uses MongoDB arrays not only for simple lists, but also for embedded subdocuments. For example:

- Each question stores an array of answer options.
- Each session stores an array of answer snapshots.
- Each session stores an array of activity events for analytics and audit trails.

This is a strong example of MongoDB document modeling because related session data is stored together in a single session document, which reduces the need for repeated joins during result generation and reporting.

## 5. CRUD Operations Used in the Project

The project clearly demonstrates CRUD operations.

### 5.1 Create Operations

Create operations are used in several places:

- `User.create(...)` in `backend/src/controllers/authController.js` creates new student accounts during registration.
- `Quiz.create(...)` in `backend/src/controllers/adminController.js` creates new quizzes.
- `Question.create(...)` in `backend/src/controllers/adminController.js` creates new quiz questions.
- `QuizSession.create(...)` in `backend/src/services/sessionService.js` creates a new student quiz session.
- `Question.insertMany(...)` in `backend/src/services/seedService.js` inserts many seeded questions at once.

These operations show both single-document insertion and bulk insertion.

### 5.2 Read Operations

Read operations are the most common in the project. The code uses:

- `find(...)`
- `findOne(...)`
- `findById(...)`
- `countDocuments(...)`
- `aggregate(...)`
- `populate(...)`

Examples include:

- `User.findOne({ email })` to locate users during login and registration checks.
- `Quiz.find({ status: 'active' })` to list quizzes available to students.
- `QuizSession.find({ studentId: req.user.id })` to show a student’s quiz history.
- `Quiz.findById(quizId)` to open a specific quiz.
- `Quiz.countDocuments()` in the seed logic to avoid reseeding data when quizzes already exist.
- `Question.find({ quizId: quiz.id }).populate('conceptIds').sort({ orderIndex: 1 })` to retrieve quiz questions with concept references resolved.

### 5.3 Update Operations

The project uses both document mutation with `save()` and direct update queries.

- `quiz.save()` in `backend/src/controllers/adminController.js`
- `question.save()` in `backend/src/controllers/adminController.js`
- `session.save()` in `backend/src/controllers/studentController.js`
- `session.save()` in `backend/src/services/sessionService.js`
- `Concept.updateOne(..., { $set: concept }, { upsert: true })` in `backend/src/services/seedService.js`
- `User.updateOne(..., { $set: ... }, { upsert: true })` in `backend/src/services/seedService.js`
- `Quiz.findByIdAndUpdate(...)` in `backend/src/services/quizService.js`

This demonstrates both Mongoose document-oriented updates and MongoDB operator-based updates.

### 5.4 Delete Operations

Delete operations are also used:

- `Question.deleteMany({ quizId: quiz.id })`
- `QuizSession.deleteMany({ quizId: quiz.id })`
- `Quiz.deleteOne({ _id: quiz.id })`
- `question.deleteOne()`

These appear in `backend/src/controllers/adminController.js` and support quiz and question cleanup.

## 6. Full Query Inventory and Where Each Query Is Used

This section lists the MongoDB and Mongoose queries used in the project and explains their purpose.

### 6.1 Database Connection

**File:** `backend/src/config/db.js`

- `mongoose.connect(env.mongoUri)`
  - Connects the backend server to MongoDB.
- `mongoose.set('strictQuery', true)`
  - Configures Mongoose query parsing behavior.

### 6.2 Authentication Middleware

**File:** `backend/src/middleware/auth.js`

- `User.findById(payload.sub)`
  - Fetches the authenticated user from the `users` collection after decoding the JWT.

### 6.3 Authentication Controller

**File:** `backend/src/controllers/authController.js`

- `User.findOne({ email })` at registration
  - Checks whether an account with the same email already exists.
- `User.create({ ... })`
  - Creates a new student account.
- `User.findOne({ email })` at login
  - Looks up the user record for authentication.

### 6.4 Student Controller

**File:** `backend/src/controllers/studentController.js`

- `QuizSession.findOne({ _id: sessionId, studentId })`
  - Fetches a session only if it belongs to the current student.
- `Quiz.find({ status: 'active' }).sort({ updatedAt: -1 })`
  - Lists active quizzes visible to students.
- `QuizSession.find({ studentId: req.user.id }).sort({ startedAt: -1 })`
  - Lists all sessions of the logged-in student.
- `Quiz.findById(quizId)`
  - Fetches the selected quiz before a session begins.
- `session.save()`
  - Persists remaining time updates when loading status, snapshot, or result views.

### 6.5 Session Service

**File:** `backend/src/services/sessionService.js`

- `QuizSession.find({ status: 'active', expiresAt: { $lte: new Date() }, ...filter })`
  - Finds expired active sessions that must be auto-finalized.
- `Question.find({ quizId: quiz.id }).populate('conceptIds').sort({ orderIndex: 1 })`
  - Loads all questions for a quiz and resolves concept references.
- `QuizSession.findOne({ quizId: quiz.id, studentId: student.id, status: 'active' }).sort({ startedAt: -1 })`
  - Reuses the latest active session if one already exists.
- `activeSession.save()`
  - Updates the remaining time for a reused session.
- `QuizSession.create({ ... })`
  - Creates a brand new quiz session for a student.
- `session.save()`
  - Saves answer changes, time-tracking, events, and final session status.

### 6.6 Quiz Service

**File:** `backend/src/services/quizService.js`

- `new mongoose.Types.ObjectId(String(quizId))`
  - Converts a string into an `ObjectId` for aggregation matching.
- `Question.aggregate([...])`
  - Calculates derived metadata such as question count and total marks for a quiz.
- `Quiz.findByIdAndUpdate(quizId, { questionCount, totalMarks })`
  - Writes the computed summary back into the quiz document.

### 6.7 Admin Controller

**File:** `backend/src/controllers/adminController.js`

- `Concept.find({ _id: { $in: conceptIds } })`
  - Validates that all selected concept references exist.
- `Quiz.aggregate([...])`
  - Lists quizzes together with session counts using aggregation and `$lookup`.
- `Quiz.create({ ... })`
  - Creates a new quiz.
- `Quiz.findById(req.params.quizId)`
  - Loads a quiz for update, deletion, detail view, or question insertion.
- `quiz.save()`
  - Saves quiz status changes.
- `Question.deleteMany({ quizId: quiz.id })`
  - Deletes all questions of a quiz when the quiz is deleted.
- `QuizSession.deleteMany({ quizId: quiz.id })`
  - Deletes all student sessions belonging to a quiz being removed.
- `Quiz.deleteOne({ _id: quiz.id })`
  - Deletes the quiz document itself.
- `Question.find({ quizId: quiz.id }).populate('conceptIds').sort({ orderIndex: 1 })`
  - Retrieves all questions for a quiz in the correct display order.
- `QuizSession.find(filter).sort({ startedAt: -1 })`
  - Lists quiz attempts with optional score filtering.
- `Question.create({ ... })`
  - Adds a new question to a quiz.
- `Question.findById(req.params.questionId)`
  - Loads a question for update or deletion.
- `question.save()`
  - Saves question edits.
- `question.deleteOne()`
  - Removes a single question.
- `Concept.find().sort({ category: 1, name: 1 })`
  - Loads concept options for the admin UI.
- `User.aggregate([...])`
  - Lists students together with their total number of sessions.
- `User.findOne({ _id: req.params.studentId, role: 'student' })`
  - Fetches a single student record.
- `QuizSession.find({ studentId: student.id }).sort({ startedAt: -1 })`
  - Retrieves the full session history of a student.
- `QuizSession.aggregate([...])`
  - Calculates concept-wise progress metrics from embedded session answers.
- `QuizSession.findById(req.params.sessionId)`
  - Loads a single session report.

### 6.8 Seed Service

**File:** `backend/src/services/seedService.js`

- `Concept.updateOne({ slug: concept.slug }, { $set: concept }, { upsert: true })`
  - Inserts or updates concept documents during seeding.
- `User.updateOne({ email: 'admin@quizportal.dev' }, { $set: ... }, { upsert: true })`
  - Inserts or updates the seeded admin account.
- `User.updateOne({ email: 'student@quizportal.dev' }, { $set: ... }, { upsert: true })`
  - Inserts or updates the seeded student account.
- `Quiz.countDocuments()`
  - Checks whether quizzes already exist before inserting seed quiz data.
- `Concept.find()`
  - Loads all concepts to build a slug-to-document map.
- `Quiz.create({ ... })`
  - Creates each seed quiz.
- `Question.insertMany([...])`
  - Bulk-inserts all seed questions for each quiz.

## 7. Aggregation Pipelines Used in the Project

Aggregation is one of the strongest MongoDB features demonstrated in this project. Four major aggregation pipelines are used.

### 7.1 Quiz Metadata Aggregation

**File:** `backend/src/services/quizService.js`

Purpose:

- Recalculate `questionCount`
- Recalculate `totalMarks`

Pipeline stages used:

- `$match`
- `$group`
- `$sum`

This aggregation groups all questions of a quiz and computes summary values that are then stored back into the `quizzes` collection.

### 7.2 Admin Quiz Listing Aggregation

**File:** `backend/src/controllers/adminController.js`

Purpose:

- Return all quizzes
- Join each quiz with its related sessions
- Compute session count for each quiz

Pipeline stages used:

- `$sort`
- `$lookup`
- `$project`
- `$size`

This is effectively a relational-style join inside MongoDB that provides admin analytics without requiring multiple manual queries in Node.js.

### 7.3 Student Listing Aggregation

**File:** `backend/src/controllers/adminController.js`

Purpose:

- List only users whose role is `student`
- Join with quiz session documents
- Compute how many sessions each student has attempted

Pipeline stages used:

- `$match`
- `$lookup`
- `$project`
- `$size`
- `$sort`

This is a good example of using aggregation for reporting rather than simple CRUD.

### 7.4 Concept Progress Aggregation

**File:** `backend/src/controllers/adminController.js`

Purpose:

- Analyze a student’s concept-wise performance from stored answer snapshots
- Count how many concept-tagged questions were attempted
- Count how many were answered correctly
- Sum achieved marks and total possible marks

Pipeline stages used:

- `$match`
- `$unwind`
- `$exists`
- `$not`
- `$size`
- `$type`
- `$group`
- `$first`
- `$sum`
- `$cond`
- `$sort`

This is the most advanced aggregation in the project. It breaks nested arrays into separate records and then groups them back into concept-level performance analytics.

## 8. Query Operators, Update Operators, and Aggregation Operators Used

The project uses several MongoDB operators directly in filters, updates, and pipelines.

### 8.1 Query Operators

The following query operators are used:

- `$in`
  - Used in `Concept.find({ _id: { $in: conceptIds } })`
- `$gte`
  - Used when filtering sessions by minimum score
- `$lte`
  - Used when filtering sessions by maximum score and when finding expired sessions
- `$exists`
  - Used inside concept progress aggregation to ensure concepts exist in answer records
- `$not`
  - Used together with `$size` to exclude empty concept arrays
- `$size`
  - Used in a filter condition to identify empty or non-empty arrays
- `$ne`
  - Used in aggregation filters to exclude null concept names
- `$type`
  - Used to ensure concept IDs are valid strings in aggregation filters

### 8.2 Update Operators

The main update operator used in the project is:

- `$set`
  - Used in seeding logic with `updateOne(..., { $set: ... }, { upsert: true })`

The project also uses:

- `upsert: true`
  - This is not an operator, but it is an important MongoDB update option.
  - It ensures that seed records are created if they do not already exist.

It is important to note that the project does not use explicit array update operators such as `$push`, `$pull`, or `$addToSet`. Instead, array content in session documents is mostly modified in application memory and then persisted using `session.save()`.

### 8.3 Aggregation Operators

The following aggregation operators appear in the code:

- `$match`
- `$group`
- `$sum`
- `$lookup`
- `$project`
- `$size`
- `$sort`
- `$unwind`
- `$first`
- `$cond`

These operators support analytics, joins, summarization, sorting, and transformation directly inside MongoDB.

## 9. Indexing Used in the Project

The project uses both field-level and compound indexes. These indexes improve performance and support common query patterns.

### 9.1 Indexes in the `User` Model

**File:** `backend/src/models/User.js`

- `email`
  - `unique: true`
  - `index: true`
  - Used for fast login and registration lookups
- `role`
  - `index: true`
  - Used to separate student and admin queries
- `rollNo`
  - `unique: true`
  - `sparse: true`
  - Allows uniqueness when present while permitting null or missing values

### 9.2 Indexes in the `Concept` Model

**File:** `backend/src/models/Concept.js`

- `name`
  - `unique: true`
- `slug`
  - `unique: true`
  - `index: true`

These fields support fast concept lookup during seed loading and concept validation.

### 9.3 Indexes in the `Quiz` Model

**File:** `backend/src/models/Quiz.js`

- `status`
  - `index: true`
- Compound index `{ status: 1, updatedAt: -1 }`
  - Supports retrieving the latest quizzes by status

### 9.4 Indexes in the `Question` Model

**File:** `backend/src/models/Question.js`

- `quizId`
  - `index: true`
- Compound index `{ quizId: 1, orderIndex: 1 }`
  - Optimizes ordered retrieval of questions per quiz

### 9.5 Indexes in the `QuizSession` Model

**File:** `backend/src/models/QuizSession.js`

- `quizId`
  - `index: true`
- `studentId`
  - `index: true`
- `status`
  - `index: true`
- `startedAt`
  - `index: true`
- `expiresAt`
  - `index: true`
- Compound index `{ studentId: 1, status: 1, startedAt: -1 }`
  - Supports loading a student’s active or recent sessions quickly
- Compound index `{ quizId: 1, status: 1, startedAt: -1 }`
  - Supports admin views of quiz attempts

Overall, the indexing strategy is practical and well aligned with the actual query patterns present in the controllers and services.

## 10. Additional MongoDB Concepts Demonstrated

Beyond basic CRUD, the project also demonstrates several additional MongoDB concepts:

- `ObjectId` conversion through `new mongoose.Types.ObjectId(...)`
- Reference resolution through `populate('conceptIds')`
- Bulk insertion through `insertMany(...)`
- Document counting through `countDocuments()`
- Sorting through `.sort(...)`
- Upsert-based seeding through `updateOne(..., { upsert: true })`
- Embedded analytics data stored directly in `quizsessions`

This gives the project strong academic value because it demonstrates both operational queries and reporting queries.

## 11. Scope Clarification

The seeded quiz content discusses advanced MongoDB topics such as transactions, replication, sharding, security, and change streams. However, the backend implementation itself does not directly use:

- MongoDB transactions such as `startSession()` or `withTransaction()`
- Change streams such as `watch()`
- Raw driver methods like `db.collection(...)`

This distinction is important in a submission report because it prevents confusion between the topics covered by the quiz content and the MongoDB features actually implemented in the backend code.

## 12. Evaluation of MongoDB Usage in This Project

From a MongoDB learning perspective, this project is a strong example of practical usage because it includes:

- Well-structured collections
- Referenced and embedded document design
- Full CRUD support
- Aggregation-based analytics
- Proper indexing
- Array fields and embedded subdocuments
- Update operators and upsert logic
- Authentication and reporting use cases

The database design is especially suitable for a quiz application because:

- User and quiz master data are stored in separate collections.
- Questions can be reused and grouped by quiz and concept.
- Session documents preserve a historical attempt snapshot.
- Embedded answers and events make reporting simpler and faster.

## 13. Conclusion

The `quiz-portal-mongodb` project makes substantial use of MongoDB through Mongoose. The backend performs create, read, update, and delete operations across all major collections and also uses aggregation pipelines for analytics and admin reporting. The project further demonstrates indexing, embedded arrays, `ObjectId` usage, sorting, counting, and upsert-based seeding.

In conclusion, this project is not just connected to MongoDB; it actively demonstrates many core MongoDB concepts that are commonly expected in an academic or practical database project. The most important queries are located in the controllers and service files of the backend, while schema-level indexes are defined in the model files. Therefore, this project can confidently be presented as a MongoDB-backed application that uses CRUD operations, aggregation, indexing, arrays, and update operators in a meaningful and well-structured way.

## 14. Source Files Referenced in This Report

- `backend/src/config/db.js`
- `backend/src/middleware/auth.js`
- `backend/src/controllers/authController.js`
- `backend/src/controllers/studentController.js`
- `backend/src/controllers/adminController.js`
- `backend/src/services/sessionService.js`
- `backend/src/services/quizService.js`
- `backend/src/services/seedService.js`
- `backend/src/models/User.js`
- `backend/src/models/Concept.js`
- `backend/src/models/Quiz.js`
- `backend/src/models/Question.js`
- `backend/src/models/QuizSession.js`
- `backend/src/routes/authRoutes.js`
- `backend/src/routes/studentRoutes.js`
- `backend/src/routes/adminRoutes.js`

## 15. Exact Line References for Major Query Locations

The following line references point to the main MongoDB query locations in the current version of the repository.

| File | Important Lines | MongoDB Usage |
| --- | --- | --- |
| `backend/src/config/db.js` | 5-6 | `strictQuery` configuration and `mongoose.connect(...)` |
| `backend/src/middleware/auth.js` | 15 | `User.findById(...)` |
| `backend/src/controllers/authController.js` | 22, 27, 45 | `User.findOne(...)`, `User.create(...)`, `User.findOne(...)` |
| `backend/src/controllers/studentController.js` | 8, 16, 22, 32, 60, 75, 144 | `QuizSession.findOne(...)`, `Quiz.find(...)`, `QuizSession.find(...)`, `Quiz.findById(...)`, `session.save()` |
| `backend/src/controllers/adminController.js` | 72, 89, 121, 131, 146, 158-160, 167, 172, 195, 206, 217, 224, 237, 243, 248, 275, 282, 284, 340 | Validation query, aggregations, create, findById, save, deleteMany, deleteOne, list queries, student history queries, concept progress aggregation, session report lookup |
| `backend/src/services/sessionService.js` | 40, 45, 57, 89, 97, 102, 186 | `session.save()`, expired-session query, question loading query, active session lookup, session creation, session update |
| `backend/src/services/quizService.js` | 6, 7, 18 | `ObjectId(...)`, `Question.aggregate(...)`, `Quiz.findByIdAndUpdate(...)` |
| `backend/src/services/seedService.js` | 322, 329, 342, 356, 359, 362, 370 | `updateOne(...)`, `countDocuments()`, `find()`, `create(...)`, `insertMany(...)` |
