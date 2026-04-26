import { describe, it, expect } from 'vitest';
import { schemaForInputType, fieldsByType } from '../src/schema/by-type';

describe('schemaForInputType', () => {
  it('word includes pronunciation, etymology, mnemonic', () => {
    expect(fieldsByType.word).toEqual(
      expect.arrayContaining([
        'pronunciation','senses','translationZh','examples',
        'synonyms','antonyms','collocations','etymology',
        'cultural','mnemonic','difficulty',
      ])
    );
  });

  it('sentence excludes pronunciation/etymology/mnemonic but includes grammar', () => {
    expect(fieldsByType.sentence).not.toContain('pronunciation');
    expect(fieldsByType.sentence).not.toContain('etymology');
    expect(fieldsByType.sentence).not.toContain('mnemonic');
    expect(fieldsByType.sentence).toContain('grammar');
  });

  it('phrase includes pronunciation but excludes etymology/grammar', () => {
    expect(fieldsByType.phrase).toContain('pronunciation');
    expect(fieldsByType.phrase).not.toContain('etymology');
    expect(fieldsByType.phrase).not.toContain('grammar');
  });

  it('schemaForInputType("sentence") parses a sentence-shaped object', () => {
    const schema = schemaForInputType('sentence');
    const result = schema.safeParse({
      original: 'How are you?',
      detectedLanguage: 'en',
      inputType: 'sentence',
      senses: [],
      translationZh: '你好吗？',
      grammar: '疑问句',
      cultural: 'casual',
    });
    expect(result.success).toBe(true);
  });
});
