import { useEffect, useState, useCallback } from 'react';
import { getById, type EntryRow } from '@hidetoxic/inspirer-core';

export function useEntry(id: string | null): {
  entry: EntryRow | null;
  refresh: () => void;
} {
  const [entry, setEntry] = useState<EntryRow | null>(null);

  const refresh = useCallback(() => {
    setEntry(id ? getById(id) : null);
  }, [id]);

  useEffect(() => { refresh(); }, [refresh]);

  return { entry, refresh };
}
