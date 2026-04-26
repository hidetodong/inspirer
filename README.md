# Inspirer

A TUI dictionary tool. Query any word/phrase/sentence (any language → Chinese explanation), powered by an LLM.

Two packages:
- `@inspirer/core` — pure query logic, provider abstraction, SQLite history, config. Reusable from any frontend.
- `@inspirer/tui` — Ink-based TUI, supporting one-shot and persistent modes.

## Setup

    pnpm install
    pnpm -r build
    export ANTHROPIC_API_KEY=sk-ant-...

## Usage

One-shot:

    pnpm --filter @inspirer/tui exec node dist/cli.js "hello"
    pnpm --filter @inspirer/tui exec node dist/cli.js "break a leg" --type phrase
    pnpm --filter @inspirer/tui exec node dist/cli.js "How are you?" --refresh

Persistent (TUI):

    pnpm --filter @inspirer/tui exec node dist/cli.js

Or, after `pnpm link --global` from the tui package:

    inspirer "hello"
    inspirer

## Configuration

`~/.inspirer/config.toml` controls default provider/model and which fields to display.
Override the data directory via `INSPIRER_HOME`.

API keys are read **only** from environment variables (e.g. `ANTHROPIC_API_KEY`).

## Design

See `docs/superpowers/specs/2026-04-26-inspirer-design.md`.
