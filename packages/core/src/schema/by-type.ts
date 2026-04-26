import { z } from 'zod';
import { FieldsSchema, type InputType } from './fields.js';

const ALWAYS = ['original', 'detectedLanguage', 'inputType', 'senses', 'translationZh'] as const;

export const fieldsByType: Record<InputType, string[]> = {
  word: [
    ...ALWAYS,
    'pronunciation', 'examples', 'synonyms', 'antonyms', 'collocations',
    'etymology', 'cultural', 'mnemonic', 'difficulty',
  ],
  phrase: [
    ...ALWAYS,
    'pronunciation', 'examples', 'synonyms', 'antonyms', 'collocations',
    'cultural', 'mnemonic', 'difficulty',
  ],
  sentence: [
    ...ALWAYS,
    'grammar', 'cultural',
  ],
};

export function schemaForInputType(type: InputType): z.ZodTypeAny {
  const allowed = new Set(fieldsByType[type]);
  const shape = FieldsSchema.shape;
  const picked: Record<string, z.ZodTypeAny> = {};
  for (const key of Object.keys(shape)) {
    if (allowed.has(key)) picked[key] = shape[key as keyof typeof shape];
  }
  return z.object(picked);
}
