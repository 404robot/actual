import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';

import type { NativeHost } from '@actual-app/core/native';
import Database from 'better-sqlite3';

/** The device's side of the engine, on Node: see src/engine/device-host.ts */
export function createNodeHost(root: string) {
  const dataDir = join(root, 'data');
  const cacheDir = join(root, 'cache');
  mkdirSync(dataDir, { recursive: true });
  mkdirSync(cacheDir, { recursive: true });

  const secrets = new Map<string, string>();
  const network = { isOnline: true };

  const host: NativeHost = {
    dataDir,
    cacheDir,
    openDatabase(path) {
      const db = new Database(path);
      return {
        prepare(sql) {
          const statement = db.prepare<unknown[], never>(sql);
          return {
            all: params => statement.all(...params),
            run(params) {
              const { changes, lastInsertRowid } = statement.run(...params);
              return { changes, insertId: Number(lastInsertRowid) };
            },
          };
        },
        exec: sql => void db.exec(sql),
        createFunction(name, argCount, fn) {
          if (fn.length > argCount) {
            throw new Error(`${name} takes more arguments than it registers`);
          }
          db.function(name, { deterministic: true, varargs: true }, fn);
        },
        close: () => void db.close(),
      };
    },
    files: {
      list: path => readdirSync(path),
      exists: path => existsSync(path),
      isDirectory: path => statSync(path).isDirectory(),
      mkdir: path => mkdirSync(path),
      readText: async path => readFileSync(path, 'utf8'),
      readBytes: async path => new Uint8Array(readFileSync(path)),
      async write(path, contents) {
        writeFileSync(`${path}.tmp`, contents);
        renameSync(`${path}.tmp`, path);
      },
      copy: async (from, to) => copyFileSync(from, to),
      removeFile: path => rmSync(path),
      removeDirectory: path => rmdirSync(path),
      modifiedTime: path => statSync(path).mtime,
    },
    secureStore: {
      get: async key => secrets.get(key) ?? null,
      set: async (key, value) => void secrets.set(key, value),
      remove: async key => void secrets.delete(key),
    },
    fetch: async (input, options) => {
      if (!network.isOnline) {
        throw new TypeError('Network request failed');
      }
      return fetch(input, options);
    },
  };

  return { host, secrets, network };
}
