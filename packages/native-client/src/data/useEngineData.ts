import { useEffect, useEffectEvent, useState } from 'react';

import { on } from '@actual-app/core/native';

type Options = {
  /** Loads again when one of these tables changes, here or through a sync. */
  tables: string[];
  /** Also loads again when budget figures are recalculated. */
  followsBudget?: boolean;
};

/**
 * Loads something from the engine and keeps it up to date. `key` says what is
 * being loaded: a different key loads right away, and the old data stays
 * visible until the new data is there.
 */
export function useEngineData<T>(
  key: string,
  load: () => Promise<T>,
  { tables, followsBudget = false }: Options,
): T | null {
  const [data, setData] = useState<T | null>(null);
  const loadLatest = useEffectEvent(load);
  const dependsOn = useEffectEvent((changed: string[]) =>
    changed.some(table => tables.includes(table)),
  );

  useEffect(() => {
    let isActive = true;
    let latestRequest = 0;
    let timer: ReturnType<typeof setTimeout> | null = null;

    async function reload() {
      timer = null;
      const request = ++latestRequest;
      try {
        const result = await loadLatest();
        if (isActive && request === latestRequest) {
          // Not `setData(result)`: React would call a result that is a function
          setData(() => result);
        }
      } catch (error) {
        // Also happens when the budget is closed while a screen still loads
        console.warn(`Could not load ${key}`, error);
      }
    }

    // One change can set off many events
    function scheduleReload() {
      timer ??= setTimeout(() => void reload(), 30);
    }

    void reload();
    const unlisten = [
      on('sync-event', event => {
        if (
          (event.type === 'applied' || event.type === 'success') &&
          dependsOn(event.tables)
        ) {
          scheduleReload();
        }
      }),
      on('undo-event', scheduleReload),
      ...(followsBudget ? [on('cells-changed', scheduleReload)] : []),
    ];

    return () => {
      isActive = false;
      if (timer) {
        clearTimeout(timer);
      }
      unlisten.forEach(stop => stop());
    };
  }, [key, followsBudget]);

  return data;
}
