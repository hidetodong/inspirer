# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] — 2026-04-29

Initial public release.

### Features
- One-shot mode: `inspirer "<query>"` prints a structured card and exits.
- Persistent TUI mode: split-pane history + detail view with full keyboard navigation.
- Idiomatic-translation mode (`e`): describe in Chinese, get ranked target-language candidates, multi-select with Space, batch-lookup with Enter.
- Floating, centered search overlay (`/`) with live filtering of history.
- Force language with `--lang` flag or the `l` key (cycles through en / ja / zh / ko / de / fr / es).
- Force input type with `--type word|phrase|sentence`.
- Force re-query with `--refresh` (replaces the previous entry instead of stacking).
- Foldable 地道表达 sub-groups in the history list (`z`).
- Favorite (`f`), delete with confirm (`d`), help overlay (`?`).
- Alt-screen buffer for the persistent mode so it doesn't pollute scrollback.

### Core
- `lookup()` with input-type detection, schema selection, Anthropic tool-use call, Zod validation, cache + history in one path.
- `suggestExpressions()` for the idiomatic-translation flow.
- SQLite history with cache, favorites, source-kind/source-query tagging for grouping.
- TOML config at `~/.inspirer/config.toml`; data dir overridable via `INSPIRER_HOME`.
- Pluggable LLM provider interface; ships with an Anthropic implementation.

[Unreleased]: https://github.com/hidetodong/inspirer/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/hidetodong/inspirer/releases/tag/v0.1.0
