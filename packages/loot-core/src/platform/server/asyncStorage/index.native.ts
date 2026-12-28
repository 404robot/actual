import * as fs from '#platform/server/fs';
import { logger } from '#platform/server/log';
import { getNativeHost } from '#platform/server/native-host';
import type { GlobalPrefsJson } from '#types/prefs';

import type * as T from './index-types';

// The session token and the end-to-end encryption keys go to the system's
// secure storage. Everything else is a plain file, like on desktop.
const SECURE_KEYS = [
  'user-token',
  'encrypt-keys',
] as const satisfies ReadonlyArray<keyof GlobalPrefsJson>;

function isSecure(key: keyof GlobalPrefsJson): boolean {
  return (SECURE_KEYS as readonly string[]).includes(key);
}

type Store = Record<string, unknown>;

let loading: Promise<Store> | null = null;
let persisted = true;
let pendingSave: Promise<void> = Promise.resolve();

const getStorePath = () =>
  fs.join(getNativeHost().dataDir, 'global-store.json');

async function readStore(): Promise<Store> {
  const path = getStorePath();
  if (!(await fs.exists(path))) {
    return {};
  }
  const contents = await fs.readFile(path);
  try {
    const parsed: unknown = JSON.parse(contents);
    if (
      parsed === null ||
      typeof parsed !== 'object' ||
      Array.isArray(parsed)
    ) {
      throw new Error('Global preferences are not a JSON object');
    }
    return parsed as Store;
  } catch (error) {
    logger.error('Could not parse global preferences, using defaults', error);
    await fs.writeFile(`${path}.corrupt`, contents);
    return {};
  }
}

function getStore(): Promise<Store> {
  loading ??= persisted ? readStore() : Promise.resolve({});
  return loading;
}

// Writes are queued so that an older snapshot never lands after a newer one
function save(): Promise<void> {
  if (!persisted) {
    return Promise.resolve();
  }
  const write = async () => {
    await fs.writeFile(getStorePath(), JSON.stringify(await getStore()));
  };
  pendingSave = pendingSave.then(write, write);
  return pendingSave;
}

export const init: T.Init = function ({ persist = true } = {}) {
  persisted = persist;
  loading = null;
};

export async function getItem<K extends keyof GlobalPrefsJson>(
  key: K,
): Promise<GlobalPrefsJson[K]> {
  if (persisted && isSecure(key)) {
    const value = await getNativeHost().secureStore.get(key);
    return (value ?? undefined) as GlobalPrefsJson[K];
  }
  return (await getStore())[key] as GlobalPrefsJson[K];
}

export async function multiSet<K extends keyof GlobalPrefsJson>(
  keyValues: Array<[K, GlobalPrefsJson[K]]>,
): Promise<void> {
  const store = await getStore();
  let hasPlainChange = false;
  for (const [key, value] of keyValues) {
    if (persisted && isSecure(key)) {
      if (value == null || value === '') {
        await getNativeHost().secureStore.remove(key);
      } else {
        await getNativeHost().secureStore.set(key, String(value));
      }
    } else {
      store[key] = value;
      hasPlainChange = true;
    }
  }
  if (hasPlainChange) {
    await save();
  }
}

export const setItem: T.SetItem = (key, value) => multiSet([[key, value]]);

export async function multiRemove(
  keys: Array<keyof GlobalPrefsJson>,
): Promise<void> {
  await multiSet(keys.map(key => [key, undefined]));
}

export const removeItem: T.RemoveItem = key => multiRemove([key]);

export async function multiGet<K extends readonly (keyof GlobalPrefsJson)[]>(
  keys: K,
): Promise<{ [P in K[number]]: GlobalPrefsJson[P] }> {
  const entries = await Promise.all(
    keys.map(async key => [key, await getItem(key)] as const),
  );
  return Object.fromEntries(entries) as {
    [P in K[number]]: GlobalPrefsJson[P];
  };
}
