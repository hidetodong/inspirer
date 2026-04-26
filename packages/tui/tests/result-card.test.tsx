import React from 'react';
import { render } from 'ink-testing-library';
import { describe, it, expect } from 'vitest';
import { ResultCard } from '../src/components/result-card';
import type { LookupResult } from '@hidetoxic/inspirer-core';

const sample: LookupResult = {
  id: 'id1',
  input: 'hello',
  inputType: 'word',
  detectedLanguage: 'en',
  forcedLanguage: null,
  fields: {
    original: 'hello',
    detectedLanguage: 'en',
    inputType: 'word',
    pronunciation: { ipa: '/həˈləʊ/' },
    senses: [{ pos: 'int.', definitionZh: '你好' }],
    translationZh: '你好',
    examples: [{ text: 'Hello!', zh: '你好！' }],
  },
  meta: { provider: 'anthropic', model: 'claude-opus-4-7', createdAt: 0, cached: true },
  sourceKind: 'lookup',
  sourceQuery: null,
};

describe('ResultCard', () => {
  it('renders header with input + pronunciation; type/lang in zh footer', () => {
    const { lastFrame } = render(
      <ResultCard result={sample} displayFields={['pronunciation','senses','translationZh','examples']} />
    );
    const out = lastFrame() ?? '';
    expect(out).toContain('hello');
    expect(out).toContain('/həˈləʊ/');
    expect(out).toContain('单词');
    expect(out).toContain('英语');
  });

  it('renders senses and examples sections', () => {
    const { lastFrame } = render(
      <ResultCard result={sample} displayFields={['senses','examples']} />
    );
    const out = lastFrame() ?? '';
    expect(out).toContain('你好');
    expect(out).toContain('Hello!');
    expect(out).toContain('你好！');
  });

  it('hides fields not in displayFields', () => {
    const { lastFrame } = render(
      <ResultCard result={sample} displayFields={['translationZh']} />
    );
    const out = lastFrame() ?? '';
    expect(out).not.toContain('Hello!');
    expect(out).not.toContain('/həˈləʊ/');
  });

  it('shows cached + provider/model footer', () => {
    const { lastFrame } = render(
      <ResultCard result={sample} displayFields={['translationZh']} />
    );
    const out = lastFrame() ?? '';
    expect(out).toContain('cached');
    expect(out).toContain('anthropic');
    expect(out).toContain('claude-opus-4-7');
  });
});
