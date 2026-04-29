<h1 align="center">Inspirer</h1>

<p align="center">
  <em>看任何语言，回中文释义。一个长在终端里的 LLM 词典。</em><br/>
  <em>A TUI dictionary that turns any word, phrase, or sentence into a structured Chinese explanation — powered by an LLM.</em>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@hidetoxic/inspirer"><img alt="npm version" src="https://img.shields.io/npm/v/@hidetoxic/inspirer.svg?logo=npm"></a>
  <a href="https://github.com/hidetodong/inspirer/blob/main/LICENSE"><img alt="license" src="https://img.shields.io/npm/l/@hidetoxic/inspirer.svg"></a>
  <img alt="node" src="https://img.shields.io/node/v/@hidetoxic/inspirer.svg">
  <a href="https://github.com/hidetodong/inspirer/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/hidetodong/inspirer/actions/workflows/ci.yml/badge.svg"></a>
</p>

<!--
  Demo: record an asciinema cast or GIF and paste the embed here, e.g.
  [![asciicast](https://asciinema.org/a/XXXXXX.svg)](https://asciinema.org/a/XXXXXX)
-->

## Why

You already have a dictionary. You already have ChatGPT. What you don't have is a single **`inspirer`** away from a **structured**, **cached**, **searchable**, **keyboard-driven** view of every word, phrase, and idiom you've ever looked up — without leaving the terminal.

- **One key (`i`)** to look up any input in any language → Chinese explanation with pronunciation, senses, examples, collocations, etymology, mnemonic.
- **One key (`e`)** to describe something in Chinese → ranked idiomatic candidates in your target language; pick one or many to log.
- **One key (`/`)** to filter your local history.
- Every result lands in a local SQLite history. Search it, favorite it, re-query it, delete it.

## Quick start

Requires Node ≥ 20 and an Anthropic-compatible API key.

```bash
npm install -g @hidetoxic/inspirer

mkdir -p ~/.inspirer
cat > ~/.inspirer/config.toml <<'TOML'
default_provider = "anthropic"
default_model    = "claude-opus-4-7"

[providers.anthropic]
apiKey = "sk-ant-..."
# baseUrl = "https://your-proxy.example.com"   # optional
TOML

# one-shot: print a structured card and exit
inspirer "serendipity"
inspirer "break a leg" --type phrase
inspirer "How are you?" --refresh

# persistent TUI: split-pane history + detail, full keyboard nav
inspirer
```

## Two modes

### One-shot — `inspirer "<query>"`

Prints a single structured card and exits. Great for shell aliases, scripts, fzf integration, vim keymaps.

```
hello   /həˈləʊ/   [word · en]

▸ 释义
  int. 你好；喂
  n.   招呼，问候

▸ 例句
  • Hello, how are you?
    你好，最近怎么样？
  • She said hello to her neighbor.
    她跟邻居打了个招呼。

[anthropic/claude-opus-4-7]
```

### Persistent — `inspirer`

A split-pane TUI. Left = grouped history (查询 + 地道表达 sub-groups, foldable). Right = detail card. Bottom = input bar.

| Key            | What                                                        |
|----------------|-------------------------------------------------------------|
| `i`            | Focus input → look up in any language                       |
| `e`            | Idiomatic-translation mode: 中文 → target-language candidates (multi-select with Space, Enter to batch-lookup all picked) |
| `/`            | Floating search box, filters the history list live          |
| `l`            | Cycle forced language (input mode) / target language (e mode) |
| `↑↓ jk`        | Navigate list / scroll detail                               |
| `g G`          | Top / bottom                                                 |
| `z`            | Fold / unfold a 地道表达 sub-group                            |
| `Enter`        | Open detail / submit query / apply filter                    |
| `f`            | Favorite / unfavorite                                       |
| `d`            | Delete (with confirm)                                       |
| `r`            | Force re-query (replaces the previous entry)                |
| `Tab`          | Cycle focus (list / detail / input)                          |
| `?`            | Help overlay                                                 |
| `q` / `Esc`    | Quit / cancel                                                |

## Configuration

`~/.inspirer/config.toml`:

```toml
default_provider = "anthropic"
default_model    = "claude-opus-4-7"

[providers.anthropic]
apiKey  = "sk-ant-..."
baseUrl = "https://your-proxy.example.com"   # optional, e.g. for a self-hosted gateway

[display]
# Fields to render in the detail card. Hidden fields still get queried but aren't shown.
fields = [
  "pronunciation", "senses", "translationZh",
  "examples", "synonyms", "collocations",
  "etymology", "grammar", "cultural",
  "mnemonic", "difficulty",
]

[ui]
language = "zh-CN"
```

Override the data directory with `INSPIRER_HOME=/path/to/dir`. The default is `~/.inspirer/`. SQLite history lives at `<INSPIRER_HOME>/inspirer.db`.

## Packages

This is a pnpm-workspace monorepo with two publishable packages:

| Package | Description |
|---------|-------------|
| [`@hidetoxic/inspirer`](./packages/tui)         | The TUI CLI. `npm i -g @hidetoxic/inspirer` exposes the `inspirer` command. |
| [`@hidetoxic/inspirer-core`](./packages/core)   | Frontend-agnostic core: query logic, provider abstraction, SQLite history, config. Use it to build a different frontend (web, browser extension, Raycast, …). |

## Architecture

```
┌─────────────────────────────────────────────┐
│  @hidetoxic/inspirer    (Ink + React)       │
│   ├─ one-shot   inspirer "hello"            │
│   └─ persistent inspirer                    │
└──────────────┬──────────────────────────────┘
               │ public API only
               ▼
┌─────────────────────────────────────────────┐
│  @hidetoxic/inspirer-core                   │
│   ├─ Query API     (lookup, suggest, …)     │
│   ├─ Provider abs. (LLMProvider interface)  │
│   │    └─ providers/anthropic.ts            │
│   ├─ Schema layer  (Zod, by input type)     │
│   ├─ Storage       (better-sqlite3)         │
│   └─ Config        (TOML)                   │
└─────────────────────────────────────────────┘
```

## Development

```bash
pnpm install
pnpm -r build
pnpm -r test          # 65+ unit + integration tests
pnpm --filter @hidetoxic/inspirer dev "hello"   # iterate without rebuilding
```

The full design doc lives at [`docs/superpowers/specs/2026-04-26-inspirer-design.md`](./docs/superpowers/specs/2026-04-26-inspirer-design.md). Release process is documented in [`RELEASING.md`](./RELEASING.md).

## License

[MIT](./LICENSE) © hidetoxic
