import { useState, useCallback } from 'react';
import { suggestExpressions, type SuggestOptions, type SuggestResult } from '@hidetoxic/inspirer-core';

export interface UseExpressionsState {
  loading: boolean;
  error: string | null;
  result: SuggestResult | null;
}

export function useExpressions(): UseExpressionsState & {
  run: (opts: SuggestOptions) => Promise<SuggestResult | null>;
  clear: () => void;
} {
  const [state, setState] = useState<UseExpressionsState>({ loading: false, error: null, result: null });

  const run = useCallback(async (opts: SuggestOptions) => {
    setState({ loading: true, error: null, result: null });
    try {
      const result = await suggestExpressions(opts);
      setState({ loading: false, error: null, result });
      return result;
    } catch (e) {
      setState({ loading: false, error: e instanceof Error ? e.message : String(e), result: null });
      return null;
    }
  }, []);

  const clear = useCallback(() => {
    setState({ loading: false, error: null, result: null });
  }, []);

  return { ...state, run, clear };
}
