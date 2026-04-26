import React from 'react';
import { Box, Text } from 'ink';

export function HelpOverlay(): React.ReactElement {
  const rows: Array<[string, string]> = [
    ['i', '聚焦输入框'],
    ['Esc', '取消聚焦 / 关闭帮助'],
    ['↑ ↓ j k', '历史 / 详情滚动'],
    ['g G', '跳到第一条 / 最后一条'],
    ['Enter', '查询 / 查看详情'],
    ['l', '切换强制解析语言（自动 / 英 / 日 / 中 / 韩 / 德 / 法 / 西）'],
    ['f', '收藏 / 取消收藏'],
    ['d', '删除当前条目（带确认）'],
    ['r', '强制重查当前条目（沿用同语言设置）'],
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
