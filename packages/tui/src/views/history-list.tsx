import React from 'react';
import { Box, Text } from 'ink';
import type { EntryRow } from '@inspirer/core';

export interface HistoryListProps {
  entries: EntryRow[];
  selectedId: string | null;
}

export function HistoryList({ entries, selectedId }: HistoryListProps): React.ReactElement {
  if (entries.length === 0) {
    return (
      <Box paddingX={1}>
        <Text color="gray" dimColor>暂无历史</Text>
      </Box>
    );
  }
  return (
    <Box flexDirection="column" paddingX={1}>
      {entries.map((e) => {
        const selected = e.id === selectedId;
        const marker = selected ? '▸' : ' ';
        const star = e.isFavorite ? ' ★' : '';
        return (
          <Text key={e.id} bold={selected} color={selected ? 'cyan' : undefined}>
            {marker} {e.input}{star}
          </Text>
        );
      })}
    </Box>
  );
}
