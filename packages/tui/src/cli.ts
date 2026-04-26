#!/usr/bin/env node
import meow from 'meow';
import { runOneShot } from './one-shot.js';
import { runApp } from './app.js';
import { loadConfig, registerProvider, createAnthropicProvider } from '@hidetoxic/inspirer-core';

const cli = meow(`
  Usage
    $ inspirer                查询模式（持久化 TUI）
    $ inspirer "<query>"      一次性查询并打印结果
  Options
    --type <word|phrase|sentence>  强制 input_type
    --lang <ISO-639-1>             强制按某种语言解析（如 ja, zh, en, ko, de, fr）
    --refresh                       绕过缓存重查
    --help / --version
`, {
  importMeta: import.meta,
  flags: {
    type: { type: 'string' },
    lang: { type: 'string' },
    refresh: { type: 'boolean', default: false },
  },
});

const config = await loadConfig();
const apiKey = config.providers.anthropic.apiKey;
if (!apiKey) {
  console.error('请在 ~/.inspirer/config.toml 中配置 [providers.anthropic] 的 apiKey（baseUrl 可选）。');
  console.error('示例：');
  console.error('  [providers.anthropic]');
  console.error('  apiKey = "sk-..."');
  console.error('  baseUrl = "https://your-endpoint.example.com"');
  process.exit(1);
}

registerProvider(createAnthropicProvider({
  apiKey,
  baseUrl: config.providers.anthropic.baseUrl ?? undefined,
}));

const query = cli.input.join(' ').trim();
const inputType = cli.flags.type as 'word' | 'phrase' | 'sentence' | undefined;
const language = cli.flags.lang ? cli.flags.lang.toLowerCase() : undefined;

if (query) {
  await runOneShot({ input: query, inputType, language, forceRefresh: cli.flags.refresh });
} else {
  await runApp(config);
}
