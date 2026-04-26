import type { LLMProvider } from './types.js';

const providers = new Map<string, LLMProvider>();

export function registerProvider(p: LLMProvider): void {
  providers.set(p.id, p);
}

export function getProvider(id: string): LLMProvider {
  const p = providers.get(id);
  if (!p) throw new Error(`Unknown provider: ${id}`);
  return p;
}

export function listProviders(): string[] {
  return [...providers.keys()];
}

export function _resetRegistry(): void {
  providers.clear();
}
