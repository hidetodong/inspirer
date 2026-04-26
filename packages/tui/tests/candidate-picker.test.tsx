import React from 'react';
import { render } from 'ink-testing-library';
import { describe, it, expect } from 'vitest';
import { CandidatePicker } from '../src/components/candidate-picker';
import type { ExpressionCandidate } from '@hidetoxic/inspirer-core';

const sample: ExpressionCandidate[] = [
  { expression: 'You got this!', inputType: 'sentence', briefZh: '日常鼓励', register: 'casual' },
  { expression: 'Hang in there', inputType: 'phrase', briefZh: '坚持住', register: 'neutral' },
  { expression: 'Keep it up', inputType: 'phrase', briefZh: '保持势头' },
];

describe('CandidatePicker', () => {
  it('renders all candidate expressions', () => {
    const { lastFrame } = render(
      <CandidatePicker
        query="加油"
        targetLanguage="en"
        targetLanguageLabel="英语"
        candidates={sample}
        selectedIndex={0}
      />
    );
    const out = lastFrame() ?? '';
    expect(out).toContain('You got this!');
    expect(out).toContain('Hang in there');
    expect(out).toContain('Keep it up');
  });

  it('shows the query and target language header', () => {
    const { lastFrame } = render(
      <CandidatePicker
        query="加油" targetLanguage="en" targetLanguageLabel="英语"
        candidates={sample} selectedIndex={0}
      />
    );
    const out = lastFrame() ?? '';
    expect(out).toContain('加油');
    expect(out).toContain('英语');
  });

  it('marks the selected candidate with ▸', () => {
    const { lastFrame } = render(
      <CandidatePicker
        query="加油" targetLanguage="en" targetLanguageLabel="英语"
        candidates={sample} selectedIndex={1}
      />
    );
    const out = lastFrame() ?? '';
    expect(out).toContain('▸ [ ] Hang in there');
  });

  it('renders the brief Chinese explanation', () => {
    const { lastFrame } = render(
      <CandidatePicker
        query="加油" targetLanguage="en" targetLanguageLabel="英语"
        candidates={sample} selectedIndex={0}
      />
    );
    const out = lastFrame() ?? '';
    expect(out).toContain('日常鼓励');
  });

  it('shows empty checkboxes when nothing checked', () => {
    const { lastFrame } = render(
      <CandidatePicker
        query="加油" targetLanguage="en" targetLanguageLabel="英语"
        candidates={sample} selectedIndex={0}
        checkedIndices={new Set()}
      />
    );
    const out = lastFrame() ?? '';
    expect(out.match(/\[ \]/g)?.length).toBe(3);
    expect(out).not.toContain('[✓]');
  });

  it('shows checked boxes and a count badge when items are checked', () => {
    const { lastFrame } = render(
      <CandidatePicker
        query="加油" targetLanguage="en" targetLanguageLabel="英语"
        candidates={sample} selectedIndex={1}
        checkedIndices={new Set([0, 2])}
      />
    );
    const out = lastFrame() ?? '';
    expect(out.match(/\[✓\]/g)?.length).toBe(2);
    expect(out).toContain('已选 2');
    expect(out).toContain('查已勾选 2 项');
  });
});
