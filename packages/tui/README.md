# @hidetoxic/inspirer

The TUI CLI for [Inspirer](https://github.com/hidetodong/inspirer) — a terminal dictionary that turns any word, phrase, or sentence into a structured Chinese explanation via an LLM.

```bash
npm install -g @hidetoxic/inspirer
```

This installs the `inspirer` command. See the [project README](https://github.com/hidetodong/inspirer#readme) for the full feature tour, screenshots, and key bindings.

## Usage

```bash
# one-shot
inspirer "serendipity"
inspirer "break a leg" --type phrase
inspirer "How are you?" --refresh
inspirer "頑張って" --lang ja

# persistent TUI
inspirer
```

## Configuration

Reads `~/.inspirer/config.toml`. Override the data directory with `INSPIRER_HOME`. See the [project README's Configuration section](https://github.com/hidetodong/inspirer#configuration) for the full schema.

```toml
default_provider = "anthropic"
default_model    = "claude-opus-4-7"

[providers.anthropic]
apiKey = "sk-ant-..."
```

## Embedding

If you want to build your own frontend (web, browser extension, Raycast, …) on top of the same query/cache/history layer, depend on [`@hidetoxic/inspirer-core`](https://www.npmjs.com/package/@hidetoxic/inspirer-core) directly instead.

## License

MIT © hidetoxic
