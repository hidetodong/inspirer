import { describe, it, expect, beforeEach } from 'vitest';
import { registerProvider, getProvider, listProviders, _resetRegistry } from '../src/providers/registry';
import type { LLMProvider } from '../src/providers/types';

const fake: LLMProvider = {
  id: 'fake',
  defaultModel: 'fake-1',
  async query() { return { data: {}, modelUsed: 'fake-1' }; },
  async suggestExpressions() { return { data: {}, modelUsed: 'fake-1' }; },
};

beforeEach(() => _resetRegistry());

describe('provider registry', () => {
  it('registers and retrieves provider', () => {
    registerProvider(fake);
    expect(getProvider('fake')).toBe(fake);
  });

  it('throws on unknown provider id', () => {
    expect(() => getProvider('nope')).toThrow(/unknown provider/i);
  });

  it('listProviders returns ids', () => {
    registerProvider(fake);
    expect(listProviders()).toContain('fake');
  });
});
