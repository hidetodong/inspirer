import { useEffect, useState, useCallback } from 'react';
import { getHistory, type EntryRow } from '@hidetoxic/inspirer-core';

export function useHistory(search: string): {
  entries: EntryRow[];
  refresh: () => void;
} {
  const [entries, setEntries] = useState<EntryRow[]>([]);

  const refresh = useCallback(() => {
    setEntries(getHistory({ search: search || undefined }));
  }, [search]);

  useEffect(() => { refresh(); }, [refresh]);

  return { entries, refresh };
}
