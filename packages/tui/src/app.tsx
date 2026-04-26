import React, { useReducer, useState, useEffect } from 'react';
import { render, Box, Text, useApp, useInput, useStdout } from 'ink';
import {
  toggleFavorite as coreToggleFavorite,
  deleteEntry as coreDeleteEntry,
  type Config,
} from '@inspirer/core';
import { appReducer, initialState } from './reducer.js';
import { useHistory } from './hooks/use-history.js';
import { useEntry } from './hooks/use-entry.js';
import { useLookup } from './hooks/use-lookup.js';
import { HistoryList } from './views/history-list.js';
import { Detail } from './views/detail.js';
import { InputBar } from './views/input.js';
import { HelpOverlay } from './components/help-overlay.js';

const MIN_ROWS = 12;
const INPUT_BAR_ROWS = 3;
const HINT_BAR_ROWS = 1;
const PANE_CHROME_ROWS = 3;

function useTerminalSize(): { rows: number; cols: number } {
  const { stdout } = useStdout();
  const [size, setSize] = useState({
    rows: Math.max(stdout.rows ?? 24, MIN_ROWS),
    cols: stdout.columns ?? 80,
  });
  useEffect(() => {
    const onResize = (): void => {
      setSize({
        rows: Math.max(stdout.rows ?? 24, MIN_ROWS),
        cols: stdout.columns ?? 80,
      });
    };
    stdout.on('resize', onResize);
    return () => { stdout.off('resize', onResize); };
  }, [stdout]);
  return size;
}

function App({ config }: { config: Config }): React.ReactElement {
  const [state, dispatch] = useReducer(appReducer, initialState);
  const [inputValue, setInputValue] = useState('');
  const { entries, refresh: refreshHistory } = useHistory(state.search);
  const { entry, refresh: refreshEntry } = useEntry(state.selectedId);
  const lookupState = useLookup();
  const { exit } = useApp();
  const { rows } = useTerminalSize();

  const bodyRows = Math.max(MIN_ROWS - INPUT_BAR_ROWS - HINT_BAR_ROWS, rows - INPUT_BAR_ROWS - HINT_BAR_ROWS);
  const listMaxRows = Math.max(1, bodyRows - PANE_CHROME_ROWS);

  useEffect(() => {
    if (!state.selectedId && entries.length > 0) {
      dispatch({ type: 'SELECT_ENTRY', id: entries[0]!.id });
    }
  }, [entries, state.selectedId]);

  useInput((char, key) => {
    if (state.helpOpen) {
      if (char === '?' || key.escape) dispatch({ type: 'TOGGLE_HELP' });
      return;
    }

    if (state.confirmDelete) {
      if (char === 'y' || char === 'Y') {
        coreDeleteEntry(state.confirmDelete);
        dispatch({ type: 'CONFIRM_DELETE', id: null });
        dispatch({ type: 'SELECT_ENTRY', id: null });
        refreshHistory();
      } else if (char === 'n' || char === 'N' || key.escape) {
        dispatch({ type: 'CONFIRM_DELETE', id: null });
      }
      return;
    }

    if (state.focus === 'input') {
      if (key.escape) dispatch({ type: 'FOCUS', pane: 'list' });
      return;
    }

    if (char === 'q') exit();
    if (char === '?') dispatch({ type: 'TOGGLE_HELP' });
    if (char === 'i') { setInputValue(''); dispatch({ type: 'FOCUS', pane: 'input' }); }
    if (char === '/') { dispatch({ type: 'FOCUS', pane: 'list' }); }
    if (key.tab) {
      const order: Array<'input'|'list'|'detail'> = ['input','list','detail'];
      const idx = order.indexOf(state.focus);
      dispatch({ type: 'FOCUS', pane: order[(idx + 1) % order.length]! });
    }
    if (state.focus === 'list') {
      if (char === 'j' || key.downArrow) selectNeighbor(1);
      if (char === 'k' || key.upArrow) selectNeighbor(-1);
      if (key.return && state.selectedId) dispatch({ type: 'FOCUS', pane: 'detail' });
      if (char === 'f' && state.selectedId) {
        coreToggleFavorite(state.selectedId);
        refreshHistory();
        refreshEntry();
      }
      if (char === 'd' && state.selectedId) {
        dispatch({ type: 'CONFIRM_DELETE', id: state.selectedId });
      }
      if (char === 'r' && entry) {
        lookupState.run({ input: entry.input, inputType: entry.inputType, forceRefresh: true })
          .then((r) => {
            if (r) {
              refreshHistory();
              dispatch({ type: 'SELECT_ENTRY', id: r.id });
            }
          });
      }
    }
  });

  function selectNeighbor(delta: number): void {
    if (entries.length === 0) return;
    const idx = entries.findIndex((e) => e.id === state.selectedId);
    const next = Math.max(0, Math.min(entries.length - 1, (idx === -1 ? 0 : idx + delta)));
    dispatch({ type: 'SELECT_ENTRY', id: entries[next]!.id });
  }

  function handleSubmit(value: string): void {
    const trimmed = value.trim();
    if (!trimmed) return;
    lookupState.run({ input: trimmed }).then((r) => {
      if (r) {
        refreshHistory();
        dispatch({ type: 'SELECT_ENTRY', id: r.id });
        dispatch({ type: 'FOCUS', pane: 'detail' });
        setInputValue('');
      }
    });
  }

  return (
    <Box flexDirection="column" height={rows}>
      <Box flexGrow={1}>
        <Box width="25%" borderStyle="round" flexDirection="column" paddingX={1}>
          <Text bold>历史</Text>
          <HistoryList entries={entries} selectedId={state.selectedId} maxRows={listMaxRows} />
        </Box>
        <Box width="75%" borderStyle="round" flexDirection="column" paddingX={1}>
          <Text bold>详情</Text>
          <Detail entry={entry} config={config} />
        </Box>
      </Box>

      <Box paddingX={1}>
        <Text color="gray" dimColor>
          ↑/↓ 导航  ⏎ 查看  i 输入  f 收藏  d 删除  r 重查  ? 帮助  q 退出
        </Text>
      </Box>

      <Box borderStyle="round" paddingX={1}>
        <InputBar
          value={inputValue}
          onChange={setInputValue}
          onSubmit={handleSubmit}
          focused={state.focus === 'input'}
          loading={lookupState.loading}
        />
      </Box>

      {lookupState.error && (
        <Box><Text color="red">错误：{lookupState.error}</Text></Box>
      )}

      {state.confirmDelete && (
        <Box borderStyle="round" paddingX={1}>
          <Text color="yellow">确认删除？(y/n)</Text>
        </Box>
      )}

      {state.helpOpen && <HelpOverlay />}
    </Box>
  );
}

export async function runApp(config: Config): Promise<void> {
  const { waitUntilExit } = render(<App config={config} />);
  await waitUntilExit();
}
