import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { openDb, closeDb } from '../src/storage/db';
import {
  insertEntry, getEntryById, listEntries, toggleFavorite, deleteEntry,
} from '../src/storage/history';
import type { ResultFields } from '../src/schema/fields';

let tmp: string;

beforeEach(() => {
  tmp = mkdtempSync(path.join(tmpdir(), 'inspirer-hist-'));
  process.env.INSPIRER_HOME = tmp;
  openDb();
});

afterEach(() => {
  closeDb();
  delete process.env.INSPIRER_HOME;
  rmSync(tmp, { recursive: true, force: true });
});

const sampleFields = (override: Partial<ResultFields> = {}): ResultFields => ({
  original: 'hello',
  detectedLanguage: 'en',
  inputType: 'word',
  senses: [{ definitionZh: '你好' }],
  translationZh: '你好',
  ...override,
});

describe('history', () => {
  it('insertEntry returns id and round-trips via getEntryById', () => {
    const id = insertEntry({
      input: 'hello',
      inputNormalized: 'hello',
      inputType: 'word',
      detectedLanguage: 'en',
      providerId: 'anthropic',
      modelId: 'claude-opus-4-7',
      fields: sampleFields(),
    });
    expect(id).toMatch(/^[A-Za-z0-9_-]+$/);
    const got = getEntryById(id);
    expect(got?.input).toBe('hello');
    expect(got?.fields.translationZh).toBe('你好');
  });

  it('listEntries returns most-recent first', async () => {
    insertEntry({ input: 'a', inputNormalized: 'a', inputType: 'word', detectedLanguage: 'en', providerId: 'x', modelId: 'y', fields: sampleFields({ original: 'a' }) });
    await new Promise((r) => setTimeout(r, 5));
    insertEntry({ input: 'b', inputNormalized: 'b', inputType: 'word', detectedLanguage: 'en', providerId: 'x', modelId: 'y', fields: sampleFields({ original: 'b' }) });
    const list = listEntries({});
    expect(list.map((e) => e.input)).toEqual(['b', 'a']);
  });

  it('listEntries supports search and favoriteOnly', () => {
    const id1 = insertEntry({ input: 'apple', inputNormalized: 'apple', inputType: 'word', detectedLanguage: 'en', providerId: 'x', modelId: 'y', fields: sampleFields({ original: 'apple' }) });
    insertEntry({ input: 'banana', inputNormalized: 'banana', inputType: 'word', detectedLanguage: 'en', providerId: 'x', modelId: 'y', fields: sampleFields({ original: 'banana' }) });
    toggleFavorite(id1);
    expect(listEntries({ search: 'app' }).map((e) => e.input)).toEqual(['apple']);
    expect(listEntries({ favoriteOnly: true }).map((e) => e.input)).toEqual(['apple']);
  });

  it('toggleFavorite flips state', () => {
    const id = insertEntry({ input: 'x', inputNormalized: 'x', inputType: 'word', detectedLanguage: 'en', providerId: 'p', modelId: 'm', fields: sampleFields() });
    expect(toggleFavorite(id)).toBe(true);
    expect(toggleFavorite(id)).toBe(false);
  });

  it('deleteEntry removes the row', () => {
    const id = insertEntry({ input: 'x', inputNormalized: 'x', inputType: 'word', detectedLanguage: 'en', providerId: 'p', modelId: 'm', fields: sampleFields() });
    deleteEntry(id);
    expect(getEntryById(id)).toBeNull();
  });

  it('defaults sourceKind to "lookup" with null sourceQuery', () => {
    const id = insertEntry({ input: 'x', inputNormalized: 'x', inputType: 'word', detectedLanguage: 'en', providerId: 'p', modelId: 'm', fields: sampleFields() });
    const row = getEntryById(id);
    expect(row?.sourceKind).toBe('lookup');
    expect(row?.sourceQuery).toBeNull();
  });

  it('persists sourceKind="suggest" with the source Chinese query', () => {
    const id = insertEntry({
      input: 'You got this!',
      inputNormalized: 'you got this!',
      inputType: 'sentence',
      detectedLanguage: 'en',
      providerId: 'p',
      modelId: 'm',
      fields: sampleFields(),
      sourceKind: 'suggest',
      sourceQuery: '加油',
    });
    const row = getEntryById(id);
    expect(row?.sourceKind).toBe('suggest');
    expect(row?.sourceQuery).toBe('加油');
  });
});
