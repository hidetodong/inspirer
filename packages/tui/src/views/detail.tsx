import React from 'react';
import { Box, Text } from 'ink';
import type { EntryRow, Config } from '@hidetoxic/inspirer-core';
import { ResultCard, type SectionWindow } from '../components/result-card.js';

export interface DetailProps {
  entry: EntryRow | null;
  config: Config;
  sectionWindow?: SectionWindow;
}

export function Detail({ entry, config, sectionWindow }: DetailProps): React.ReactElement {
  if (!entry) {
    return (
      <Box>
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
        forcedLanguage: entry.forcedLanguage,
        fields: entry.fields,
        meta: { provider: entry.providerId, model: entry.modelId, createdAt: entry.createdAt, cached: true },
        sourceKind: entry.sourceKind,
        sourceQuery: entry.sourceQuery,
      }}
      displayFields={config.display.fields}
      sectionWindow={sectionWindow}
    />
  );
}
