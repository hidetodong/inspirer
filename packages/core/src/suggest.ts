import { getProvider } from './providers/registry.js';
import { loadConfig } from './config/index.js';
import {
  ExpressionSuggestionsSchema,
  type ExpressionCandidate,
} from './schema/suggestions.js';

export interface SuggestOptions {
  input: string;
  targetLanguage: string;
  providerId?: string;
  modelId?: string;
}

export interface SuggestResult {
  query: string;
  sourceLanguage: string;
  targetLanguage: string;
  candidates: ExpressionCandidate[];
  meta: {
    provider: string;
    model: string;
  };
}

export async function suggestExpressions(opts: SuggestOptions): Promise<SuggestResult> {
  const cfg = await loadConfig();
  const providerId = opts.providerId ?? cfg.defaultProvider;
  const modelId = opts.modelId ?? cfg.defaultModel;

  if (!opts.input.trim()) throw new Error('suggestExpressions: input is empty');
  if (!opts.targetLanguage) throw new Error('suggestExpressions: targetLanguage is required');

  const provider = getProvider(providerId);
  const { data, modelUsed: _modelUsed } = await provider.suggestExpressions({
    input: opts.input,
    targetLanguage: opts.targetLanguage,
    schema: ExpressionSuggestionsSchema,
    model: modelId,
  });

  const parsed = ExpressionSuggestionsSchema.parse(data);
  return {
    query: parsed.query,
    sourceLanguage: parsed.sourceLanguage,
    targetLanguage: parsed.targetLanguage,
    candidates: parsed.candidates,
    meta: { provider: providerId, model: modelId },
  };
}
