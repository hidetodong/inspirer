// packages/tui/tests/history-list.test.tsx
import React from 'react';
import { render } from 'ink-testing-library';
import { describe, it, expect } from 'vitest';
import { HistoryList, groupedEntryOrder } from '../src/views/history-list';
import type { EntryRow } from '@inspirer/core';

function entry(over: Partial<EntryRow>): EntryRow {
  return {
    id: 'x', input: 'x', inputNormalized: 'x', inputType: 'word',
    detectedLanguage: 'en', forcedLanguage: null,
    providerId: 'p', modelId: 'm',
    isFavorite: false, createdAt: 0,
    sourceKind: 'lookup', sourceQuery: null,
    fields: { original: 'x', detectedLanguage: 'en', inputType: 'word', senses: [], translationZh: 'x' },
    ...over,
  };
}

const sampleEntries: EntryRow[] = [
  entry({ id: '1', input: 'hello', isFavorite: true, createdAt: 1 }),
  entry({ id: '2', input: 'world', createdAt: 2 }),
];

describe('HistoryList', () => {
  it('renders all entries under the 查询 group', () => {
    const { lastFrame } = render(<HistoryList entries={sampleEntries} selectedId="1" />);
    const out = lastFrame() ?? '';
    expect(out).toContain('查询');
    expect(out).toContain('hello');
    expect(out).toContain('world');
  });

  it('marks favorite with star', () => {
    const { lastFrame } = render(<HistoryList entries={sampleEntries} selectedId="1" />);
    expect(lastFrame() ?? '').toContain('★');
  });

  it('highlights selected row', () => {
    const { lastFrame } = render(<HistoryList entries={sampleEntries} selectedId="2" />);
    expect(lastFrame() ?? '').toContain('▸ world');
  });

  it('shows empty state when no entries', () => {
    const { lastFrame } = render(<HistoryList entries={[]} selectedId={null} />);
    expect(lastFrame() ?? '').toContain('暂无历史');
  });

  it('renders 地道表达 group with Chinese-query sub-headers', () => {
    const mixed = [
      ...sampleEntries,
      entry({ id: 's1', input: 'You got this!', sourceKind: 'suggest', sourceQuery: '加油', createdAt: 3 }),
      entry({ id: 's2', input: 'Hang in there', sourceKind: 'suggest', sourceQuery: '加油', createdAt: 4 }),
      entry({ id: 's3', input: 'That makes sense', sourceKind: 'suggest', sourceQuery: '言之有理', createdAt: 5 }),
    ];
    const { lastFrame } = render(<HistoryList entries={mixed} selectedId="s1" />);
    const out = lastFrame() ?? '';
    expect(out).toContain('查询');
    expect(out).toContain('地道表达');
    expect(out).toContain('加油');
    expect(out).toContain('言之有理');
    expect(out).toContain('You got this!');
    expect(out).toContain('Hang in there');
    expect(out).toContain('That makes sense');
  });

  it('groupedEntryOrder skips group headers and yields entries in render order', () => {
    const mixed = [
      entry({ id: 'a', input: 'a' }),
      entry({ id: 'b', input: 'b' }),
      entry({ id: 's1', input: 'S1', sourceKind: 'suggest', sourceQuery: 'q1' }),
      entry({ id: 's2', input: 'S2', sourceKind: 'suggest', sourceQuery: 'q2' }),
    ];
    const order = groupedEntryOrder(mixed);
    expect(order.map((e) => e.id)).toEqual(['a', 'b', 's1', 's2']);
  });
});
