import React from 'react';
import { Box, Text } from 'ink';
import TextInput from 'ink-text-input';

export interface SearchOverlayProps {
  value: string;
  onChange: (v: string) => void;
  onSubmit: (v: string) => void;
  resultCount: number;
  /** Total terminal rows. */
  rows: number;
  /** Total terminal cols. */
  cols: number;
}

const MAX_BOX_WIDTH = 60;
const MIN_BOX_WIDTH = 30;

/**
 * Full-screen opaque backdrop. Each row is `cols` spaces, so when this is
 * painted before the modal it overwrites everything underneath the overlay.
 */
function Backdrop({ rows, cols }: { rows: number; cols: number }): React.ReactElement {
  const blankRow = ' '.repeat(cols);
  return (
    <Box
      position="absolute"
      width={cols}
      height={rows}
      flexDirection="column"
    >
      {Array.from({ length: rows }, (_, i) => (
        <Text key={i}>{blankRow}</Text>
      ))}
    </Box>
  );
}

export function SearchOverlay({
  value, onChange, onSubmit, resultCount, rows, cols,
}: SearchOverlayProps): React.ReactElement {
  const width = Math.max(MIN_BOX_WIDTH, Math.min(MAX_BOX_WIDTH, cols - 4));
  const title = value.length > 0
    ? `过滤历史   ${resultCount} 条命中`
    : '过滤历史';

  return (
    <>
      <Backdrop rows={rows} cols={cols} />
      <Box
        position="absolute"
        width={cols}
        height={rows}
        flexDirection="column"
        justifyContent="center"
        alignItems="center"
      >
        <Box
          width={width}
          flexDirection="column"
          borderStyle="round"
          borderColor="yellow"
          paddingX={1}
        >
          <Text color="yellow" bold>{title}</Text>
          <Box>
            <Text color="yellow">/ </Text>
            <TextInput
              value={value}
              onChange={onChange}
              onSubmit={onSubmit}
            />
          </Box>
          <Text color="gray" dimColor>Enter 应用  Esc 清空</Text>
        </Box>
      </Box>
    </>
  );
}
