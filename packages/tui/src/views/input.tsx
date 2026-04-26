import React from 'react';
import { Box, Text } from 'ink';
import TextInput from 'ink-text-input';

export interface InputBarProps {
  value: string;
  onChange: (v: string) => void;
  onSubmit: (v: string) => void;
  focused: boolean;
  loading: boolean;
  forcedLanguageLabel: string;
}

export function InputBar({
  value, onChange, onSubmit, focused, loading, forcedLanguageLabel,
}: InputBarProps): React.ReactElement {
  return (
    <Box>
      <Text color="cyan">🔍 </Text>
      {focused ? (
        <TextInput value={value} onChange={onChange} onSubmit={onSubmit} placeholder="输入要查询的词/短语/句子，回车查询" />
      ) : (
        <Text color="gray">{value || '按 i 输入查询'}</Text>
      )}
      {loading && <Text color="yellow">  · 查询中…</Text>}
      <Box flexGrow={1} />
      <Text color="magenta" dimColor>[语:{forcedLanguageLabel}]</Text>
    </Box>
  );
}
