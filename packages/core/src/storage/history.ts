import { nanoid } from 'nanoid';
import { openDb } from './db.js';
import type { ResultFields, InputType } from '../schema/fields.js';

export type SourceKind = 'lookup' | 'suggest';

export interface EntryRow {
  id: string;
  input: string;
  inputNormalized: string;
  inputType: InputType;
  detectedLanguage: string | null;
  forcedLanguage: string | null;
  providerId: string;
  modelId: string;
  fields: ResultFields;
  isFavorite: boolean;
  createdAt: number;
  sourceKind: SourceKind;
  sourceQuery: string | null;
}

export interface InsertEntryInput {
  input: string;
  inputNormalized: string;
  inputType: InputType;
  detectedLanguage: string | null;
  forcedLanguage?: string | null;
  providerId: string;
  modelId: string;
  fields: ResultFields;
  sourceKind?: SourceKind;
  sourceQuery?: string | null;
}

export function insertEntry(input: InsertEntryInput): string {
  const db = openDb();
  const id = nanoid();
  db.prepare(`
    INSERT INTO entries
      (id, input, input_normalized, input_type, detected_language, forced_language,
       provider_id, model_id, fields_json, created_at, source_kind, source_query)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    input.input,
    input.inputNormalized,
    input.inputType,
    input.detectedLanguage,
    input.forcedLanguage ?? null,
    input.providerId,
    input.modelId,
    JSON.stringify(input.fields),
    Date.now(),
    input.sourceKind ?? 'lookup',
    input.sourceQuery ?? null
  );
  return id;
}

export function getEntryById(id: string): EntryRow | null {
  const db = openDb();
  const row = db.prepare(`SELECT * FROM entries WHERE id = ?`).get(id) as RawRow | undefined;
  return row ? rowToEntry(row) : null;
}

export interface ListOptions {
  search?: string;
  favoriteOnly?: boolean;
  limit?: number;
  offset?: number;
}

export function listEntries(opts: ListOptions): EntryRow[] {
  const db = openDb();
  const where: string[] = [];
  const params: unknown[] = [];
  if (opts.search) {
    where.push(`input LIKE ?`);
    params.push(`%${opts.search}%`);
  }
  if (opts.favoriteOnly) {
    where.push(`is_favorite = 1`);
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const limit = opts.limit ?? 200;
  const offset = opts.offset ?? 0;
  const rows = db.prepare(`
    SELECT * FROM entries ${whereSql}
    ORDER BY created_at DESC
    LIMIT ? OFFSET ?
  `).all(...params, limit, offset) as RawRow[];
  return rows.map(rowToEntry);
}

export function toggleFavorite(id: string): boolean {
  const db = openDb();
  const now = db.prepare(`SELECT is_favorite FROM entries WHERE id = ?`).get(id) as { is_favorite: number } | undefined;
  if (!now) throw new Error(`Entry not found: ${id}`);
  const next = now.is_favorite ? 0 : 1;
  db.prepare(`UPDATE entries SET is_favorite = ? WHERE id = ?`).run(next, id);
  return next === 1;
}

export function deleteEntry(id: string): void {
  const db = openDb();
  db.prepare(`DELETE FROM entries WHERE id = ?`).run(id);
}

interface RawRow {
  id: string;
  input: string;
  input_normalized: string;
  input_type: InputType;
  detected_language: string | null;
  forced_language: string | null;
  provider_id: string;
  model_id: string;
  fields_json: string;
  is_favorite: number;
  created_at: number;
  source_kind: string | null;
  source_query: string | null;
}

function rowToEntry(row: RawRow): EntryRow {
  const sk = row.source_kind === 'suggest' ? 'suggest' : 'lookup';
  return {
    id: row.id,
    input: row.input,
    inputNormalized: row.input_normalized,
    inputType: row.input_type,
    detectedLanguage: row.detected_language,
    forcedLanguage: row.forced_language ?? null,
    providerId: row.provider_id,
    modelId: row.model_id,
    fields: JSON.parse(row.fields_json) as ResultFields,
    isFavorite: row.is_favorite === 1,
    createdAt: row.created_at,
    sourceKind: sk,
    sourceQuery: row.source_query ?? null,
  };
}
