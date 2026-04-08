import { Question } from '../models/Question.js';
import { QuizSession } from '../models/QuizSession.js';

const allowedEvents = new Set(['focus', 'revisit', 'blur', 'answer_changed']);

const shuffle = (items) => {
  const next = [...items];
  for (let index = next.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [next[index], next[randomIndex]] = [next[randomIndex], next[index]];
  }
  return next;
};

export const computeRemainingSeconds = (session, now = new Date()) => {
  if (session.status !== 'active') return session.remainingSeconds || 0;
  const remaining = Math.ceil((new Date(session.expiresAt).getTime() - now.getTime()) / 1000);
  return Math.max(0, remaining);
};

export const finalizeSession = async (session, status = 'submitted') => {
  let score = 0;

  session.answers = session.answers.map((answer) => {
    const isCorrect = Boolean(answer.answer) && answer.answer === answer.correctOption;
    const scoredMarks = isCorrect ? answer.marks : 0;
    score += scoredMarks;

    return {
      ...(typeof answer.toObject === 'function' ? answer.toObject() : answer),
      isCorrect,
      scoredMarks,
    };
  });

  session.status = status;
  session.submittedAt = new Date();
  session.remainingSeconds = 0;
  session.score = score;
  await session.save();
  return session;
};

export const syncExpiredSessions = async (filter = {}) => {
  const expiredSessions = await QuizSession.find({
    ...filter,
    status: 'active',
    expiresAt: { $lte: new Date() },
  });

  for (const session of expiredSessions) {
    await finalizeSession(session, 'expired');
  }
};

export const buildSessionQuestions = async (quiz) => {
  const questions = await Question.find({ quizId: quiz.id })
    .populate('conceptId')
    .sort({ orderIndex: 1 });

  const orderedQuestions = quiz.shuffleQuestions ? shuffle(questions) : questions;

  return orderedQuestions.map((question, index) => ({
    questionId: question.id,
    questionText: question.text,
    options: question.options.map((option) => ({ id: option.id, text: option.text })),
    correctOption: question.correctOption,
    marks: question.marks,
    orderIndex: index,
    concept: question.conceptId
      ? {
          id: question.conceptId.id,
          name: question.conceptId.name,
          slug: question.conceptId.slug,
        }
      : { id: null, name: null, slug: null },
    answer: null,
    isCorrect: false,
    scoredMarks: 0,
    timeSpentMs: 0,
    changeCount: 0,
    visitCount: 0,
    markedForReview: false,
    lastAnsweredAt: null,
  }));
};

export const getOrCreateActiveSession = async ({ quiz, student }) => {
  await syncExpiredSessions({ quizId: quiz.id, studentId: student.id });

  const activeSession = await QuizSession.findOne({
    quizId: quiz.id,
    studentId: student.id,
    status: 'active',
  }).sort({ startedAt: -1 });

  if (activeSession) {
    activeSession.remainingSeconds = computeRemainingSeconds(activeSession);
    await activeSession.save();
    return activeSession;
  }

  const answers = await buildSessionQuestions(quiz);
  const session = await QuizSession.create({
    quizId: quiz.id,
    quizTitle: quiz.title,
    studentId: student.id,
    studentName: student.name,
    studentEmail: student.email,
    studentRollNo: student.rollNo || null,
    status: 'active',
    startedAt: new Date(),
    expiresAt: new Date(Date.now() + quiz.durationSeconds * 1000),
    durationSeconds: quiz.durationSeconds,
    remainingSeconds: quiz.durationSeconds,
    totalMarks: quiz.totalMarks,
    answers,
  });

  return session;
};

export const applySessionEvents = async (session, rawEvents = []) => {
  const answersByQuestionId = new Map(session.answers.map((answer) => [answer.questionId, answer]));

  for (const rawEvent of rawEvents) {
    if (!rawEvent?.question_id || !allowedEvents.has(rawEvent.event_type)) continue;

    const answer = answersByQuestionId.get(String(rawEvent.question_id));
    if (!answer) continue;

    const payload = rawEvent.payload && typeof rawEvent.payload === 'object' ? rawEvent.payload : {};

    if (typeof payload.marked_for_review === 'boolean') {
      answer.markedForReview = payload.marked_for_review;
    }

    if (rawEvent.event_type === 'focus' || rawEvent.event_type === 'revisit') {
      const visitCount = Number(payload.visit_count);
      if (Number.isFinite(visitCount) && visitCount > 0) {
        answer.visitCount = Math.max(answer.visitCount, visitCount);
      } else {
        answer.visitCount += 1;
      }
    }

    if (rawEvent.event_type === 'blur') {
      const addedTimeMs = Number(payload.added_time_ms);
      if (Number.isFinite(addedTimeMs) && addedTimeMs > 0) {
        answer.timeSpentMs += Math.max(0, Math.min(addedTimeMs, session.durationSeconds * 1000));
      }
    }

    if (rawEvent.event_type === 'answer_changed') {
      const nextAnswer = payload.answer ? String(payload.answer) : null;
      const isValidAnswer = nextAnswer
        ? answer.options.some((option) => option.id === nextAnswer)
        : false;

      if (isValidAnswer) {
        answer.answer = nextAnswer;
        answer.lastAnsweredAt = rawEvent.client_ts ? new Date(rawEvent.client_ts) : new Date();
      }

      const changeCount = Number(payload.change_count);
      if (Number.isFinite(changeCount) && changeCount >= 0) {
        answer.changeCount = Math.max(answer.changeCount, changeCount);
      } else {
        answer.changeCount += 1;
      }
    }

    session.events.push({
      questionId: answer.questionId,
      eventType: rawEvent.event_type,
      payload,
      clientTs: Number.isFinite(Number(rawEvent.client_ts)) ? Number(rawEvent.client_ts) : null,
      createdAt: new Date(),
    });
  }

  session.remainingSeconds = computeRemainingSeconds(session);

  if (session.remainingSeconds <= 0) {
    return finalizeSession(session, 'expired');
  }

  await session.save();
  return session;
};
