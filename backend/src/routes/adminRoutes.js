import { Router } from 'express';
import {
  addQuestion,
  createQuiz,
  deleteQuestion,
  deleteQuiz,
  getQuizDetail,
  getSessionReport,
  getStudentHistory,
  listConcepts,
  listQuizSessions,
  listQuizzes,
  listStudents,
  updateQuestion,
  updateQuiz,
} from '../controllers/adminController.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

export const adminRouter = Router();

adminRouter.use(requireAuth, requireRole('admin'));

adminRouter.get('/quizzes', asyncHandler(listQuizzes));
adminRouter.post('/quizzes', asyncHandler(createQuiz));
adminRouter.get('/quizzes/:quizId', asyncHandler(getQuizDetail));
adminRouter.put('/quizzes/:quizId', asyncHandler(updateQuiz));
adminRouter.delete('/quizzes/:quizId', asyncHandler(deleteQuiz));
adminRouter.get('/quizzes/:quizId/sessions', asyncHandler(listQuizSessions));
adminRouter.post('/quizzes/:quizId/questions', asyncHandler(addQuestion));
adminRouter.put('/questions/:questionId', asyncHandler(updateQuestion));
adminRouter.delete('/questions/:questionId', asyncHandler(deleteQuestion));
adminRouter.get('/concepts', asyncHandler(listConcepts));
adminRouter.get('/students', asyncHandler(listStudents));
adminRouter.get('/students/:studentId/history', asyncHandler(getStudentHistory));
adminRouter.get('/sessions/:sessionId/report', asyncHandler(getSessionReport));
