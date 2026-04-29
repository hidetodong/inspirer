import React from 'react';
import { render } from 'ink-testing-library';
import { Box, Text } from 'ink';
import { describe, it, expect } from 'vitest';
import { SearchOverlay } from '../src/components/search-overlay';

function stripAnsi(s: string): string {
  // eslint-disable-next-line no-control-regex
  return s.replace(/\x1B\[[0-9;]*[A-Za-z]/g, '');
}

function visualWidth(s: string): number {
  let w = 0;
  for (const ch of s) {
    const cp = ch.codePointAt(0)!;
    const wide =
      (cp >= 0x1100 && cp <= 0x115F) ||
      (cp >= 0x2E80 && cp <= 0x303E) ||
      (cp >= 0x3041 && cp <= 0x33FF) ||
      (cp >= 0x3400 && cp <= 0x4DBF) ||
      (cp >= 0x4E00 && cp <= 0x9FFF) ||
      (cp >= 0xA000 && cp <= 0xA4CF) ||
      (cp >= 0xAC00 && cp <= 0xD7A3) ||
      (cp >= 0xF900 && cp <= 0xFAFF) ||
      (cp >= 0xFE30 && cp <= 0xFE4F) ||
      (cp >= 0xFF00 && cp <= 0xFF60) ||
      (cp >= 0xFFE0 && cp <= 0xFFE6);
    w += wide ? 2 : 1;
  }
  return w;
}

describe('SearchOverlay', () => {
  it('overlays cleanly over a busy underlying layout', () => {
    const cols = 100;
    const rows = 20;
    const Parent = (): React.ReactElement => (
      <Box flexDirection="column" height={rows}>
        <Box flexGrow={1}>
          <Box width="25%" borderStyle="round" paddingX={1} flexDirection="column">
            <Text>历史</Text>
            <Text>hello</Text>
            <Text>world</Text>
            <Text>ephemeral</Text>
            <Text>serendipity</Text>
            <Text>地道表达</Text>
            <Text>  加油</Text>
            <Text>    you got this</Text>
            <Text>    keep it up</Text>
          </Box>
          <Box width="75%" borderStyle="round" paddingX={1} flexDirection="column">
            <Text>详情区域 — 这里有很多中文释义</Text>
            <Text>第二行内容也很长很长很长很长很长很长很长</Text>
            <Text>third line of detail with some english words mixed in for testing</Text>
            <Text>fourth line</Text>
            <Text>fifth line</Text>
            <Text>sixth line</Text>
            <Text>seventh line</Text>
          </Box>
        </Box>
        <Box flexShrink={0} paddingX={1}><Text>↑↓ 导航 ⏎ 看详情</Text></Box>
        <Box flexShrink={0} borderStyle="round" paddingX={1}><Text>🔍 输入要查询的词</Text></Box>
        <SearchOverlay
          value="hel"
          onChange={() => {}}
          onSubmit={() => {}}
          resultCount={3}
          rows={rows}
          cols={cols}
        />
      </Box>
    );
    const { lastFrame } = render(<Parent />);
    const frame = lastFrame() ?? '';
    console.log('--- frame with busy underlying layout ---');
    console.log(frame);

    const lines = frame.split('\n').map(stripAnsi);

    // (a) No underlying content bleeds through — the modal rows must not
    // contain any text from the layout below ("hello", "ephemeral",
    // "详情区域", etc).
    const modalLines = lines.filter((l) => /过滤历史|Enter 应用|\/ hel|╭─|╰─/.test(l));
    for (const l of lines) {
      // Bleed-through would manifest as known underlying tokens appearing on
      // any visible line of the backdrop's footprint, which is the whole frame.
      expect(l).not.toMatch(/hello|world|ephemeral|serendipity|地道表达|加油|you got this|keep it up|详情区域|第二行|third line|fourth|fifth|sixth|seventh|输入要查询|导航/);
    }

    // (b) Every modal-touching line has identical right-edge column for the
    // modal's border. Compute by stripping trailing whitespace and measuring.
    const rightEdges = modalLines.map((l) => visualWidth(l.replace(/\s+$/, '')));
    expect(new Set(rightEdges).size).toBe(1);

    // (c) The modal-touching lines have consistent left margin (centering).
    const leftMargins = modalLines.map((l) => l.match(/^ */)![0].length);
    expect(new Set(leftMargins).size).toBe(1);
  });
});
