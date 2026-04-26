import React from 'react';
import { Box, Text } from 'ink';

export function HelpOverlay(): React.ReactElement {
  const rows: Array<[string, string]> = [
    ['i / /', '聚焦输入框 / 历史搜索'],
    ['Esc', '取消聚焦 / 关闭帮助'],
    ['↑ ↓ j k', '历史列表导航'],
    ['Enter', '查询 / 查看详情'],
    ['f', '收藏 / 取消收藏'],
    ['d', '删除当前条目（带确认）'],
    ['r', '强制重查当前条目'],
    ['Tab', '焦点切换：输入 / 列表 / 详情'],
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
