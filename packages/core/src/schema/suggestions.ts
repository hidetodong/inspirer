import { z } from 'zod';
import { InputTypeSchema } from './fields.js';

export const ExpressionRegisterSchema = z.enum([
  'formal',
  'neutral',
  'casual',
  'slang',
  'written',
  'spoken',
]);
export type ExpressionRegister = z.infer<typeof ExpressionRegisterSchema>;

export const ExpressionCandidateSchema = z.object({
  expression: z.string(),
  inputType: InputTypeSchema,
  briefZh: z.string(),
  register: ExpressionRegisterSchema.optional(),
  notes: z.string().optional(),
});
export type ExpressionCandidate = z.infer<typeof ExpressionCandidateSchema>;

export const ExpressionSuggestionsSchema = z.object({
  query: z.string(),
  sourceLanguage: z.string(),
  targetLanguage: z.string(),
  candidates: z.array(ExpressionCandidateSchema).min(1).max(8),
});
export type ExpressionSuggestions = z.infer<typeof ExpressionSuggestionsSchema>;
