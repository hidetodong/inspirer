import React from 'react';
import { Box, Text } from 'ink';
import type { EntryRow } from '@inspirer/core';

export interface HistoryListProps {
  entries: EntryRow[];
  selectedId: string | null;
  maxRows?: number;
}

function pickWindow(entries: EntryRow[], selectedId: string | null, maxRows: number): {
  items: EntryRow[];
  hiddenAbove: number;
  hiddenBelow: number;
} {
  if (entries.length <= maxRows) {
    return { items: entries, hiddenAbove: 0, hiddenBelow: 0 };
  }
  const idx = Math.max(0, entries.findIndex((e) => e.id === selectedId));
  let start = Math.max(0, idx - Math.floor(maxRows / 2));
  start = Math.min(start, entries.length - maxRows);
  const end = start + maxRows;
  return {
    items: entries.slice(start, end),
    hiddenAbove: start,
    hiddenBelow: entries.length - end,
  };
}

export function HistoryList({ entries, selectedId, maxRows }: HistoryListProps): React.ReactElement {
  if (entries.length === 0) {
    return (
      <Box>
        <Text color="gray" dimColor>暂无历史</Text>
      </Box>
    );
  }

  const cap = maxRows && maxRows > 0 ? maxRows : entries.length;
  // Reserve a row for each indicator if we'd show one.
  const needsAbove = entries.length > cap;
  const needsBelow = entries.length > cap;
  const indicatorRows = (needsAbove ? 1 : 0) + (needsBelow ? 1 : 0);
  const window = pickWindow(entries, selectedId, Math.max(1, cap - indicatorRows));

  return (
    <Box flexDirection="column">
      {window.hiddenAbove > 0 && (
        <Text color="gray" dimColor>  ↑ 上面还有 {window.hiddenAbove} 条</Text>
      )}
      <Box flexDirection="column" marginLeft={2}>
        {window.items.map((e) => {
          const selected = e.id === selectedId;
          const marker = selected ? '▸' : ' ';
          const star = e.isFavorite ? ' ★' : '';
          const langTag = e.forcedLanguage ? ` [${e.forcedLanguage}]` : '';
          return (
            <Text key={e.id} bold={selected} color={selected ? 'cyan' : undefined}>
              {marker} {e.input}{star}{langTag}
            </Text>
          );
        })}
      </Box>
      {window.hiddenBelow > 0 && (
        <Text color="gray" dimColor>  ↓ 下面还有 {window.hiddenBelow} 条</Text>
      )}
    </Box>
  );
}
