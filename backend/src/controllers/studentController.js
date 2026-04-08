import { Quiz } from '../models/Quiz.js';
import { QuizSession } from '../models/QuizSession.js';
import { getOrCreateActiveSession, computeRemainingSeconds, finalizeSession, applySessionEvents, syncExpiredSessions } from '../services/sessionService.js';
import { serializeQuizSummary, serializeSessionSummary, serializeSessionSnapshot } from '../utils/serializers.js';
import { ApiError } from '../utils/apiError.js';

const getOwnedSession = async (sessionId, studentId) => {
  const session = await QuizSession.findOne({ _id: sessionId, studentId });
  if (!session) {
    throw new ApiError(404, 'Session not found');
  }
  return session;
};

export const listAvailableQuizzes = async (_req, res) => {
  const quizzes = await Quiz.find({ status: 'active' }).sort({ updatedAt: -1 });
  return res.json(quizzes.map((quiz) => serializeQuizSummary(quiz)));
};

export const listMySessions = async (req, res) => {
  await syncExpiredSessions({ studentId: req.user.id });
  const sessions = await QuizSession.find({ studentId: req.user.id }).sort({ startedAt: -1 });
  return res.json(sessions.map(serializeSessionSummary));
};

export const startSession = async (req, res) => {
  const quizId = String(req.body?.quizId || '');
  if (!quizId) {
    throw new ApiError(400, 'quizId is required');
  }

  const quiz = await Quiz.findById(quizId);
  if (!quiz || quiz.status !== 'active') {
    throw new ApiError(404, 'Quiz is not available');
  }

  if (!quiz.questionCount) {
    throw new ApiError(400, 'This quiz has no questions yet');
  }

  const session = await getOrCreateActiveSession({ quiz, student: req.user });

  return res.status(201).json({
    session: serializeSessionSummary(session),
    questions: serializeSessionSnapshot(session).questions,
    answers: serializeSessionSnapshot(session).answers,
    marked_for_review: serializeSessionSnapshot(session).marked_for_review,
    remaining_seconds: session.remainingSeconds,
  });
};

export const getSessionSnapshot = async (req, res) => {
  const session = await getOwnedSession(req.params.sessionId, req.user.id);

  if (session.status === 'active') {
    session.remainingSeconds = computeRemainingSeconds(session);
    if (session.remainingSeconds <= 0) {
      await finalizeSession(session, 'expired');
    } else {
      await session.save();
    }
  }

  return res.json(serializeSessionSnapshot(session));
};

export const getSessionStatus = async (req, res) => {
  const session = await getOwnedSession(req.params.sessionId, req.user.id);

  if (session.status === 'active') {
    session.remainingSeconds = computeRemainingSeconds(session);
    if (session.remainingSeconds <= 0) {
      await finalizeSession(session, 'expired');
    } else {
      await session.save();
    }
  }

  return res.json({
    status: session.status,
    remaining_seconds: session.remainingSeconds,
  });
};

export const postSessionEvents = async (req, res) => {
  const session = await getOwnedSession(req.params.sessionId, req.user.id);

  if (session.status !== 'active') {
    return res.json({
      status: session.status,
      remaining_seconds: 0,
    });
  }

  const updatedSession = await applySessionEvents(session, Array.isArray(req.body?.events) ? req.body.events : []);

  if (updatedSession.status === 'expired') {
    throw new ApiError(409, 'Quiz time has expired');
  }

  return res.json({
    status: updatedSession.status,
    remaining_seconds: updatedSession.remainingSeconds,
  });
};

export const submitSession = async (req, res) => {
  const session = await getOwnedSession(req.params.sessionId, req.user.id);

  if (session.status === 'submitted' || session.status === 'expired') {
    return res.json({
      status: session.status,
      score: session.score,
      total_marks: session.totalMarks,
    });
  }

  session.remainingSeconds = computeRemainingSeconds(session);
  if (session.remainingSeconds <= 0) {
    await finalizeSession(session, 'expired');
    return res.json({
      status: session.status,
      score: session.score,
      total_marks: session.totalMarks,
    });
  }

  await finalizeSession(session, 'submitted');
  return res.json({
    status: session.status,
    score: session.score,
    total_marks: session.totalMarks,
  });
};

export const getSessionResult = async (req, res) => {
  const session = await getOwnedSession(req.params.sessionId, req.user.id);

  if (session.status === 'active') {
    session.remainingSeconds = computeRemainingSeconds(session);
    if (session.remainingSeconds <= 0) {
      await finalizeSession(session, 'expired');
    } else {
      await session.save();
    }
  }

  return res.json(serializeSessionSummary(session));
};
