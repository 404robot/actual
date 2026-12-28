// What the iOS and Android app has to provide for the engine to run.
//
// loot-core cannot import React Native modules itself: that would tie the
// `native` build to one runtime and leave nothing to test it with. Instead the
// app hands these capabilities over once, before `initApp`. Tests hand over
// Node versions of the same thing.

export type NativeSqlValue = string | number | null;

export type NativeRunResult = { changes: number; insertId: number };

export type NativeStatement = {
  all(params: NativeSqlValue[]): Array<Record<string, NativeSqlValue>>;
  run(params: NativeSqlValue[]): NativeRunResult;
};

export type NativeDatabase = {
  prepare(sql: string): NativeStatement;
  exec(sql: string): void;
  createFunction(
    name: string,
    argCount: number,
    fn: (...args: NativeSqlValue[]) => NativeSqlValue,
  ): void;
  close(): void;
};

// Paths are plain absolute paths ("/data/..."), never "file://" URLs
export type NativeFileSystem = {
  list(path: string): string[];
  exists(path: string): boolean;
  isDirectory(path: string): boolean;
  mkdir(path: string): void;
  readText(path: string): Promise<string>;
  readBytes(path: string): Promise<Uint8Array>;
  // Must replace the file atomically: a crash half-way through may not leave
  // a truncated one behind
  write(path: string, contents: string | Uint8Array): Promise<void>;
  copy(from: string, to: string): Promise<void>;
  removeFile(path: string): void;
  removeDirectory(path: string): void;
  modifiedTime(path: string): Date;
};

// Backed by the iOS Keychain and the Android Keystore
export type NativeSecureStore = {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
};

export type NativeHost = {
  dataDir: string;
  // Holds copies of the database while one is uploaded or exported
  cacheDir: string;
  openDatabase(path: string): NativeDatabase;
  files: NativeFileSystem;
  secureStore: NativeSecureStore;
  fetch: typeof globalThis.fetch;
};

let host: NativeHost | null = null;

export function setNativeHost(newHost: NativeHost) {
  host = newHost;
}

export function getNativeHost(): NativeHost {
  if (!host) {
    throw new Error('setNativeHost must be called before the engine is used');
  }
  return host;
}
