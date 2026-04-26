export { lookup, type LookupOptions, type LookupResult } from './query.js';
export {
  suggestExpressions,
  type SuggestOptions,
  type SuggestResult,
} from './suggest.js';
export {
  ExpressionSuggestionsSchema,
  ExpressionCandidateSchema,
  ExpressionRegisterSchema,
  type ExpressionCandidate,
  type ExpressionSuggestions,
  type ExpressionRegister,
} from './schema/suggestions.js';
export {
  listEntries as getHistory,
  getEntryById as getById,
  toggleFavorite,
  deleteEntry,
  type EntryRow,
  type SourceKind,
} from './storage/history.js';
export { loadConfig, saveConfig, defaultConfig, type Config } from './config/index.js';
export {
  registerProvider,
  getProvider,
  listProviders,
} from './providers/registry.js';
export type { LLMProvider } from './providers/types.js';
export { createAnthropicProvider } from './providers/anthropic.js';
export {
  FieldsSchema,
  type ResultFields,
  type InputType,
} from './schema/fields.js';
export { detectInputType } from './input-type.js';
