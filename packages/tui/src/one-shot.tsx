import React, { useEffect, useState } from 'react';
import { render, Box, Text } from 'ink';
import Spinner from 'ink-spinner';
import { lookup, loadConfig, type LookupResult, type LookupOptions } from '@hidetoxic/inspirer-core';
import { ResultCard } from './components/result-card.js';

interface OneShotProps {
  options: LookupOptions;
  onDone: (exitCode: number) => void;
}

function OneShot({ options, onDone }: OneShotProps): React.ReactElement {
  const [state, setState] = useState<
    | { kind: 'loading' }
    | { kind: 'ok'; result: LookupResult; fields: string[] }
    | { kind: 'error'; message: string }
  >({ kind: 'loading' });

  useEffect(() => {
    (async () => {
      try {
        const cfg = await loadConfig();
        const result = await lookup(options);
        setState({ kind: 'ok', result, fields: cfg.display.fields });
        setTimeout(() => onDone(0), 0);
      } catch (e) {
        setState({ kind: 'error', message: e instanceof Error ? e.message : String(e) });
        setTimeout(() => onDone(1), 0);
      }
    })();
  }, []);

  if (state.kind === 'loading') {
    return (
      <Box>
        <Text color="cyan"><Spinner type="dots" /></Text>
        <Text> 查询中…</Text>
      </Box>
    );
  }
  if (state.kind === 'error') {
    return <Text color="red">查询失败：{state.message}</Text>;
  }
  return <ResultCard result={state.result} displayFields={state.fields} />;
}

export async function runOneShot(options: LookupOptions): Promise<void> {
  return new Promise((resolve) => {
    const { unmount, waitUntilExit } = render(
      <OneShot
        options={options}
        onDone={(code) => {
          unmount();
          process.exitCode = code;
        }}
      />
    );
    waitUntilExit().then(() => resolve()).catch(() => resolve());
  });
}
