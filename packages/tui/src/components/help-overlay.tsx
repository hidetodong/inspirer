import React from 'react';
import { Box, Text } from 'ink';

export function HelpOverlay(): React.ReactElement {
  const rows: Array<[string, string]> = [
    ['i', '聚焦输入框（查询模式）'],
    ['e', '聚焦输入框（地道表达模式：用中文描述意思 → 候选 → 选中后入历史）'],
    ['Esc', '取消聚焦 / 取消候选 / 关闭帮助'],
    ['↑ ↓ j k', '历史 / 详情 / 候选滚动'],
    ['g G', '跳到第一条 / 最后一条'],
    ['Enter', '查询 / 看详情 / 选中候选并加入历史'],
    ['l', '切换语言：查询模式切强制解析语言；表达模式切目标语言'],
    ['f', '收藏 / 取消收藏'],
    ['d', '删除当前条目（带确认）'],
    ['r', '强制重查当前条目（沿用同语言；旧记录会被新条目替换）'],
    ['Tab', '焦点切换：列表 / 详情 / 输入'],
    ['?', '打开 / 关闭本帮助'],
    ['q', '退出'],
  ];
  return (
    <Box flexDirection="column" borderStyle="round" paddingX={1}>
      <Text bold>键位帮助</Text>
      {rows.map(([k, v]) => (
        <Box key={k}>
          <Box width={12}><Text color="cyan">{k}</Text></Box>
          <Text>{v}</Text>
        </Box>
      ))}
    </Box>
  );
}
