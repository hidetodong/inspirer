import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { closeDb } from '../src/storage/db';
import { lookup } from '../src/query';
import { registerProvider, _resetRegistry } from '../src/providers/registry';
import type { LLMProvider } from '../src/providers/types';

let tmp: string;

beforeEach(() => {
  tmp = mkdtempSync(path.join(tmpdir(), 'inspirer-q-'));
  process.env.INSPIRER_HOME = tmp;
  _resetRegistry();
});
afterEach(() => {
  closeDb();
  delete process.env.INSPIRER_HOME;
  rmSync(tmp, { recursive: true, force: true });
});

const fakeData = {
  original: 'hello',
  detectedLanguage: 'en',
  inputType: 'word',
  senses: [{ definitionZh: '你好' }],
  translationZh: '你好',
};

const makeProvider = (queryFn = vi.fn()): LLMProvider => ({
  id: 'fake',
  defaultModel: 'fake-1',
  query: queryFn.mockResolvedValue({ data: fakeData, modelUsed: 'fake-1' }),
  async suggestExpressions() { return { data: {}, modelUsed: 'fake-1' }; },
});

describe('lookup', () => {
  it('calls provider on cache miss and persists to history', async () => {
    const q = vi.fn();
    registerProvider(makeProvider(q));
    const r = await lookup({ input: 'hello', providerId: 'fake' });
    expect(r.fields.translationZh).toBe('你好');
    expect(r.meta.cached).toBe(false);
    expect(q).toHaveBeenCalledTimes(1);
  });

  it('returns cached result on second call', async () => {
    const q = vi.fn();
    registerProvider(makeProvider(q));
    await lookup({ input: 'hello', providerId: 'fake' });
    const r2 = await lookup({ input: 'hello', providerId: 'fake' });
    expect(r2.meta.cached).toBe(true);
    expect(q).toHaveBeenCalledTimes(1);
  });

  it('forceRefresh bypasses cache and re-queries', async () => {
    const q = vi.fn();
    registerProvider(makeProvider(q));
    await lookup({ input: 'hello', providerId: 'fake' });
    await lookup({ input: 'hello', providerId: 'fake', forceRefresh: true });
    expect(q).toHaveBeenCalledTimes(2);
  });

  it('throws when provider returns schema-invalid data', async () => {
    const bad: LLMProvider = {
      id: 'bad', defaultModel: 'x',
      async query() { return { data: { wrong: true }, modelUsed: 'x' }; },
      async suggestExpressions() { return { data: {}, modelUsed: 'x' }; },
    };
    registerProvider(bad);
    await expect(lookup({ input: 'hello', providerId: 'bad' })).rejects.toThrow();
  });
});
