#!/usr/bin/env node
import meow from 'meow';
import { runOneShot } from './one-shot.js';
import { runApp } from './app.js';
import { registerProvider, createAnthropicProvider } from '@inspirer/core';

const cli = meow(`
  Usage
    $ inspirer                查询模式（持久化 TUI）
    $ inspirer "<query>"      一次性查询并打印结果
  Options
    --type <word|phrase|sentence>  强制 input_type
    --refresh                       绕过缓存重查
    --help / --version
`, {
  importMeta: import.meta,
  flags: {
    type: { type: 'string' },
    refresh: { type: 'boolean', default: false },
  },
});

registerProvider(createAnthropicProvider());

const query = cli.input.join(' ').trim();
const inputType = cli.flags.type as 'word' | 'phrase' | 'sentence' | undefined;

if (query) {
  await runOneShot({ input: query, inputType, forceRefresh: cli.flags.refresh });
} else {
  await runApp();
}
