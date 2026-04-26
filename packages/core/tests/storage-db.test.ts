import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { openDb, closeDb } from '../src/storage/db';

let tmp: string;

beforeEach(() => {
  tmp = mkdtempSync(path.join(tmpdir(), 'inspirer-db-'));
  process.env.INSPIRER_HOME = tmp;
});

afterEach(() => {
  closeDb();
  delete process.env.INSPIRER_HOME;
  rmSync(tmp, { recursive: true, force: true });
});

describe('storage/db', () => {
  it('creates entries table on first open', () => {
    const db = openDb();
    const row = db.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name='entries'`).get();
    expect(row).toBeTruthy();
  });

  it('is idempotent — calling openDb twice does not error', () => {
    openDb();
    expect(() => openDb()).not.toThrow();
  });
});
