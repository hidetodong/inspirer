// packages/tui/tests/history-list.test.tsx
import React from 'react';
import { render } from 'ink-testing-library';
import { describe, it, expect } from 'vitest';
import { HistoryList } from '../src/views/history-list';
import type { EntryRow } from '@inspirer/core';

const sampleEntries: EntryRow[] = [
  { id: '1', input: 'hello', inputNormalized: 'hello', inputType: 'word', detectedLanguage: 'en', forcedLanguage: null, providerId: 'p', modelId: 'm', isFavorite: true, createdAt: 1, fields: { original: 'hello', detectedLanguage: 'en', inputType: 'word', senses: [], translationZh: '你好' } },
  { id: '2', input: 'world', inputNormalized: 'world', inputType: 'word', detectedLanguage: 'en', forcedLanguage: null, providerId: 'p', modelId: 'm', isFavorite: false, createdAt: 2, fields: { original: 'world', detectedLanguage: 'en', inputType: 'word', senses: [], translationZh: '世界' } },
];

describe('HistoryList', () => {
  it('renders all entries', () => {
    const { lastFrame } = render(
      <HistoryList entries={sampleEntries} selectedId="1" />
    );
    const out = lastFrame() ?? '';
    expect(out).toContain('hello');
    expect(out).toContain('world');
  });

  it('marks favorite with star', () => {
    const { lastFrame } = render(
      <HistoryList entries={sampleEntries} selectedId="1" />
    );
    expect(lastFrame() ?? '').toContain('★');
  });

  it('highlights selected row', () => {
    const { lastFrame } = render(
      <HistoryList entries={sampleEntries} selectedId="2" />
    );
    const out = lastFrame() ?? '';
    expect(out).toContain('▸ world');
  });

  it('shows empty state when no entries', () => {
    const { lastFrame } = render(<HistoryList entries={[]} selectedId={null} />);
    expect(lastFrame() ?? '').toContain('暂无历史');
  });
});
