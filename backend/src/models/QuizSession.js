import mongoose from 'mongoose';

const optionSnapshotSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    text: { type: String, required: true },
  },
  { _id: false },
);

const answerSchema = new mongoose.Schema(
  {
    questionId: { type: String, required: true },
    questionText: { type: String, required: true },
    options: { type: [optionSnapshotSchema], required: true },
    correctOption: { type: String, required: true },
    marks: { type: Number, required: true },
    orderIndex: { type: Number, required: true },
    concepts: [
      {
        id: { type: String, default: null },
        name: { type: String, default: null },
        slug: { type: String, default: null },
      },
    ],
    answer: { type: String, default: null },
    isCorrect: { type: Boolean, default: false },
    scoredMarks: { type: Number, default: 0 },
    timeSpentMs: { type: Number, default: 0 },
    changeCount: { type: Number, default: 0 },
    visitCount: { type: Number, default: 0 },
    markedForReview: { type: Boolean, default: false },
    lastAnsweredAt: { type: Date, default: null },
  },
  { _id: false },
);

const eventSchema = new mongoose.Schema(
  {
    questionId: { type: String, required: true },
    eventType: { type: String, required: true },
    payload: { type: mongoose.Schema.Types.Mixed, default: {} },
    clientTs: { type: Number, default: null },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true },
);

const quizSessionSchema = new mongoose.Schema(
  {
    quizId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quiz',
      required: true,
      index: true,
    },
    quizTitle: {
      type: String,
      required: true,
      trim: true,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    studentName: {
      type: String,
      required: true,
      trim: true,
    },
    studentEmail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    studentRollNo: {
      type: String,
      default: null,
    },
    status: {
      type: String,
      enum: ['active', 'submitted', 'expired'],
      default: 'active',
      index: true,
    },
    startedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    submittedAt: {
      type: Date,
      default: null,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: true,
    },
    durationSeconds: {
      type: Number,
      required: true,
    },
    remainingSeconds: {
      type: Number,
      required: true,
    },
    totalMarks: {
      type: Number,
      default: 0,
    },
    score: {
      type: Number,
      default: null,
    },
    answers: {
      type: [answerSchema],
      default: [],
    },
    events: {
      type: [eventSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  },
);

quizSessionSchema.index({ studentId: 1, status: 1, startedAt: -1 });
quizSessionSchema.index({ quizId: 1, status: 1, startedAt: -1 });

export const QuizSession = mongoose.model('QuizSession', quizSessionSchema);
