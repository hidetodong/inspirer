import { useState, useCallback } from 'react';
import { lookup, type LookupOptions, type LookupResult } from '@hidetoxic/inspirer-core';

export interface UseLookupState {
  loading: boolean;
  error: string | null;
  result: LookupResult | null;
}

export function useLookup(): UseLookupState & {
  run: (opts: LookupOptions) => Promise<LookupResult | null>;
} {
  const [state, setState] = useState<UseLookupState>({ loading: false, error: null, result: null });

  const run = useCallback(async (opts: LookupOptions) => {
    setState({ loading: true, error: null, result: null });
    try {
      const result = await lookup(opts);
      setState({ loading: false, error: null, result });
      return result;
    } catch (e) {
      setState({ loading: false, error: e instanceof Error ? e.message : String(e), result: null });
      return null;
    }
  }, []);

  return { ...state, run };
}
