import { describe, it, expect } from 'vitest';
import { FieldsSchema } from '../src/schema/fields';

describe('FieldsSchema', () => {
  it('accepts a minimal valid object', () => {
    const result = FieldsSchema.safeParse({
      original: 'hello',
      detectedLanguage: 'en',
      inputType: 'word',
      senses: [{ definitionZh: '你好' }],
      translationZh: '你好',
    });
    expect(result.success).toBe(true);
  });

  it('rejects an object missing required senses', () => {
    const result = FieldsSchema.safeParse({
      original: 'hello',
      detectedLanguage: 'en',
      inputType: 'word',
      translationZh: '你好',
    });
    expect(result.success).toBe(false);
  });

  it('accepts all optional fields together', () => {
    const result = FieldsSchema.safeParse({
      original: 'hello',
      detectedLanguage: 'en',
      inputType: 'word',
      pronunciation: { ipa: '/həˈləʊ/' },
      senses: [{ pos: 'int.', definitionZh: '你好' }],
      translationZh: '你好',
      examples: [{ text: 'Hello!', zh: '你好！' }],
      synonyms: ['hi'],
      antonyms: ['goodbye'],
      collocations: ['say hello'],
      etymology: 'OE',
      cultural: 'casual greeting',
      mnemonic: 'h-e-l-l-o',
      difficulty: 'CET4',
    });
    expect(result.success).toBe(true);
  });
});
