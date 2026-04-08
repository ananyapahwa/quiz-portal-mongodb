import mongoose from 'mongoose';
import { Quiz } from '../models/Quiz.js';
import { Question } from '../models/Question.js';

export const recalculateQuizMeta = async (quizId) => {
  const quizObjectId = new mongoose.Types.ObjectId(String(quizId));
  const [stats] = await Question.aggregate([
    { $match: { quizId: quizObjectId } },
    {
      $group: {
        _id: '$quizId',
        questionCount: { $sum: 1 },
        totalMarks: { $sum: '$marks' },
      },
    },
  ]);

  await Quiz.findByIdAndUpdate(quizId, {
    questionCount: stats?.questionCount || 0,
    totalMarks: stats?.totalMarks || 0,
  });
};
