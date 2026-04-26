import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { loadConfig, saveConfig, defaultConfig } from '../src/config';

let tmp: string;

beforeEach(() => {
  tmp = mkdtempSync(path.join(tmpdir(), 'inspirer-cfg-'));
  process.env.INSPIRER_HOME = tmp;
});

afterEach(() => {
  delete process.env.INSPIRER_HOME;
  rmSync(tmp, { recursive: true, force: true });
});

describe('config', () => {
  it('returns defaults when file does not exist', async () => {
    const c = await loadConfig();
    expect(c).toEqual(defaultConfig());
  });

  it('persists patches via saveConfig', async () => {
    const updated = await saveConfig({ defaultModel: 'claude-haiku-4-5-20251001' });
    expect(updated.defaultModel).toBe('claude-haiku-4-5-20251001');
    const reread = await loadConfig();
    expect(reread.defaultModel).toBe('claude-haiku-4-5-20251001');
    expect(reread.defaultProvider).toBe(defaultConfig().defaultProvider);
  });

  it('merges nested display.fields override', async () => {
    await saveConfig({ display: { fields: ['translationZh'] } });
    const c = await loadConfig();
    expect(c.display.fields).toEqual(['translationZh']);
  });
});
