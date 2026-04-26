import React from 'react';
import { Box, Text } from 'ink';

export interface FieldSectionProps {
  title: string;
  children: React.ReactNode;
}

export function FieldSection({ title, children }: FieldSectionProps): React.ReactElement {
  return (
    <Box flexDirection="column" marginTop={1}>
      <Text color="cyan" bold>▸ {title}</Text>
      <Box flexDirection="column" marginLeft={2}>{children}</Box>
    </Box>
  );
}
