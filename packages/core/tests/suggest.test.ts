import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { closeDb } from '../src/storage/db';
import { suggestExpressions } from '../src/suggest';
import { registerProvider, _resetRegistry } from '../src/providers/registry';
import type { LLMProvider } from '../src/providers/types';

let tmp: string;

beforeEach(() => {
  tmp = mkdtempSync(path.join(tmpdir(), 'inspirer-s-'));
  process.env.INSPIRER_HOME = tmp;
  _resetRegistry();
});
afterEach(() => {
  closeDb();
  delete process.env.INSPIRER_HOME;
  rmSync(tmp, { recursive: true, force: true });
});

const fakeData = {
  query: '加油',
  sourceLanguage: 'zh',
  targetLanguage: 'en',
  candidates: [
    { expression: 'You got this!', inputType: 'sentence', briefZh: '日常鼓励，最自然', register: 'casual' },
    { expression: 'Hang in there', inputType: 'phrase', briefZh: '在艰难时刻坚持下去', register: 'neutral' },
    { expression: 'Keep it up', inputType: 'phrase', briefZh: '已经做得不错继续保持', register: 'neutral' },
  ],
};

const makeProvider = (suggestFn = vi.fn()): LLMProvider => ({
  id: 'fake',
  defaultModel: 'fake-1',
  async query() { return { data: {}, modelUsed: 'fake-1' }; },
  suggestExpressions: suggestFn.mockResolvedValue({ data: fakeData, modelUsed: 'fake-1' }),
});

describe('suggestExpressions', () => {
  it('returns parsed candidates from provider', async () => {
    const fn = vi.fn();
    registerProvider(makeProvider(fn));
    const r = await suggestExpressions({ input: '加油', targetLanguage: 'en', providerId: 'fake' });
    expect(r.targetLanguage).toBe('en');
    expect(r.candidates).toHaveLength(3);
    expect(r.candidates[0]!.expression).toBe('You got this!');
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('rejects empty input', async () => {
    registerProvider(makeProvider());
    await expect(
      suggestExpressions({ input: '   ', targetLanguage: 'en', providerId: 'fake' })
    ).rejects.toThrow(/empty/);
  });

  it('rejects missing targetLanguage', async () => {
    registerProvider(makeProvider());
    await expect(
      suggestExpressions({ input: '加油', targetLanguage: '', providerId: 'fake' })
    ).rejects.toThrow(/targetLanguage/);
  });

  it('throws when provider returns schema-invalid data', async () => {
    const bad: LLMProvider = {
      id: 'bad',
      defaultModel: 'x',
      async query() { return { data: {}, modelUsed: 'x' }; },
      async suggestExpressions() { return { data: { wrong: true }, modelUsed: 'x' }; },
    };
    registerProvider(bad);
    await expect(
      suggestExpressions({ input: '加油', targetLanguage: 'en', providerId: 'bad' })
    ).rejects.toThrow();
  });
});
