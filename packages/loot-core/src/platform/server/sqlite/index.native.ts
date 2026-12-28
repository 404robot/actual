import { v4 as uuidv4 } from 'uuid';

import * as fs from '#platform/server/fs';
import { logger } from '#platform/server/log';
import { getNativeHost } from '#platform/server/native-host';
import type {
  NativeDatabase,
  NativeStatement,
} from '#platform/server/native-host';

import { normalise } from './normalise';
import { regexp } from './regexp';
import type {
  Database,
  SqlParam,
  Statement,
  TransactionOptions,
} from './types';
import { unicodeLike } from './unicodeLike';

import type * as T from './index';

export type {
  Database,
  SqlParam,
  Statement,
  TransactionOptions,
} from './types';
export {
  BudgetInUseError,
  OpfsUnavailableError,
  StorageLostError,
  StorageMigrationError,
  StorageUnavailableError,
} from './storage/errors';

type OpenDatabase = {
  native: NativeDatabase;
  transactionDepth: number;
  // Set when the database was opened from bytes: the file holding them,
  // deleted again when the database is closed
  temporaryPath: string | null;
};

// Callers hold the opaque handles from `./types`
function asOpen(db: Database): OpenDatabase {
  return db as unknown as OpenDatabase;
}

function asNativeStatement(statement: Statement): NativeStatement {
  return statement as unknown as NativeStatement;
}

function verifyParamTypes(sql: string | Statement, params: SqlParam[]) {
  for (const value of params) {
    if (
      typeof value !== 'string' &&
      typeof value !== 'number' &&
      value !== null
    ) {
      logger.log(sql, params);
      throw new Error(`Invalid field type ${String(value)} for sql`);
    }
  }
}

// The storage backend only exists on the web, so report the native build as
// `legacy`, like the desktop one does
export const init: typeof T.init = async () => 'legacy';
export const getStorageBackend: typeof T.getStorageBackend = () => 'legacy';

// SQLite writes straight to disk: none of the storage handling below applies
export const flushSqliteStorage: typeof T.flushSqliteStorage = async () =>
  undefined;
export const releaseSqliteStorage: typeof T.releaseSqliteStorage = async () =>
  undefined;
export const resumeSqliteStorage: typeof T.resumeSqliteStorage = () =>
  undefined;
export const revertSqliteStorageToLegacy: typeof T.revertSqliteStorageToLegacy =
  async () => undefined;
export const getOpfsError: typeof T.getOpfsError = () => null;
export const forgetUnreachableSqliteFiles: typeof T.forgetUnreachableSqliteFiles =
  async () => undefined;
export const hasMigratedSqliteFiles: typeof T.hasMigratedSqliteFiles =
  async () => false;
export const setWasmBinary: typeof T.setWasmBinary = () => undefined;

export function prepare(db: Database, sql: string): Statement {
  return asOpen(db).native.prepare(sql) as unknown as Statement;
}

export function finalizeStatement(_statement: Statement) {
  // Freed together with the JavaScript object
}

export function runQuery(
  db: Database,
  sql: string | Statement,
  params?: SqlParam[],
  fetchAll?: false,
): { changes: unknown };
export function runQuery<T>(
  db: Database,
  sql: string | Statement,
  params: SqlParam[],
  fetchAll: true,
): T[];
export function runQuery<T>(
  db: Database,
  sql: string | Statement,
  params: SqlParam[] = [],
  fetchAll = false,
): T[] | { changes: unknown } {
  verifyParamTypes(sql, params);

  // Failures are not logged here: applying changes tries an insert first and
  // expects it to fail for every row that exists, thousands of times in a sync
  const statement =
    typeof sql === 'string'
      ? asOpen(db).native.prepare(sql)
      : asNativeStatement(sql);
  return fetchAll ? (statement.all(params) as T[]) : statement.run(params);
}

export function execQuery(db: Database, sql: string) {
  asOpen(db).native.exec(sql);
}

export function transaction(
  db: Database,
  fn: () => void,
  { immediate = false }: TransactionOptions = {},
) {
  const open = asOpen(db);
  const isNested = open.transactionDepth > 0;
  const savepoint = `nested_${open.transactionDepth}`;

  open.native.exec(
    isNested
      ? `SAVEPOINT ${savepoint}`
      : immediate
        ? 'BEGIN IMMEDIATE'
        : 'BEGIN',
  );
  open.transactionDepth++;
  try {
    fn();
    open.native.exec(isNested ? `RELEASE ${savepoint}` : 'COMMIT');
  } catch (error) {
    try {
      open.native.exec(
        isNested
          ? `ROLLBACK TO ${savepoint}; RELEASE ${savepoint}`
          : 'ROLLBACK',
      );
    } catch (rollbackError) {
      // SQLite rolls back by itself on some errors (e.g. a full disk). The
      // original error is the one worth reporting.
      logger.warn('Could not roll back', rollbackError);
    }
    throw error;
  } finally {
    open.transactionDepth--;
  }
}

// See the warning in index.electron.ts: statements from other code can end up
// inside this transaction. It always commits, for the same reason.
export async function asyncTransaction(db: Database, fn: () => Promise<void>) {
  const open = asOpen(db);
  if (open.transactionDepth === 0) {
    open.native.exec('BEGIN TRANSACTION');
  }
  open.transactionDepth++;
  try {
    await fn();
  } finally {
    open.transactionDepth--;
    if (open.transactionDepth === 0) {
      open.native.exec('COMMIT');
    }
  }
}

const getTemporaryPath = () =>
  fs.join(getNativeHost().cacheDir, `export-${uuidv4()}.sqlite`);

export async function openDatabase(
  pathOrBuffer?: string | Uint8Array,
): Promise<Database> {
  let path: string;
  let temporaryPath: string | null = null;
  if (typeof pathOrBuffer === 'string') {
    path = pathOrBuffer;
  } else if (pathOrBuffer) {
    path = temporaryPath = getTemporaryPath();
    await fs.writeFile(temporaryPath, pathOrBuffer);
  } else {
    path = ':memory:';
  }

  const native = getNativeHost().openDatabase(path);
  // SQLite itself only knows ASCII case folding; see index.electron.ts
  native.createFunction('UNICODE_LOWER', 1, arg =>
    arg == null ? null : String(arg).toLowerCase(),
  );
  native.createFunction('UNICODE_UPPER', 1, arg =>
    arg == null ? null : String(arg).toUpperCase(),
  );
  native.createFunction('UNICODE_LIKE', 2, (pattern, value) =>
    unicodeLike(
      pattern == null ? null : String(pattern),
      value == null ? null : String(value),
    ),
  );
  native.createFunction('REGEXP', 2, (pattern, value) =>
    regexp(
      pattern == null ? null : String(pattern),
      value == null ? null : String(value),
    ),
  );
  native.createFunction('NORMALISE', 1, arg =>
    normalise(arg == null ? null : String(arg)),
  );

  const open: OpenDatabase = { native, transactionDepth: 0, temporaryPath };
  return open as unknown as Database;
}

export function closeDatabase(db: Database) {
  const { native, temporaryPath } = asOpen(db);
  native.close();
  if (temporaryPath) {
    getNativeHost().files.removeFile(temporaryPath);
  }
}

export async function exportDatabase(db: Database): Promise<Uint8Array> {
  const path = getTemporaryPath();
  // Paths are made of the app's own directory and a uuid; quotes are doubled
  // all the same
  execQuery(db, `VACUUM INTO '${path.replaceAll("'", "''")}'`);
  try {
    return await fs.readFile(path, 'binary');
  } finally {
    await fs.removeFile(path);
  }
}
