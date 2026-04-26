import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { openDb, closeDb } from '../src/storage/db';
import { insertEntry } from '../src/storage/history';
import { getCached } from '../src/storage/cache';
import type { ResultFields } from '../src/schema/fields';

let tmp: string;

beforeEach(() => {
  tmp = mkdtempSync(path.join(tmpdir(), 'inspirer-cache-'));
  process.env.INSPIRER_HOME = tmp;
  openDb();
});
afterEach(() => {
  closeDb();
  delete process.env.INSPIRER_HOME;
  rmSync(tmp, { recursive: true, force: true });
});

const fields = (): ResultFields => ({
  original: 'hello', detectedLanguage: 'en', inputType: 'word',
  senses: [{ definitionZh: '你好' }], translationZh: '你好',
});

describe('cache', () => {
  it('returns null when no entry matches', () => {
    expect(getCached({ inputNormalized: 'hello', providerId: 'p', modelId: 'm' })).toBeNull();
  });

  it('returns most recent matching entry', async () => {
    insertEntry({ input: 'hello', inputNormalized: 'hello', inputType: 'word', detectedLanguage: 'en', providerId: 'p', modelId: 'm', fields: fields() });
    await new Promise((r) => setTimeout(r, 5));
    const newId = insertEntry({ input: 'hello', inputNormalized: 'hello', inputType: 'word', detectedLanguage: 'en', providerId: 'p', modelId: 'm', fields: fields() });
    const hit = getCached({ inputNormalized: 'hello', providerId: 'p', modelId: 'm' });
    expect(hit?.id).toBe(newId);
  });

  it('discriminates by provider/model', () => {
    insertEntry({ input: 'hello', inputNormalized: 'hello', inputType: 'word', detectedLanguage: 'en', providerId: 'p', modelId: 'm', fields: fields() });
    expect(getCached({ inputNormalized: 'hello', providerId: 'other', modelId: 'm' })).toBeNull();
  });

  it('ignores suggest-flow entries (so they cannot be returned to lookup queries)', () => {
    insertEntry({
      input: 'You got this!', inputNormalized: 'you got this!', inputType: 'sentence',
      detectedLanguage: 'en', providerId: 'p', modelId: 'm', fields: fields(),
      sourceKind: 'suggest', sourceQuery: '加油',
    });
    expect(getCached({ inputNormalized: 'you got this!', providerId: 'p', modelId: 'm' })).toBeNull();
  });

  it('returns lookup-flow entries even when a suggest-flow entry exists for the same input', async () => {
    insertEntry({
      input: 'Hang in there', inputNormalized: 'hang in there', inputType: 'phrase',
      detectedLanguage: 'en', providerId: 'p', modelId: 'm', fields: fields(),
      sourceKind: 'suggest', sourceQuery: '加油',
    });
    await new Promise((r) => setTimeout(r, 5));
    const lookupId = insertEntry({
      input: 'Hang in there', inputNormalized: 'hang in there', inputType: 'phrase',
      detectedLanguage: 'en', providerId: 'p', modelId: 'm', fields: fields(),
    });
    const hit = getCached({ inputNormalized: 'hang in there', providerId: 'p', modelId: 'm' });
    expect(hit?.id).toBe(lookupId);
  });
});
