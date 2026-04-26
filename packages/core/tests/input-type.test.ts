import { describe, it, expect } from 'vitest';
import { detectInputType } from '../src/input-type';

describe('detectInputType', () => {
  it('classifies single word', () => {
    expect(detectInputType('hello')).toBe('word');
    expect(detectInputType('  Serendipity  ')).toBe('word');
  });

  it('classifies short multi-word as phrase', () => {
    expect(detectInputType('break a leg')).toBe('phrase');
    expect(detectInputType('on the fly')).toBe('phrase');
  });

  it('classifies sentence by terminal punctuation', () => {
    expect(detectInputType('Hi.')).toBe('sentence');
    expect(detectInputType('你好。')).toBe('sentence');
    expect(detectInputType('Really?')).toBe('sentence');
  });

  it('classifies long word-count input as sentence', () => {
    expect(detectInputType('a quick brown fox jumps over')).toBe('sentence');
  });
});
