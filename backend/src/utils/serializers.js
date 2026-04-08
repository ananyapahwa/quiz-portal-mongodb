const idOf = (value) => String(value?._id || value?.id || value || '');

export const serializeUser = (user) => ({
  id: idOf(user),
  name: user.name,
  email: user.email,
  role: user.role,
  roll_no: user.rollNo || undefined,
  created_at: user.createdAt,
});

export const serializeQuizSummary = (quiz, sessionCount = 0) => ({
  id: idOf(quiz),
  title: quiz.title,
  description: quiz.description,
  duration_seconds: quiz.durationSeconds,
  shuffle_questions: quiz.shuffleQuestions,
  status: quiz.status,
  total_marks: quiz.totalMarks,
  created_at: quiz.createdAt,
  updated_at: quiz.updatedAt,
  _count: {
    questions: quiz.questionCount || 0,
    sessions: sessionCount,
  },
});

export const serializeQuestionForAdmin = (question) => ({
  id: idOf(question),
  text: question.text,
  options: question.options,
  correct_option: question.correctOption,
  marks: question.marks,
  order_index: question.orderIndex,
  concept: question.conceptId
    ? {
        id: idOf(question.conceptId),
        name: question.conceptId.name,
        slug: question.conceptId.slug,
      }
    : null,
});

export const serializeQuizDetail = (quiz, questions) => ({
  ...serializeQuizSummary(quiz),
  questions: questions
    .slice()
    .sort((left, right) => left.orderIndex - right.orderIndex)
    .map(serializeQuestionForAdmin),
});

export const serializeConceptOption = (concept) => ({
  concept_id: idOf(concept),
  concept_name: concept.name,
  category: concept.category,
});

export const serializeQuestionForStudent = (answer) => ({
  id: answer.questionId,
  question_id: answer.questionId,
  text: answer.questionText,
  stem: answer.questionText,
  options: answer.options,
  marks: answer.marks,
  order_index: answer.orderIndex,
});

export const serializeSessionSummary = (session) => ({
  id: idOf(session),
  status: session.status,
  score: session.score,
  total_marks: session.totalMarks,
  started_at: session.startedAt,
  submitted_at: session.submittedAt,
  remaining_seconds: session.remainingSeconds,
  quiz: {
    id: idOf(session.quizId),
    title: session.quizTitle,
  },
});

export const serializeSessionSnapshot = (session) => ({
  session: serializeSessionSummary(session),
  status: session.status,
  remaining_seconds: session.remainingSeconds,
  questions: session.answers
    .slice()
    .sort((left, right) => left.orderIndex - right.orderIndex)
    .map(serializeQuestionForStudent),
  answers: session.answers.reduce((acc, answer) => {
    if (answer.answer) acc[answer.questionId] = answer.answer;
    return acc;
  }, {}),
  marked_for_review: session.answers.reduce((acc, answer) => {
    if (answer.markedForReview) acc[answer.questionId] = true;
    return acc;
  }, {}),
});

export const serializeAdminSessionRow = (session) => ({
  id: idOf(session),
  status: session.status,
  score: session.score,
  total_marks: session.totalMarks,
  started_at: session.startedAt,
  submitted_at: session.submittedAt,
  student: {
    id: idOf(session.studentId),
    name: session.studentName,
    email: session.studentEmail,
    roll_no: session.studentRollNo,
  },
});

export const serializeStudentRow = (student, sessionCount = 0) => ({
  id: idOf(student),
  name: student.name,
  email: student.email,
  role: student.role,
  roll_no: student.rollNo,
  created_at: student.createdAt,
  _count: {
    sessions: sessionCount,
  },
});

export const serializeReport = (session) => ({
  id: idOf(session),
  status: session.status,
  score: session.score,
  total_marks: session.totalMarks,
  submitted_at: session.submittedAt,
  quiz: {
    id: idOf(session.quizId),
    title: session.quizTitle,
  },
  student: {
    id: idOf(session.studentId),
    name: session.studentName,
    email: session.studentEmail,
    roll_no: session.studentRollNo,
  },
  answers: session.answers
    .slice()
    .sort((left, right) => left.orderIndex - right.orderIndex)
    .map((answer) => ({
      question_id: answer.questionId,
      answer: answer.answer,
      is_correct: answer.isCorrect,
      change_count: answer.changeCount,
      time_spent_ms: answer.timeSpentMs,
      marked_for_review: answer.markedForReview,
      question: {
        text: answer.questionText,
        options: answer.options,
        correct_option: answer.correctOption,
      },
    })),
  events: session.events
    .slice()
    .sort((left, right) => new Date(left.createdAt) - new Date(right.createdAt))
    .map((event) => ({
      id: idOf(event),
      question_id: event.questionId,
      event_type: event.eventType,
      payload: event.payload,
      client_ts: event.clientTs,
      created_at: event.createdAt,
    })),
});
