import mongoose from 'mongoose';
import { Concept } from '../models/Concept.js';
import { Question } from '../models/Question.js';
import { Quiz } from '../models/Quiz.js';
import { QuizSession } from '../models/QuizSession.js';
import { User } from '../models/User.js';
import { recalculateQuizMeta } from '../services/quizService.js';
import { finalizeSession, syncExpiredSessions } from '../services/sessionService.js';
import {
  serializeAdminSessionRow,
  serializeConceptOption,
  serializeQuizDetail,
  serializeQuizSummary,
  serializeReport,
  serializeStudentRow,
} from '../utils/serializers.js';
import { ApiError } from '../utils/apiError.js';

const sanitizeQuizPayload = (payload) => {
  const title = String(payload?.title || '').trim();
  const description = String(payload?.description || '').trim();
  const durationSeconds = Number(payload?.duration_seconds);
  const shuffleQuestions = Boolean(payload?.shuffle_questions);

  if (!title) {
    throw new ApiError(400, 'Quiz title is required');
  }

  if (!Number.isFinite(durationSeconds) || durationSeconds < 60) {
    throw new ApiError(400, 'Duration must be at least 1 minute');
  }

  return {
    title,
    description,
    durationSeconds,
    shuffleQuestions,
  };
};

const sanitizeQuestionPayload = async (payload) => {
  const text = String(payload?.text || '').trim();
  const options = Array.isArray(payload?.options)
    ? payload.options.map((option) => ({
        id: String(option?.id || '').trim(),
        text: String(option?.text || '').trim(),
      }))
    : [];
  const correctOption = String(payload?.correct_option || '').trim();
  const marks = Number(payload?.marks);
  const orderIndex = Number(payload?.order_index || 0);
  const conceptIds = Array.isArray(payload?.conceptIds) ? payload.conceptIds.map(String).filter(Boolean) : [];

  if (!text) {
    throw new ApiError(400, 'Question text is required');
  }

  if (options.length < 2 || options.some((option) => !option.id || !option.text)) {
    throw new ApiError(400, 'Every option must include an id and text');
  }

  const optionIds = new Set(options.map((option) => option.id));
  if (!optionIds.has(correctOption)) {
    throw new ApiError(400, 'Correct option must match one of the options');
  }

  if (!Number.isFinite(marks) || marks < 1) {
    throw new ApiError(400, 'Marks must be at least 1');
  }

  if (conceptIds.length > 0) {
    const concepts = await Concept.find({ _id: { $in: conceptIds } });
    if (concepts.length !== conceptIds.length) {
      throw new ApiError(404, 'One or more concepts not found');
    }
  }

  return {
    text,
    options,
    correctOption,
    marks,
    orderIndex,
    conceptIds,
  };
};

export const listQuizzes = async (_req, res) => {
  const quizzes = await Quiz.aggregate([
    { $sort: { updatedAt: -1 } },
    {
      $lookup: {
        from: 'quizsessions',
        localField: '_id',
        foreignField: 'quizId',
        as: 'sessions',
      },
    },
    {
      $project: {
        title: 1,
        description: 1,
        durationSeconds: 1,
        shuffleQuestions: 1,
        status: 1,
        questionCount: 1,
        totalMarks: 1,
        createdAt: 1,
        updatedAt: 1,
        sessionCount: { $size: '$sessions' },
      },
    },
  ]);

  return res.json(quizzes.map((quiz) => serializeQuizSummary(quiz, quiz.sessionCount)));
};

export const createQuiz = async (req, res) => {
  const payload = sanitizeQuizPayload(req.body);

  const quiz = await Quiz.create({
    ...payload,
    status: 'draft',
    createdBy: req.user.id,
  });

  return res.status(201).json(serializeQuizSummary(quiz));
};

export const updateQuiz = async (req, res) => {
  const quiz = await Quiz.findById(req.params.quizId);
  if (!quiz) {
    throw new ApiError(404, 'Quiz not found');
  }

  const nextStatus = String(req.body?.status || '').trim();
  if (!['draft', 'active', 'closed'].includes(nextStatus)) {
    throw new ApiError(400, 'Invalid quiz status');
  }

  if (nextStatus === 'active' && !quiz.questionCount) {
    throw new ApiError(400, 'Add at least one question before activating a quiz');
  }

  quiz.status = nextStatus;
  await quiz.save();

  return res.json(serializeQuizSummary(quiz));
};

export const deleteQuiz = async (req, res) => {
  const quiz = await Quiz.findById(req.params.quizId);
  if (!quiz) {
    throw new ApiError(404, 'Quiz not found');
  }

  await Promise.all([
    Question.deleteMany({ quizId: quiz.id }),
    QuizSession.deleteMany({ quizId: quiz.id }),
    Quiz.deleteOne({ _id: quiz.id }),
  ]);

  return res.status(204).send();
};

export const getQuizDetail = async (req, res) => {
  const quiz = await Quiz.findById(req.params.quizId);
  if (!quiz) {
    throw new ApiError(404, 'Quiz not found');
  }

  const questions = await Question.find({ quizId: quiz.id })
    .populate('conceptIds')
    .sort({ orderIndex: 1 });

  return res.json(serializeQuizDetail(quiz, questions));
};

export const listQuizSessions = async (req, res) => {
  await syncExpiredSessions({ quizId: req.params.quizId });
  
  const filter = { quizId: req.params.quizId };
  
  const { minScore, maxScore } = req.query;
  if (minScore !== undefined || maxScore !== undefined) {
    filter.score = {};
    if (minScore !== undefined) {
      filter.score.$gte = Number(minScore);
    }
    if (maxScore !== undefined) {
      filter.score.$lte = Number(maxScore);
    }
  }

  const sessions = await QuizSession.find(filter).sort({ startedAt: -1 });
  return res.json(sessions.map(serializeAdminSessionRow));
};

export const addQuestion = async (req, res) => {
  const quiz = await Quiz.findById(req.params.quizId);
  if (!quiz) {
    throw new ApiError(404, 'Quiz not found');
  }

  const payload = await sanitizeQuestionPayload(req.body);
  const question = await Question.create({
    ...payload,
    quizId: quiz.id,
  });

  await recalculateQuizMeta(quiz.id);
  await question.populate('conceptIds');
  return res.status(201).json(question);
};

export const updateQuestion = async (req, res) => {
  const question = await Question.findById(req.params.questionId);
  if (!question) {
    throw new ApiError(404, 'Question not found');
  }

  const payload = await sanitizeQuestionPayload(req.body);
  Object.assign(question, payload);
  await question.save();
  await recalculateQuizMeta(question.quizId);
  await question.populate('conceptIds');
  return res.json(question);
};

export const deleteQuestion = async (req, res) => {
  const question = await Question.findById(req.params.questionId);
  if (!question) {
    throw new ApiError(404, 'Question not found');
  }

  const quizId = question.quizId;
  await question.deleteOne();
  await recalculateQuizMeta(quizId);
  return res.status(204).send();
};

export const listConcepts = async (_req, res) => {
  const concepts = await Concept.find().sort({ category: 1, name: 1 });
  return res.json(concepts.map(serializeConceptOption));
};

export const listStudents = async (_req, res) => {
  const students = await User.aggregate([
    { $match: { role: 'student' } },
    {
      $lookup: {
        from: 'quizsessions',
        localField: '_id',
        foreignField: 'studentId',
        as: 'sessions',
      },
    },
    {
      $project: {
        name: 1,
        email: 1,
        role: 1,
        rollNo: 1,
        createdAt: 1,
        sessionCount: { $size: '$sessions' },
      },
    },
    { $sort: { createdAt: -1 } },
  ]);

  return res.json(students.map((student) => serializeStudentRow(student, student.sessionCount)));
};

export const getStudentHistory = async (req, res) => {
  const student = await User.findOne({ _id: req.params.studentId, role: 'student' });
  if (!student) {
    throw new ApiError(404, 'Student not found');
  }

  await syncExpiredSessions({ studentId: student.id });

  const sessions = await QuizSession.find({ studentId: student.id }).sort({ startedAt: -1 });

  const conceptProgress = await QuizSession.aggregate([
    {
      $match: {
        studentId: new mongoose.Types.ObjectId(String(student.id)),
        status: { $in: ['submitted', 'expired'] },
      },
    },
    { $unwind: '$answers' },
    {
      $match: {
        'answers.concepts': { $exists: true, $not: { $size: 0 } }
      }
    },
    { $unwind: '$answers.concepts' },
    {
      $match: {
        'answers.concepts.id': { $type: 'string' },
        'answers.concepts.name': { $ne: null },
      },
    },
    {
      $group: {
        _id: '$answers.concepts.id',
        conceptName: { $first: '$answers.concepts.name' },
        total: { $sum: 1 },
        correct: { $sum: { $cond: ['$answers.isCorrect', 1, 0] } },
        score: { $sum: '$answers.scoredMarks' },
        total_marks: { $sum: '$answers.marks' },
      },
    },
    { $sort: { conceptName: 1 } },
  ]);

  return res.json({
    id: student.id,
    name: student.name,
    email: student.email,
    roll_no: student.rollNo,
    created_at: student.createdAt,
    sessions: sessions.map((session) => ({
      id: session.id,
      status: session.status,
      score: session.score,
      total_marks: session.totalMarks,
      started_at: session.startedAt,
      submitted_at: session.submittedAt,
      quiz: {
        id: String(session.quizId),
        title: session.quizTitle,
      },
    })),
    conceptProgress,
  });
};

export const getSessionReport = async (req, res) => {
  const session = await QuizSession.findById(req.params.sessionId);
  if (!session) {
    throw new ApiError(404, 'Report not found');
  }

  if (session.status === 'active' && new Date(session.expiresAt) <= new Date()) {
    await finalizeSession(session, 'expired');
  }

  return res.json(serializeReport(session));
};
