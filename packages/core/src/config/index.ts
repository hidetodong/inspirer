import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { parse, stringify } from 'smol-toml';
import { configPath, inspirerHome } from '../paths';

export interface Config {
  defaultProvider: string;
  defaultModel: string;
  display: { fields: string[] };
  ui: { language: string };
}

export function defaultConfig(): Config {
  return {
    defaultProvider: 'anthropic',
    defaultModel: 'claude-opus-4-7',
    display: {
      fields: [
        'pronunciation','senses','translationZh','examples',
        'synonyms','collocations','etymology','grammar',
        'cultural','mnemonic','difficulty',
      ],
    },
    ui: { language: 'zh-CN' },
  };
}

export async function loadConfig(): Promise<Config> {
  const file = configPath();
  if (!existsSync(file)) return defaultConfig();
  const raw = await readFile(file, 'utf8');
  const parsed = parse(raw) as Partial<Config>;
  return mergeWithDefaults(parsed);
}

export async function saveConfig(patch: Partial<Config>): Promise<Config> {
  const current = await loadConfig();
  const next = mergeWithDefaults({ ...current, ...patch, display: { ...current.display, ...(patch.display ?? {}) }, ui: { ...current.ui, ...(patch.ui ?? {}) } });
  await mkdir(inspirerHome(), { recursive: true });
  await writeFile(configPath(), stringify(next as Record<string, unknown>), 'utf8');
  return next;
}

function mergeWithDefaults(p: Partial<Config>): Config {
  const d = defaultConfig();
  return {
    defaultProvider: p.defaultProvider ?? d.defaultProvider,
    defaultModel: p.defaultModel ?? d.defaultModel,
    display: { fields: p.display?.fields ?? d.display.fields },
    ui: { language: p.ui?.language ?? d.ui.language },
  };
}
