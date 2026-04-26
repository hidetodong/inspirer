import { z } from 'zod';

export const InputTypeSchema = z.enum(['word', 'phrase', 'sentence']);
export type InputType = z.infer<typeof InputTypeSchema>;

export const FieldsSchema = z.object({
  original: z.string(),
  detectedLanguage: z.string(),
  inputType: InputTypeSchema,
  pronunciation: z
    .object({
      ipa: z.string().optional(),
      kana: z.string().optional(),
      romaji: z.string().optional(),
      pinyin: z.string().optional(),
      audioHint: z.string().optional(),
    })
    .optional(),
  senses: z.array(
    z.object({
      pos: z.string().optional(),
      definitionZh: z.string(),
      definitionNative: z.string().optional(),
    })
  ),
  translationZh: z.string(),
  examples: z
    .array(z.object({ text: z.string(), zh: z.string() }))
    .optional(),
  synonyms: z.array(z.string()).optional(),
  antonyms: z.array(z.string()).optional(),
  collocations: z.array(z.string()).optional(),
  etymology: z.string().optional(),
  grammar: z.string().optional(),
  cultural: z.string().optional(),
  mnemonic: z.string().optional(),
  difficulty: z.string().optional(),
});

export type ResultFields = z.infer<typeof FieldsSchema>;
