import React, { useReducer, useState, useEffect } from 'react';
import { render, Box, Text, useApp, useInput, useStdout } from 'ink';
import {
  toggleFavorite as coreToggleFavorite,
  deleteEntry as coreDeleteEntry,
  type Config,
} from '@hidetoxic/inspirer-core';
import { appReducer, initialState, type Pane } from './reducer.js';
import { useHistory } from './hooks/use-history.js';
import { useEntry } from './hooks/use-entry.js';
import { useLookup } from './hooks/use-lookup.js';
import { useExpressions } from './hooks/use-expressions.js';
import { HistoryList, groupedEntryOrder } from './views/history-list.js';
import { Detail } from './views/detail.js';
import { InputBar, type InputMode } from './views/input.js';
import { HelpOverlay } from './components/help-overlay.js';
import { CandidatePicker } from './components/candidate-picker.js';
import { SearchOverlay } from './components/search-overlay.js';

const MIN_ROWS = 12;
const INPUT_BAR_ROWS = 3;
const HINT_BAR_ROWS = 1;
const HISTORY_CHROME_ROWS = 3; // border-top + title + border-bottom
const DETAIL_CHROME_ROWS = 2;  // border-top + border-bottom (no title)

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

function hintFor(focus: Pane, mode: InputMode): string {
  if (mode === 'translate' && focus === 'input') {
    return 'Enter 生成候选 · Esc 取消 · l 切目标语言 · Tab 切焦点 · ? 帮助';
  }
  if (mode === 'search' && focus === 'input') {
    return '边输边过滤 · Enter 应用并回列表 · Esc 清空 · Tab 切焦点';
  }
  switch (focus) {
    case 'input':  return 'Enter 查询 · Esc 返回列表 · Tab 切焦点 · ? 帮助';
    case 'list':   return '↑↓/jk 导航 · ⏎ 看详情 · g/G 顶/底 · i 输入 · / 过滤 · e 地道表达 · z 折叠分组/展开全部 · l 切语言 · f 收藏 · d 删除 · r 重查 · Tab 切焦点 · ? 帮助 · q 退出';
    case 'detail': return '↑↓/jk 滚动 · g/G 顶/底 · Esc/Tab 返回列表 · i 输入 · / 过滤 · e 地道表达 · ? 帮助 · q 退出';
  }
}

const LANG_CYCLE: Array<string | null> = [null, 'en', 'ja', 'zh', 'ko', 'de', 'fr', 'es'];
const LANG_CYCLE_LABEL: Record<string, string> = {
  '': '自动', en: '英语', ja: '日语', zh: '中文', ko: '韩语',
  de: '德语', fr: '法语', es: '西班牙语',
};

function langLabel(code: string | null): string {
  return code ? LANG_CYCLE_LABEL[code] ?? code : '自动';
}

function nextLang(current: string | null): string | null {
  const idx = LANG_CYCLE.findIndex((l) => l === current);
  return LANG_CYCLE[(idx + 1) % LANG_CYCLE.length] ?? null;
}

const TARGET_LANG_CYCLE: string[] = ['en', 'ja', 'zh', 'ko', 'de', 'fr', 'es'];

function nextTargetLang(current: string): string {
  const idx = TARGET_LANG_CYCLE.indexOf(current);
  return TARGET_LANG_CYCLE[(idx + 1) % TARGET_LANG_CYCLE.length]!;
}

function targetLangLabel(code: string): string {
  return LANG_CYCLE_LABEL[code] ?? code;
}

function focusColor(active: boolean): string | undefined {
  return active ? 'cyan' : 'gray';
}

const SECTION_END = 9999;

function estimateMaxSections(detailBodyRows: number): number {
  const ROWS_PER_SECTION = 6;
  const HEADER_ROWS = 4;
  const FOOTER_ROWS = 3;
  const usable = detailBodyRows - HEADER_ROWS - FOOTER_ROWS;
  return Math.max(1, Math.floor(usable / ROWS_PER_SECTION));
}

function App({ config }: { config: Config }): React.ReactElement {
  const [state, dispatch] = useReducer(appReducer, initialState);
  const [inputValue, setInputValue] = useState('');
  const [autoFocused, setAutoFocused] = useState(false);
  const [detailScroll, setDetailScroll] = useState(0);
  const [forcedLanguage, setForcedLanguage] = useState<string | null>(null);
  const [inputMode, setInputMode] = useState<InputMode>('lookup');
  const [targetLanguage, setTargetLanguage] = useState<string>('en');
  const [pickerIndex, setPickerIndex] = useState(0);
  const [checkedIndices, setCheckedIndices] = useState<Set<number>>(() => new Set());
  const [batchProgress, setBatchProgress] = useState<{ done: number; total: number } | null>(null);
  const [translateOriginalQuery, setTranslateOriginalQuery] = useState('');
  const [collapsedQueries, setCollapsedQueries] = useState<Set<string>>(() => new Set());
  const { entries, refresh: refreshHistory } = useHistory(state.search);
  const { entry, refresh: refreshEntry } = useEntry(state.selectedId);
  const lookupState = useLookup();
  const expressionsState = useExpressions();
  const { exit } = useApp();
  const { rows, cols } = useTerminalSize();

  const candidates = expressionsState.result?.candidates ?? null;
  const pickerOpen = candidates !== null && candidates.length > 0;

  function enterTranslateMode(): void {
    setInputMode('translate');
    setInputValue('');
    expressionsState.clear();
    if (forcedLanguage && forcedLanguage !== targetLanguage) {
      setTargetLanguage(forcedLanguage);
    }
    dispatch({ type: 'FOCUS', pane: 'input' });
  }

  function exitTranslateMode(): void {
    setInputMode('lookup');
    expressionsState.clear();
    setPickerIndex(0);
    setCheckedIndices(new Set());
    setBatchProgress(null);
    setTranslateOriginalQuery('');
  }

  function enterSearchMode(): void {
    setInputMode('search');
    setInputValue(state.search);
    dispatch({ type: 'FOCUS', pane: 'input' });
  }

  function exitSearchMode(clear: boolean): void {
    setInputMode('lookup');
    setInputValue('');
    if (clear) dispatch({ type: 'SET_SEARCH', query: '' });
    dispatch({ type: 'FOCUS', pane: 'list' });
  }

  function handleInputChange(v: string): void {
    setInputValue(v);
    if (inputMode === 'search') dispatch({ type: 'SET_SEARCH', query: v });
  }

  function toggleChecked(idx: number): void {
    setCheckedIndices((cur) => {
      const next = new Set(cur);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  }

  const totalRows = Math.max(MIN_ROWS, rows - 1);
  const bodyRows = Math.max(MIN_ROWS - INPUT_BAR_ROWS - HINT_BAR_ROWS, totalRows - INPUT_BAR_ROWS - HINT_BAR_ROWS);
  const listMaxRows = Math.max(1, bodyRows - HISTORY_CHROME_ROWS);
  const detailMaxSections = estimateMaxSections(bodyRows - DETAIL_CHROME_ROWS);

  useEffect(() => {
    const order = groupedEntryOrder(entries, collapsedQueries);
    if (!state.selectedId && order.length > 0) {
      dispatch({ type: 'SELECT_ENTRY', id: order[0]!.id });
      return;
    }
    if (state.selectedId && !order.find((e) => e.id === state.selectedId)) {
      dispatch({ type: 'SELECT_ENTRY', id: order[0]?.id ?? null });
    }
  }, [entries, state.selectedId, collapsedQueries]);

  useEffect(() => { setDetailScroll(0); }, [state.selectedId]);

  useEffect(() => {
    if (autoFocused) return;
    if (entries.length > 0) {
      dispatch({ type: 'FOCUS', pane: 'list' });
      setAutoFocused(true);
    }
  }, [entries, autoFocused]);

  useInput((char, key) => {
    if (state.helpOpen) {
      if (char === '?' || key.escape || char === 'q') dispatch({ type: 'TOGGLE_HELP' });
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

    if (pickerOpen && candidates) {
      if (batchProgress) return;
      if (key.escape) { exitTranslateMode(); return; }
      if (char === 'j' || key.downArrow) {
        setPickerIndex((i) => Math.min(candidates.length - 1, i + 1));
        return;
      }
      if (char === 'k' || key.upArrow) {
        setPickerIndex((i) => Math.max(0, i - 1));
        return;
      }
      if (char === 'g') { setPickerIndex(0); return; }
      if (char === 'G') { setPickerIndex(candidates.length - 1); return; }
      if (char === ' ') { toggleChecked(pickerIndex); return; }
      if (key.return) {
        if (lookupState.loading) return;
        handlePickCandidates();
        return;
      }
      return;
    }

    if (state.focus === 'input') {
      if (key.escape) {
        if (inputMode === 'search') { exitSearchMode(true); return; }
        if (inputMode === 'translate') exitTranslateMode();
        dispatch({ type: 'FOCUS', pane: 'list' });
        return;
      }
      if (inputMode === 'translate' && char === 'l') {
        setTargetLanguage((cur) => nextTargetLang(cur));
        return;
      }
      return;
    }

    if (char === 'q') exit();
    if (char === '?') dispatch({ type: 'TOGGLE_HELP' });
    if (char === 'i') {
      setInputMode('lookup');
      setInputValue('');
      dispatch({ type: 'FOCUS', pane: 'input' });
    }
    if (char === 'e') { enterTranslateMode(); return; }
    if (char === '/') { enterSearchMode(); return; }
    if (key.tab) {
      const order: Pane[] = ['list','detail','input'];
      const idx = order.indexOf(state.focus);
      dispatch({ type: 'FOCUS', pane: order[(idx + 1) % order.length]! });
      return;
    }
    if (state.focus === 'detail') {
      if (key.escape) { dispatch({ type: 'FOCUS', pane: 'list' }); return; }
      if (char === 'j' || key.downArrow) { setDetailScroll((s) => s + 1); return; }
      if (char === 'k' || key.upArrow) { setDetailScroll((s) => Math.max(0, s - 1)); return; }
      if (char === 'g') { setDetailScroll(0); return; }
      if (char === 'G') { setDetailScroll(SECTION_END); return; }
      return;
    }
    if (state.focus === 'list') {
      if (char === 'j' || key.downArrow) selectNeighbor(1);
      if (char === 'k' || key.upArrow) selectNeighbor(-1);
      if (char === 'g') selectAtIndex(0);
      if (char === 'G') selectAtIndex(Number.MAX_SAFE_INTEGER);
      if (char === 'l') setForcedLanguage((cur) => nextLang(cur));
      if (char === 'z') toggleCurrentGroup();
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
        const oldId = entry.id;
        const wasFavorite = entry.isFavorite;
        lookupState.run({
          input: entry.input,
          inputType: entry.inputType,
          language: entry.forcedLanguage,
          forceRefresh: true,
        }).then((r) => {
          if (r) {
            if (r.id !== oldId) {
              coreDeleteEntry(oldId);
              if (wasFavorite) coreToggleFavorite(r.id);
            }
            refreshHistory();
            dispatch({ type: 'SELECT_ENTRY', id: r.id });
          }
        });
      }
    }
  });

  function selectNeighbor(delta: number): void {
    const order = groupedEntryOrder(entries, collapsedQueries);
    if (order.length === 0) return;
    const idx = order.findIndex((e) => e.id === state.selectedId);
    const next = Math.max(0, Math.min(order.length - 1, (idx === -1 ? 0 : idx + delta)));
    dispatch({ type: 'SELECT_ENTRY', id: order[next]!.id });
  }

  function selectAtIndex(index: number): void {
    const order = groupedEntryOrder(entries, collapsedQueries);
    if (order.length === 0) return;
    const clamped = Math.max(0, Math.min(order.length - 1, index));
    dispatch({ type: 'SELECT_ENTRY', id: order[clamped]!.id });
  }

  function toggleCurrentGroup(): void {
    const cur = entries.find((e) => e.id === state.selectedId);

    // On a suggest entry → toggle that group.
    if (cur && cur.sourceKind === 'suggest' && cur.sourceQuery) {
      const q = cur.sourceQuery;
      const willCollapse = !collapsedQueries.has(q);
      const next = new Set(collapsedQueries);
      if (willCollapse) next.add(q); else next.delete(q);
      setCollapsedQueries(next);

      if (willCollapse) {
        // Selection just became invisible — move it to the nearest still-visible
        // entry, preferring the next one downward so j/k flow stays predictable.
        const fullOrder = groupedEntryOrder(entries);
        const visibleAfter = groupedEntryOrder(entries, next);
        const visibleSet = new Set(visibleAfter.map((e) => e.id));
        const curIdx = fullOrder.findIndex((e) => e.id === cur.id);
        let pickedId: string | null = null;
        for (let i = curIdx + 1; i < fullOrder.length; i += 1) {
          if (visibleSet.has(fullOrder[i]!.id)) { pickedId = fullOrder[i]!.id; break; }
        }
        if (!pickedId) {
          for (let i = curIdx - 1; i >= 0; i -= 1) {
            if (visibleSet.has(fullOrder[i]!.id)) { pickedId = fullOrder[i]!.id; break; }
          }
        }
        dispatch({ type: 'SELECT_ENTRY', id: pickedId });
      }
      return;
    }

    // Off any suggest group. If anything is collapsed, expand everything so
    // the user always has a clean escape hatch from the folded state.
    if (collapsedQueries.size > 0) {
      setCollapsedQueries(new Set());
    }
  }

  function handleSubmit(value: string): void {
    if (inputMode === 'search') {
      // Keep filter, drop back to list. Empty Enter clears filter.
      exitSearchMode(value.trim().length === 0);
      return;
    }
    const trimmed = value.trim();
    if (!trimmed) return;
    if (inputMode === 'translate') {
      setTranslateOriginalQuery(trimmed);
      expressionsState.run({ input: trimmed, targetLanguage }).then((r) => {
        if (r && r.candidates.length > 0) {
          setPickerIndex(0);
          setCheckedIndices(new Set());
          dispatch({ type: 'FOCUS', pane: 'list' });
        }
      });
      return;
    }
    lookupState.run({ input: trimmed, language: forcedLanguage }).then((r) => {
      if (r) {
        if (state.search) dispatch({ type: 'SET_SEARCH', query: '' });
        refreshHistory();
        dispatch({ type: 'SELECT_ENTRY', id: r.id });
        dispatch({ type: 'FOCUS', pane: 'detail' });
        setInputValue('');
      }
    });
  }

  async function handlePickCandidates(): Promise<void> {
    if (!candidates || !expressionsState.result) return;
    const indices = checkedIndices.size > 0
      ? Array.from(checkedIndices).sort((a, b) => a - b)
      : [pickerIndex];
    const picks = indices
      .map((i) => candidates[i])
      .filter((c): c is NonNullable<typeof c> => Boolean(c));
    if (picks.length === 0) return;

    const sourceQuery = translateOriginalQuery || expressionsState.result.query;
    const target = targetLanguage;
    setBatchProgress({ done: 0, total: picks.length });

    if (collapsedQueries.has(sourceQuery)) {
      const next = new Set(collapsedQueries);
      next.delete(sourceQuery);
      setCollapsedQueries(next);
    }

    const insertedIds: string[] = [];
    for (let i = 0; i < picks.length; i += 1) {
      const p = picks[i]!;
      const r = await lookupState.run({
        input: p.expression,
        inputType: p.inputType,
        language: target,
        sourceKind: 'suggest',
        sourceQuery,
      });
      if (r) insertedIds.push(r.id);
      setBatchProgress({ done: i + 1, total: picks.length });
    }

    if (state.search) dispatch({ type: 'SET_SEARCH', query: '' });
    refreshHistory();
    if (insertedIds.length > 0) {
      dispatch({ type: 'SELECT_ENTRY', id: insertedIds[0]! });
      dispatch({ type: 'FOCUS', pane: 'detail' });
    }
    setInputValue('');
    exitTranslateMode();
  }

  if (state.helpOpen) {
    return (
      <Box flexDirection="column" height={totalRows}>
        <Box flexGrow={1}><HelpOverlay /></Box>
        <Box flexShrink={0} paddingX={1}>
          <Text color="gray" dimColor>? / Esc / q 关闭帮助</Text>
        </Box>
      </Box>
    );
  }

  const listFocused = state.focus === 'list';
  const detailFocused = state.focus === 'detail';
  const inputFocused = state.focus === 'input';

  return (
    <Box flexDirection="column" height={totalRows}>
      <Box flexGrow={1}>
        <Box
          width="25%"
          borderStyle="round"
          borderColor={focusColor(listFocused)}
          flexDirection="column"
          paddingX={1}
          overflowY="hidden"
        >
          <Text color={listFocused ? 'cyan' : 'gray'} dimColor={!listFocused}>
            {listFocused ? '◉ ' : '  '}历史
            {state.search && (
              <Text color="yellow"> · 过滤: {state.search} ({entries.length})</Text>
            )}
          </Text>
          <HistoryList
            entries={entries}
            selectedId={state.selectedId}
            maxRows={listMaxRows}
            collapsedQueries={collapsedQueries}
          />
        </Box>
        <Box
          width="75%"
          borderStyle="round"
          borderColor={pickerOpen ? 'magenta' : focusColor(detailFocused)}
          flexDirection="column"
          paddingX={1}
          overflowY="hidden"
        >
          {pickerOpen && candidates && expressionsState.result ? (
            <CandidatePicker
              query={translateOriginalQuery || expressionsState.result.query}
              targetLanguage={expressionsState.result.targetLanguage}
              targetLanguageLabel={targetLangLabel(expressionsState.result.targetLanguage)}
              candidates={candidates}
              selectedIndex={pickerIndex}
              checkedIndices={checkedIndices}
            />
          ) : (
            <Detail
              entry={entry}
              config={config}
              sectionWindow={{ offset: detailScroll, max: detailMaxSections }}
            />
          )}
        </Box>
      </Box>

      <Box flexShrink={0} paddingX={1}>
        {state.confirmDelete ? (
          <Text color="yellow">确认删除当前条目？(y 确认 / n 或 Esc 取消)</Text>
        ) : batchProgress ? (
          <Text color="yellow">查询候选中… {batchProgress.done}/{batchProgress.total}</Text>
        ) : lookupState.error ? (
          <Text color="red">错误：{lookupState.error}</Text>
        ) : expressionsState.error ? (
          <Text color="red">错误：{expressionsState.error}</Text>
        ) : pickerOpen ? (
          <Text color="gray" dimColor>
            ↑↓/jk 移动 · 空格 勾选 · ⏎ 查{checkedIndices.size > 0 ? `已勾选 ${checkedIndices.size} 项` : '当前项'} · Esc 取消
          </Text>
        ) : (
          <Text color="gray" dimColor>{hintFor(state.focus, inputMode)}</Text>
        )}
      </Box>

      <Box
        flexShrink={0}
        borderStyle="round"
        borderColor={
          inputMode === 'translate' ? 'magenta'
          : inputMode === 'search' ? 'yellow'
          : focusColor(inputFocused)
        }
        paddingX={1}
      >
        <InputBar
          value={inputMode === 'search' && inputFocused ? '' : inputValue}
          onChange={handleInputChange}
          onSubmit={handleSubmit}
          focused={inputFocused && inputMode !== 'search'}
          loading={lookupState.loading || expressionsState.loading}
          mode={inputMode}
          forcedLanguageLabel={langLabel(forcedLanguage)}
          targetLanguageLabel={targetLangLabel(targetLanguage)}
        />
      </Box>

      {inputMode === 'search' && inputFocused && (
        <SearchOverlay
          value={inputValue}
          onChange={handleInputChange}
          onSubmit={handleSubmit}
          resultCount={entries.length}
          rows={totalRows}
          cols={cols}
        />
      )}
    </Box>
  );
}

export async function runApp(config: Config): Promise<void> {
  const stdout = process.stdout;
  const useAltScreen = stdout.isTTY === true;
  let cleaned = false;
  const leaveAltScreen = (): void => {
    if (cleaned) return;
    cleaned = true;
    if (useAltScreen) stdout.write('\x1B[?1049l');
  };

  if (useAltScreen) stdout.write('\x1B[?1049h\x1B[H');
  process.once('exit', leaveAltScreen);

  try {
    const { waitUntilExit } = render(<App config={config} />);
    await waitUntilExit();
  } finally {
    leaveAltScreen();
  }
}
