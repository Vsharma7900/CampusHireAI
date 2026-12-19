import { z } from 'zod';

export const startInterviewSchema = z.object({
  jobRoleId: z
    .string({ required_error: 'jobRoleId is required' })
    .trim()
    .regex(/^[a-fA-F0-9]{24}$/, 'jobRoleId must be a valid MongoDB ObjectId'),
});

export const submitAnswerSchema = z.object({
  answer: z
    .string({ required_error: 'Answer is required' })
    .trim()
    .min(5, 'Answer must be at least 5 characters')
    .max(3000, 'Answer must be at most 3000 characters'),
});

export const llmQuestionSchema = z.object({
  question: z
    .string({ required_error: 'Question must be a string' })
    .trim()
    .min(5, 'Generated question must not be empty'),
});

export const llmEvaluationSchema = z.object({
  score: z.number().min(0).max(10),
  feedback: z
    .string({ required_error: 'Feedback is required' })
    .trim()
    .min(1, 'Feedback must not be empty'),
});
