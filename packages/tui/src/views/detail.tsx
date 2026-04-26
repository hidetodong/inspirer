import React from 'react';
import { Box, Text } from 'ink';
import type { EntryRow, Config } from '@inspirer/core';
import { ResultCard } from '../components/result-card.js';

export interface DetailProps {
  entry: EntryRow | null;
  config: Config;
}

export function Detail({ entry, config }: DetailProps): React.ReactElement {
  if (!entry) {
    return (
      <Box paddingX={1}>
        <Text color="gray" dimColor>← 选择左侧条目以查看详情</Text>
      </Box>
    );
  }
  return (
    <ResultCard
      result={{
        id: entry.id,
        input: entry.input,
        inputType: entry.inputType,
        detectedLanguage: entry.detectedLanguage ?? '',
        fields: entry.fields,
        meta: { provider: entry.providerId, model: entry.modelId, createdAt: entry.createdAt, cached: true },
      }}
      displayFields={config.display.fields}
    />
  );
}
