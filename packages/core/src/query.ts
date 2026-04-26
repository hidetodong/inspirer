import { detectInputType } from './input-type.js';
import { schemaForInputType } from './schema/by-type.js';
import type { ResultFields, InputType } from './schema/fields.js';
import { getProvider } from './providers/registry.js';
import { getCached } from './storage/cache.js';
import { insertEntry, getEntryById, type EntryRow, type SourceKind } from './storage/history.js';
import { loadConfig } from './config/index.js';

export interface LookupOptions {
  input: string;
  inputType?: InputType;
  language?: string | null;
  forceRefresh?: boolean;
  providerId?: string;
  modelId?: string;
  sourceKind?: SourceKind;
  sourceQuery?: string | null;
}

export interface LookupResult {
  id: string;
  input: string;
  inputType: InputType;
  detectedLanguage: string;
  forcedLanguage: string | null;
  fields: ResultFields;
  meta: {
    provider: string;
    model: string;
    createdAt: number;
    cached: boolean;
  };
  sourceKind: SourceKind;
  sourceQuery: string | null;
}

function normalize(input: string, type: InputType): string {
  const trimmed = input.trim();
  return type === 'sentence' ? trimmed : trimmed.toLowerCase();
}

function rowToResult(row: EntryRow, cached: boolean): LookupResult {
  return {
    id: row.id,
    input: row.input,
    inputType: row.inputType,
    detectedLanguage: row.detectedLanguage ?? '',
    forcedLanguage: row.forcedLanguage,
    fields: row.fields,
    meta: {
      provider: row.providerId,
      model: row.modelId,
      createdAt: row.createdAt,
      cached,
    },
    sourceKind: row.sourceKind,
    sourceQuery: row.sourceQuery,
  };
}

export async function lookup(opts: LookupOptions): Promise<LookupResult> {
  const cfg = await loadConfig();
  const inputType = opts.inputType ?? detectInputType(opts.input);
  const providerId = opts.providerId ?? cfg.defaultProvider;
  const modelId = opts.modelId ?? cfg.defaultModel;
  const forcedLanguage = opts.language ?? null;
  const inputNormalized = normalize(opts.input, inputType);
  const sourceKind: SourceKind = opts.sourceKind ?? 'lookup';
  const sourceQuery = opts.sourceQuery ?? null;

  // Cache only applies to the regular lookup flow. Suggest-flow picks always
  // create a fresh entry tagged with their Chinese source query so they group
  // correctly under 地道表达 even when the same expression already exists.
  if (!opts.forceRefresh && sourceKind === 'lookup') {
    const cached = getCached({ inputNormalized, providerId, modelId, forcedLanguage });
    if (cached) return rowToResult(cached, true);
  }

  const provider = getProvider(providerId);
  const schema = schemaForInputType(inputType);
  const { data, modelUsed: _modelUsed } = await provider.query({
    input: opts.input,
    inputType,
    schema,
    model: modelId,
    forcedLanguage,
  });

  const fields = schema.parse(data) as ResultFields;
  const id = insertEntry({
    input: opts.input,
    inputNormalized,
    inputType,
    detectedLanguage: fields.detectedLanguage ?? null,
    forcedLanguage,
    providerId,
    modelId,
    fields,
    sourceKind,
    sourceQuery,
  });
  const row = getEntryById(id);
  if (!row) throw new Error('Failed to retrieve newly inserted entry');
  return rowToResult(row, false);
}
