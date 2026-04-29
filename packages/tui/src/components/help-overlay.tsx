import React from 'react';
import { Box, Text } from 'ink';

export function HelpOverlay(): React.ReactElement {
  const rows: Array<[string, string]> = [
    ['i', '聚焦输入框（查询模式）'],
    ['/', '过滤历史：边输边过滤；Enter 应用并回列表；Esc 清空'],
    ['e', '聚焦输入框（地道表达模式：候选可单选或空格多选，结果按中文查询分组到「地道表达」）'],
    ['Space', '在候选列表中勾选当前项（可多选）'],
    ['z', '在 suggest 条目上：折叠 / 展开当前中文分组；在其它条目上：一键展开所有已折叠分组'],
    ['Esc', '取消聚焦 / 取消候选 / 关闭帮助'],
    ['↑ ↓ j k', '历史 / 详情 / 候选滚动'],
    ['g G', '跳到第一条 / 最后一条'],
    ['Enter', '查询 / 看详情 / 查所有勾选的候选（无勾选时查当前项）'],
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
