import React from 'react';
import { Box, Text } from 'ink';
import TextInput from 'ink-text-input';

export type InputMode = 'lookup' | 'translate' | 'search';

export interface InputBarProps {
  value: string;
  onChange: (v: string) => void;
  onSubmit: (v: string) => void;
  focused: boolean;
  loading: boolean;
  mode: InputMode;
  forcedLanguageLabel: string;
  targetLanguageLabel: string;
}

export function InputBar({
  value, onChange, onSubmit, focused, loading,
  mode, forcedLanguageLabel, targetLanguageLabel,
}: InputBarProps): React.ReactElement {
  const isTranslate = mode === 'translate';
  const isSearch = mode === 'search';
  const icon = isTranslate ? '✎' : isSearch ? '/' : '🔍';
  const iconColor = isTranslate ? 'magenta' : isSearch ? 'yellow' : 'cyan';
  const placeholder = isTranslate
    ? `用中文描述要表达的意思，回车看 ${targetLanguageLabel} 候选`
    : isSearch
      ? '实时过滤历史；Enter 应用 · Esc 清空'
      : '输入要查询的词/短语/句子，回车查询';
  const idleHint = isTranslate
    ? '按 e 输入要表达的内容'
    : isSearch
      ? '按 / 过滤历史'
      : '按 i 输入查询';
  const loadingHint = isTranslate ? '  · 生成候选…' : '  · 查询中…';
  const langTagLabel = isTranslate
    ? `译→${targetLanguageLabel}`
    : isSearch
      ? '过滤历史'
      : `语:${forcedLanguageLabel}`;

  return (
    <Box>
      <Text color={iconColor}>{icon} </Text>
      {focused ? (
        <TextInput value={value} onChange={onChange} onSubmit={onSubmit} placeholder={placeholder} />
      ) : (
        <Text color="gray">{value || idleHint}</Text>
      )}
      {loading && <Text color="yellow">{loadingHint}</Text>}
      <Box flexGrow={1} />
      <Text color="magenta" dimColor>[{langTagLabel}]</Text>
    </Box>
  );
}
