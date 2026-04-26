import { openDb } from './db.js';
import type { EntryRow } from './history.js';
import type { ResultFields, InputType } from '../schema/fields.js';

export interface CacheKey {
  inputNormalized: string;
  providerId: string;
  modelId: string;
  forcedLanguage?: string | null;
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

export function getCached(key: CacheKey): EntryRow | null {
  const db = openDb();
  const row = db.prepare(`
    SELECT * FROM entries
    WHERE input_normalized = ?
      AND provider_id = ?
      AND model_id = ?
      AND forced_language IS ?
      AND source_kind = 'lookup'
    ORDER BY created_at DESC LIMIT 1
  `).get(key.inputNormalized, key.providerId, key.modelId, key.forcedLanguage ?? null) as RawRow | undefined;
  if (!row) return null;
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
    sourceKind: row.source_kind === 'suggest' ? 'suggest' : 'lookup',
    sourceQuery: row.source_query ?? null,
  };
}
