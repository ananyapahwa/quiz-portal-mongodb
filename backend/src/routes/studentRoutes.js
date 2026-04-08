import { Router } from 'express';
import {
  getSessionResult,
  getSessionSnapshot,
  getSessionStatus,
  listAvailableQuizzes,
  listMySessions,
  postSessionEvents,
  startSession,
  submitSession,
} from '../controllers/studentController.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

export const studentRouter = Router();

studentRouter.use(requireAuth, requireRole('student'));

studentRouter.get('/quizzes', asyncHandler(listAvailableQuizzes));
studentRouter.get('/my-sessions', asyncHandler(listMySessions));
studentRouter.post('/sessions', asyncHandler(startSession));
studentRouter.get('/sessions/:sessionId', asyncHandler(getSessionSnapshot));
studentRouter.get('/sessions/:sessionId/status', asyncHandler(getSessionStatus));
studentRouter.get('/sessions/:sessionId/result', asyncHandler(getSessionResult));
studentRouter.post('/sessions/:sessionId/events', asyncHandler(postSessionEvents));
studentRouter.post('/sessions/:sessionId/submit', asyncHandler(submitSession));
