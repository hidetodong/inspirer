import React from 'react';
import { Box, Text } from 'ink';
import TextInput from 'ink-text-input';

export interface InputBarProps {
  value: string;
  onChange: (v: string) => void;
  onSubmit: (v: string) => void;
  focused: boolean;
  loading: boolean;
}

export function InputBar({ value, onChange, onSubmit, focused, loading }: InputBarProps): React.ReactElement {
  return (
    <Box>
      <Text color="cyan">🔍 </Text>
      {focused ? (
        <TextInput value={value} onChange={onChange} onSubmit={onSubmit} placeholder="输入要查询的词/短语/句子，回车查询" />
      ) : (
        <Text color="gray">{value || '按 i 输入查询'}</Text>
      )}
      {loading && <Text color="yellow">  · 查询中…</Text>}
    </Box>
  );
}
