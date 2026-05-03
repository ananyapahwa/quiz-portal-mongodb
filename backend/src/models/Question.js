import mongoose from 'mongoose';

const optionSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      trim: true,
    },
    text: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { _id: false },
);

const questionSchema = new mongoose.Schema(
  {
    quizId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quiz',
      required: true,
      index: true,
    },
    text: {
      type: String,
      required: true,
      trim: true,
    },
    options: {
      type: [optionSchema],
      validate: {
        validator: (value) => Array.isArray(value) && value.length >= 2,
        message: 'At least two options are required',
      },
    },
    correctOption: {
      type: String,
      required: true,
      trim: true,
    },
    marks: {
      type: Number,
      min: 1,
      default: 1,
    },
    orderIndex: {
      type: Number,
      default: 0,
    },
    conceptIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Concept',
      },
    ],
  },
  {
    timestamps: true,
  },
);

questionSchema.index({ quizId: 1, orderIndex: 1 });

export const Question = mongoose.model('Question', questionSchema);
