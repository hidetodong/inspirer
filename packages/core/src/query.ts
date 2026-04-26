import { detectInputType } from './input-type.js';
import { schemaForInputType } from './schema/by-type.js';
import type { ResultFields, InputType } from './schema/fields.js';
import { getProvider } from './providers/registry.js';
import { getCached } from './storage/cache.js';
import { insertEntry, getEntryById, type EntryRow } from './storage/history.js';
import { loadConfig } from './config/index.js';

export interface LookupOptions {
  input: string;
  inputType?: InputType;
  forceRefresh?: boolean;
  providerId?: string;
  modelId?: string;
}

export interface LookupResult {
  id: string;
  input: string;
  inputType: InputType;
  detectedLanguage: string;
  fields: ResultFields;
  meta: {
    provider: string;
    model: string;
    createdAt: number;
    cached: boolean;
  };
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
    fields: row.fields,
    meta: {
      provider: row.providerId,
      model: row.modelId,
      createdAt: row.createdAt,
      cached,
    },
  };
}

export async function lookup(opts: LookupOptions): Promise<LookupResult> {
  const cfg = await loadConfig();
  const inputType = opts.inputType ?? detectInputType(opts.input);
  const providerId = opts.providerId ?? cfg.defaultProvider;
  const modelId = opts.modelId ?? cfg.defaultModel;
  const inputNormalized = normalize(opts.input, inputType);

  if (!opts.forceRefresh) {
    const cached = getCached({ inputNormalized, providerId, modelId });
    if (cached) return rowToResult(cached, true);
  }

  const provider = getProvider(providerId);
  const schema = schemaForInputType(inputType);
  const { data, modelUsed: _modelUsed } = await provider.query({
    input: opts.input,
    inputType,
    schema,
    model: modelId,
  });

  const fields = schema.parse(data) as ResultFields;
  const id = insertEntry({
    input: opts.input,
    inputNormalized,
    inputType,
    detectedLanguage: fields.detectedLanguage ?? null,
    providerId,
    modelId,
    fields,
  });
  const row = getEntryById(id);
  if (!row) throw new Error('Failed to retrieve newly inserted entry');
  return rowToResult(row, false);
}
