# @hidetoxic/inspirer-core

The frontend-agnostic core of [Inspirer](https://github.com/hidetodong/inspirer): query logic, LLM provider abstraction, SQLite history, and TOML config. Use it to build any frontend you want (web, browser extension, Raycast, an alternative CLI…) on top of the same data and query semantics as the official TUI.

```bash
npm install @hidetoxic/inspirer-core
```

## Quick example

```ts
import {
  loadConfig,
  registerProvider,
  createAnthropicProvider,
  lookup,
  suggestExpressions,
  getHistory,
  toggleFavorite,
} from '@hidetoxic/inspirer-core';

const config = await loadConfig();
registerProvider(createAnthropicProvider({
  apiKey:  config.providers.anthropic.apiKey!,
  baseUrl: config.providers.anthropic.baseUrl ?? undefined,
}));

// Look up any word/phrase/sentence in any language → structured Chinese fields
const result = await lookup({ input: 'serendipity' });
console.log(result.fields.translationZh);  // "意外的好运 / 机缘巧合"
console.log(result.fields.senses);

// "Idiomatic translation": describe in Chinese, get target-language candidates
const candidates = await suggestExpressions({ input: '加油', targetLanguage: 'en' });
for (const c of candidates.candidates) {
  console.log(c.expression, '—', c.briefZh);
}

// Local history (SQLite)
const history = getHistory({ search: 'hello', limit: 20 });
toggleFavorite(history[0].id);
```

## What you get

- **`lookup(opts)`** — input-type detection (word/phrase/sentence), schema selection, provider call, Zod validation, cache + history insert in one shot.
- **`suggestExpressions(opts)`** — given a Chinese phrasing, returns ranked target-language candidates with brief explanations and register tags.
- **History API** — `getHistory`, `getById`, `toggleFavorite`, `deleteEntry`. Backed by better-sqlite3.
- **Config API** — `loadConfig`, `saveConfig`. TOML format. API keys in config (not env), so you can run multiple instances side-by-side.
- **Provider abstraction** — `LLMProvider` interface + a registry. `createAnthropicProvider` ships in the box; add OpenAI / your own gateway by implementing `query()`.
- **Zod schemas** — `FieldsSchema`, `ExpressionSuggestionsSchema` are exported so consumers can re-use them for typed forms / validation.

## Storage

By default everything goes under `~/.inspirer/`:

- `config.toml`
- `inspirer.db` — SQLite history (cache + favorites in one table; cache hit = most-recent row for `(input, provider, model)`)

Override with `INSPIRER_HOME=/path/to/dir`.

## Project

See the [project README](https://github.com/hidetodong/inspirer#readme) for the full architecture and design doc.

## License

MIT © hidetoxic
