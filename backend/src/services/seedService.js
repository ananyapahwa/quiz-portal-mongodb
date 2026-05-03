import bcrypt from 'bcryptjs';
import { Concept } from '../models/Concept.js';
import { Question } from '../models/Question.js';
import { Quiz } from '../models/Quiz.js';
import { User } from '../models/User.js';
import { recalculateQuizMeta } from './quizService.js';

const concepts = [
  {
    name: 'Documents And Collections',
    slug: 'documents-collections',
    category: 'Basics',
    description: 'Document model, BSON, collections, and flexible schema fundamentals.',
  },
  {
    name: 'CRUD Operations',
    slug: 'crud-operations',
    category: 'Basics',
    description: 'Insert, query, update, and delete documents using MongoDB.',
  },
  {
    name: 'Schema Design',
    slug: 'schema-design',
    category: 'Data Modeling',
    description: 'Embedding vs referencing, cardinality, and denormalization tradeoffs.',
  },
  {
    name: 'Query Operators',
    slug: 'query-operators',
    category: 'Querying',
    description: 'Comparison, logical, array, and element operators in queries.',
  },
  {
    name: 'Indexes',
    slug: 'indexes',
    category: 'Performance',
    description: 'Single-field, compound, sparse, unique, and text indexes.',
  },
  {
    name: 'Aggregation Pipeline',
    slug: 'aggregation-pipeline',
    category: 'Analytics',
    description: 'Stages like $match, $group, $project, $lookup, and $sort.',
  },
  {
    name: 'Transactions',
    slug: 'transactions',
    category: 'Consistency',
    description: 'Atomic multi-document operations for replica sets and sharded clusters.',
  },
  {
    name: 'Replication',
    slug: 'replication',
    category: 'Reliability',
    description: 'Replica sets, primary/secondary nodes, and failover behavior.',
  },
  {
    name: 'Sharding',
    slug: 'sharding',
    category: 'Scaling',
    description: 'Horizontal scaling with shard keys and distributed chunks.',
  },
  {
    name: 'Security And Change Streams',
    slug: 'security-change-streams',
    category: 'Advanced',
    description: 'Auth, authorization, field protection, and real-time change notifications.',
  },
];

const quizzes = [
  {
    title: 'MongoDB Foundations',
    description: 'Core MongoDB ideas covering documents, collections, CRUD, and schema design.',
    durationSeconds: 25 * 60,
    shuffleQuestions: false,
    status: 'active',
    questions: [
      {
        text: 'Which statement best describes a MongoDB document?',
        options: [
          { id: 'A', text: 'A fixed-row record stored only in SQL tables' },
          { id: 'B', text: 'A BSON object that stores related data in key-value pairs' },
          { id: 'C', text: 'A CSV entry stored inside a flat file' },
          { id: 'D', text: 'A database user with read and write permissions' },
        ],
        correctOption: 'B',
        marks: 2,
        conceptSlug: 'documents-collections',
      },
      {
        text: 'Which operation creates a new document in a MongoDB collection?',
        options: [
          { id: 'A', text: 'insertOne()' },
          { id: 'B', text: 'find()' },
          { id: 'C', text: 'aggregate()' },
          { id: 'D', text: 'dropIndex()' },
        ],
        correctOption: 'A',
        marks: 1,
        conceptSlug: 'crud-operations',
      },
      {
        text: 'When is embedding usually a better modeling choice than referencing?',
        options: [
          { id: 'A', text: 'When related data is frequently read together and remains reasonably bounded' },
          { id: 'B', text: 'When child data is extremely large and updated independently by many workflows' },
          { id: 'C', text: 'When documents must always live in separate databases' },
          { id: 'D', text: 'When you never query the related data' },
        ],
        correctOption: 'A',
        marks: 2,
        conceptSlug: 'schema-design',
      },
      {
        text: 'Which query finds students whose score is greater than or equal to 80?',
        options: [
          { id: 'A', text: "{ score: { $gte: 80 } }" },
          { id: 'B', text: "{ score: { $contains: 80 } }" },
          { id: 'C', text: "{ score >= 80 }" },
          { id: 'D', text: "{ score: [80, Infinity] }" },
        ],
        correctOption: 'A',
        marks: 2,
        conceptSlug: 'query-operators',
      },
      {
        text: 'Why are indexes important in MongoDB?',
        options: [
          { id: 'A', text: 'They automatically duplicate every collection into memory' },
          { id: 'B', text: 'They make queries and sorts more efficient for indexed patterns' },
          { id: 'C', text: 'They remove the need for schema design completely' },
          { id: 'D', text: 'They encrypt every document field by default' },
        ],
        correctOption: 'B',
        marks: 2,
        conceptSlug: 'indexes',
      },
      {
        text: 'Which field is generated automatically for documents unless you provide one?',
        options: [
          { id: 'A', text: 'collectionId' },
          { id: 'B', text: '_rev' },
          { id: 'C', text: '_id' },
          { id: 'D', text: 'primaryKey' },
        ],
        correctOption: 'C',
        marks: 1,
        conceptSlug: 'documents-collections',
      },
    ],
  },
  {
    title: 'MongoDB Analytics And Performance',
    description: 'Query operators, aggregation, indexes, and analytical thinking in MongoDB.',
    durationSeconds: 30 * 60,
    shuffleQuestions: true,
    status: 'active',
    questions: [
      {
        text: 'Which aggregation stage is typically used first to reduce the number of documents moving through a pipeline?',
        options: [
          { id: 'A', text: '$group' },
          { id: 'B', text: '$match' },
          { id: 'C', text: '$unwind' },
          { id: 'D', text: '$lookup' },
        ],
        correctOption: 'B',
        marks: 2,
        conceptSlug: 'aggregation-pipeline',
      },
      {
        text: 'A compound index on { category: 1, createdAt: -1 } is most helpful when queries commonly filter by category and then sort by createdAt. Why?',
        options: [
          { id: 'A', text: 'Because compound indexes can support that filter-and-sort pattern efficiently' },
          { id: 'B', text: 'Because they force MongoDB to ignore all other indexes' },
          { id: 'C', text: 'Because they store the entire collection twice' },
          { id: 'D', text: 'Because they guarantee every query is O(1)' },
        ],
        correctOption: 'A',
        marks: 2,
        conceptSlug: 'indexes',
      },
      {
        text: 'Which operator is useful when you need to match documents where at least one array element satisfies multiple conditions?',
        options: [
          { id: 'A', text: '$elemMatch' },
          { id: 'B', text: '$slice' },
          { id: 'C', text: '$unset' },
          { id: 'D', text: '$rename' },
        ],
        correctOption: 'A',
        marks: 2,
        conceptSlug: 'query-operators',
      },
      {
        text: 'Which aggregation stage reshapes each document and can compute derived fields?',
        options: [
          { id: 'A', text: '$project' },
          { id: 'B', text: '$skip' },
          { id: 'C', text: '$out' },
          { id: 'D', text: '$merge' },
        ],
        correctOption: 'A',
        marks: 1,
        conceptSlug: 'aggregation-pipeline',
      },
      {
        text: 'What is a practical downside of creating too many indexes on a write-heavy collection?',
        options: [
          { id: 'A', text: 'Writes become more expensive because every index must also be updated' },
          { id: 'B', text: 'The collection becomes read-only' },
          { id: 'C', text: 'MongoDB disables aggregation pipelines' },
          { id: 'D', text: 'Documents can no longer contain arrays' },
        ],
        correctOption: 'A',
        marks: 2,
        conceptSlug: 'indexes',
      },
      {
        text: 'Which stage joins documents from another collection in an aggregation pipeline?',
        options: [
          { id: 'A', text: '$lookup' },
          { id: 'B', text: '$limit' },
          { id: 'C', text: '$count' },
          { id: 'D', text: '$facet' },
        ],
        correctOption: 'A',
        marks: 1,
        conceptSlug: 'aggregation-pipeline',
      },
    ],
  },
  {
    title: 'MongoDB Reliability And Scale',
    description: 'Replication, sharding, transactions, and operational features in MongoDB.',
    durationSeconds: 30 * 60,
    shuffleQuestions: false,
    status: 'draft',
    questions: [
      {
        text: 'What is the main purpose of a replica set in MongoDB?',
        options: [
          { id: 'A', text: 'To horizontally partition data across many shards' },
          { id: 'B', text: 'To provide redundancy and automatic failover' },
          { id: 'C', text: 'To compress documents before storage' },
          { id: 'D', text: 'To replace indexes with cached queries' },
        ],
        correctOption: 'B',
        marks: 2,
        conceptSlug: 'replication',
      },
      {
        text: 'Why are transactions useful?',
        options: [
          { id: 'A', text: 'They let multiple related writes succeed or fail together' },
          { id: 'B', text: 'They make every query faster automatically' },
          { id: 'C', text: 'They remove the need for indexes' },
          { id: 'D', text: 'They only work for reads' },
        ],
        correctOption: 'A',
        marks: 2,
        conceptSlug: 'transactions',
      },
      {
        text: 'What is a shard key responsible for?',
        options: [
          { id: 'A', text: 'Encrypting documents before replication' },
          { id: 'B', text: 'Determining how data is distributed across shards' },
          { id: 'C', text: 'Authenticating database users' },
          { id: 'D', text: 'Creating change stream events' },
        ],
        correctOption: 'B',
        marks: 2,
        conceptSlug: 'sharding',
      },
      {
        text: 'Which feature lets an application react to inserts, updates, and deletes in near real time?',
        options: [
          { id: 'A', text: 'Capped collections' },
          { id: 'B', text: 'Text indexes' },
          { id: 'C', text: 'Change streams' },
          { id: 'D', text: 'MapReduce' },
        ],
        correctOption: 'C',
        marks: 1,
        conceptSlug: 'security-change-streams',
      },
      {
        text: 'In a replica set, which node accepts writes under normal circumstances?',
        options: [
          { id: 'A', text: 'The primary' },
          { id: 'B', text: 'Any secondary' },
          { id: 'C', text: 'The arbiter' },
          { id: 'D', text: 'All members equally' },
        ],
        correctOption: 'A',
        marks: 1,
        conceptSlug: 'replication',
      },
      {
        text: 'What is a common security best practice for MongoDB deployments?',
        options: [
          { id: 'A', text: 'Disable authentication in production to reduce latency' },
          { id: 'B', text: 'Grant every app full admin access' },
          { id: 'C', text: 'Enable authentication and apply least-privilege roles' },
          { id: 'D', text: 'Expose the database port publicly to simplify debugging' },
        ],
        correctOption: 'C',
        marks: 2,
        conceptSlug: 'security-change-streams',
      },
    ],
  },
];

const hashPassword = (password) => bcrypt.hash(password, 10);

export const seedDatabase = async () => {
  await Promise.all(
    concepts.map((concept) =>
      Concept.updateOne({ slug: concept.slug }, { $set: concept }, { upsert: true }),
    ),
  );

  const adminPasswordHash = await hashPassword('Admin@123');
  const studentPasswordHash = await hashPassword('Student@123');

  await User.updateOne(
    { email: 'admin@quizportal.dev' },
    {
      $set: {
        name: 'Quiz Portal Admin',
        email: 'admin@quizportal.dev',
        passwordHash: adminPasswordHash,
        role: 'admin',
      },
    },
    { upsert: true },
  );

  await User.updateOne(
    { email: 'student@quizportal.dev' },
    {
      $set: {
        name: 'Demo Student',
        email: 'student@quizportal.dev',
        passwordHash: studentPasswordHash,
        role: 'student',
        rollNo: 'STD-DEMO-001',
      },
    },
    { upsert: true },
  );

  const quizCount = await Quiz.countDocuments();
  if (quizCount > 0) return;

  const conceptMap = new Map((await Concept.find()).map((concept) => [concept.slug, concept]));

  for (const quizSeed of quizzes) {
    const quiz = await Quiz.create({
      title: quizSeed.title,
      description: quizSeed.description,
      durationSeconds: quizSeed.durationSeconds,
      shuffleQuestions: quizSeed.shuffleQuestions,
      status: quizSeed.status,
    });

    await Question.insertMany(
      quizSeed.questions.map((question, index) => ({
        quizId: quiz.id,
        text: question.text,
        options: question.options,
        correctOption: question.correctOption,
        marks: question.marks,
        orderIndex: index,
        conceptIds: conceptMap.has(question.conceptSlug) ? [conceptMap.get(question.conceptSlug).id] : [],
      })),
    );

    await recalculateQuizMeta(quiz.id);
  }
};
