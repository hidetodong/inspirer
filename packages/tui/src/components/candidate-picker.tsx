import React from 'react';
import { Box, Text } from 'ink';
import type { ExpressionCandidate } from '@hidetoxic/inspirer-core';

export interface CandidatePickerProps {
  query: string;
  targetLanguage: string;
  targetLanguageLabel: string;
  candidates: ExpressionCandidate[];
  selectedIndex: number;
  checkedIndices?: ReadonlySet<number>;
}

const REGISTER_ZH: Record<string, string> = {
  formal: '正式',
  neutral: '中性',
  casual: '口语',
  slang: '俚语',
  written: '书面',
  spoken: '口语',
};

function registerLabel(reg: string | undefined): string {
  if (!reg) return '';
  return REGISTER_ZH[reg] ?? reg;
}

function inputTypeLabel(t: string): string {
  if (t === 'word') return '单词';
  if (t === 'phrase') return '短语';
  if (t === 'sentence') return '句子';
  return t;
}

export function CandidatePicker({
  query,
  targetLanguage,
  targetLanguageLabel,
  candidates,
  selectedIndex,
  checkedIndices,
}: CandidatePickerProps): React.ReactElement {
  const checkedCount = checkedIndices ? checkedIndices.size : 0;
  return (
    <Box flexDirection="column">
      <Text>
        <Text color="cyan" bold>{query}</Text>
        <Text color="gray" dimColor>  →  </Text>
        <Text color="magenta">{targetLanguageLabel}（{targetLanguage}）</Text>
        {checkedCount > 0 && (
          <Text color="yellow" dimColor>  · 已选 {checkedCount}</Text>
        )}
      </Text>
      <Box flexDirection="column" marginTop={1}>
        {candidates.map((c, i) => {
          const selected = i === selectedIndex;
          const checked = checkedIndices ? checkedIndices.has(i) : false;
          const marker = selected ? '▸' : ' ';
          const checkbox = checked ? '[✓]' : '[ ]';
          const reg = registerLabel(c.register);
          const itype = inputTypeLabel(c.inputType);
          return (
            <Box key={i} flexDirection="column" marginBottom={1}>
              <Text bold={selected} color={selected ? 'cyan' : undefined}>
                {marker} <Text color={checked ? 'green' : 'gray'}>{checkbox}</Text> {c.expression}
                {reg ? <Text color="yellow" dimColor>  [{reg}]</Text> : null}
                <Text color="gray" dimColor>  · {itype}</Text>
              </Text>
              <Text color="green" dimColor>        {c.briefZh}</Text>
              {c.notes && (
                <Text color="gray" dimColor>        {c.notes}</Text>
              )}
            </Box>
          );
        })}
      </Box>
      <Box marginTop={1}>
        <Text color="gray" dimColor>
          ↑↓/jk 移动 · 空格 勾选 · ⏎ 查{checkedCount > 0 ? `已勾选 ${checkedCount} 项` : '当前项'}并加入历史 · Esc 取消
        </Text>
      </Box>
    </Box>
  );
}
