import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { describeError } from './describe-error';

/**
 * For buttons that start something that takes a while and can fail. Only one
 * thing runs at a time; `running` is the name it was started with.
 */
export function useAction() {
  const { t } = useTranslation();
  const [running, setRunning] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run<T extends { error?: string }>(
    name: string,
    action: () => Promise<T>,
  ): Promise<T | null> {
    if (running) {
      return null;
    }
    setRunning(name);
    setError(null);
    const result = await action().catch((thrown: unknown) => {
      console.error(`Could not ${name}`, thrown);
      return { error: 'unknown' } as T;
    });
    setRunning(null);
    if (result.error) {
      setError(describeError(t, result.error));
      return null;
    }
    return result;
  }

  return { run, running, error };
}
