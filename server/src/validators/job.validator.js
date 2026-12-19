import { z } from 'zod';

export const createJobSchema = z.object({
  title: z
    .string({ required_error: 'Job title is required' })
    .trim()
    .min(2, 'Job title must be at least 2 characters')
    .max(120, 'Job title must be at most 120 characters'),
  company: z
    .string({ required_error: 'Company name is required' })
    .trim()
    .min(2, 'Company name must be at least 2 characters')
    .max(120, 'Company name must be at most 120 characters'),
  description: z
    .string({ required_error: 'Job description is required' })
    .trim()
    .min(10, 'Job description must be at least 10 characters')
    .max(5000, 'Job description must be at most 5000 characters'),
  requiredSkills: z
    .array(z.string().trim().min(1, 'Skill cannot be empty'), {
      required_error: 'requiredSkills must be an array of skills',
    })
    .min(1, 'At least one required skill must be provided')
    .max(30, 'At most 30 required skills are allowed'),
});

export const updateJobSchema = createJobSchema
  .extend({
    isActive: z.boolean(),
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const jobQuerySchema = z.object({
  page: z.coerce.number().int().min(1, 'page must be >= 1').default(1),
  limit: z.coerce
    .number()
    .int()
    .min(1, 'limit must be >= 1')
    .max(50, 'limit must be <= 50')
    .default(10),
  search: z.string().trim().max(100, 'search query is too long').default(''),
  sortBy: z
    .enum([
      'newest',
      'oldest',
      'title_asc',
      'company_asc',
      'createdAt',
      '-createdAt',
      'title',
      '-title',
      'company',
      '-company',
    ])
    .default('newest'),
});
