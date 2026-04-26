import React from 'react';
import { Box, Text } from 'ink';
import type { EntryRow } from '@hidetoxic/inspirer-core';

export interface HistoryListProps {
  entries: EntryRow[];
  selectedId: string | null;
  maxRows?: number;
  collapsedQueries?: ReadonlySet<string>;
}

type Line =
  | { kind: 'group-header'; label: string }
  | { kind: 'sub-header'; query: string; count: number; collapsed: boolean }
  | { kind: 'entry'; e: EntryRow };

const EMPTY_SET: ReadonlySet<string> = new Set();

function buildLines(entries: EntryRow[], collapsed: ReadonlySet<string>): Line[] {
  const lookup = entries.filter((e) => e.sourceKind === 'lookup');
  const suggest = entries.filter((e) => e.sourceKind === 'suggest');
  const lines: Line[] = [];

  if (lookup.length > 0) {
    lines.push({ kind: 'group-header', label: '查询' });
    for (const e of lookup) lines.push({ kind: 'entry', e });
  }

  if (suggest.length > 0) {
    lines.push({ kind: 'group-header', label: '地道表达' });
    const byQuery = new Map<string, EntryRow[]>();
    for (const e of suggest) {
      const k = e.sourceQuery ?? '(无原文)';
      const arr = byQuery.get(k) ?? [];
      arr.push(e);
      byQuery.set(k, arr);
    }
    for (const [q, es] of byQuery) {
      const isCollapsed = collapsed.has(q);
      lines.push({ kind: 'sub-header', query: q, count: es.length, collapsed: isCollapsed });
      if (!isCollapsed) {
        for (const e of es) lines.push({ kind: 'entry', e });
      }
    }
  }

  return lines;
}

/** Entries in the same order they appear in the rendered list — used for j/k navigation. */
export function groupedEntryOrder(
  entries: EntryRow[],
  collapsed: ReadonlySet<string> = EMPTY_SET,
): EntryRow[] {
  return buildLines(entries, collapsed)
    .filter((l): l is Extract<Line, { kind: 'entry' }> => l.kind === 'entry')
    .map((l) => l.e);
}

function pickWindow(lines: Line[], selectedId: string | null, maxRows: number): {
  items: Line[];
  hiddenAbove: number;
  hiddenBelow: number;
} {
  if (lines.length <= maxRows) {
    return { items: lines, hiddenAbove: 0, hiddenBelow: 0 };
  }
  let idx = lines.findIndex((l) => l.kind === 'entry' && l.e.id === selectedId);
  if (idx === -1) idx = 0;
  let start = Math.max(0, idx - Math.floor(maxRows / 2));
  start = Math.min(start, lines.length - maxRows);
  const end = start + maxRows;
  return {
    items: lines.slice(start, end),
    hiddenAbove: start,
    hiddenBelow: lines.length - end,
  };
}

export function HistoryList({
  entries, selectedId, maxRows, collapsedQueries,
}: HistoryListProps): React.ReactElement {
  if (entries.length === 0) {
    return (
      <Box>
        <Text color="gray" dimColor>暂无历史</Text>
      </Box>
    );
  }

  const collapsed = collapsedQueries ?? EMPTY_SET;
  const lines = buildLines(entries, collapsed);
  const cap = maxRows && maxRows > 0 ? maxRows : lines.length;
  const needsAbove = lines.length > cap;
  const needsBelow = lines.length > cap;
  const indicatorRows = (needsAbove ? 1 : 0) + (needsBelow ? 1 : 0);
  const window = pickWindow(lines, selectedId, Math.max(1, cap - indicatorRows));

  return (
    <Box flexDirection="column">
      {window.hiddenAbove > 0 && (
        <Text color="gray" dimColor>  ↑ 上面还有 {window.hiddenAbove} 条</Text>
      )}
      {window.items.map((l, i) => {
        if (l.kind === 'group-header') {
          return (
            <Text key={`g-${i}`} color="cyan" bold>{l.label}</Text>
          );
        }
        if (l.kind === 'sub-header') {
          const arrow = l.collapsed ? '▶' : '▼';
          return (
            <Text key={`s-${i}-${l.query}`} color="magenta">
              <Text dimColor>  {arrow} </Text>{l.query}
              <Text dimColor>  ({l.count})</Text>
            </Text>
          );
        }
        const e = l.e;
        const selected = e.id === selectedId;
        const marker = selected ? '▸' : ' ';
        const star = e.isFavorite ? ' ★' : '';
        const langTag = e.forcedLanguage ? ` [${e.forcedLanguage}]` : '';
        const indent = e.sourceKind === 'suggest' ? '    ' : '  ';
        return (
          <Text key={e.id} bold={selected} color={selected ? 'cyan' : undefined}>
            {indent}{marker} {e.input}{star}{langTag}
          </Text>
        );
      })}
      {window.hiddenBelow > 0 && (
        <Text color="gray" dimColor>  ↓ 下面还有 {window.hiddenBelow} 条</Text>
      )}
    </Box>
  );
}
