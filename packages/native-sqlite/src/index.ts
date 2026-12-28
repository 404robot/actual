import { NitroModules } from 'react-native-nitro-modules';

import type {
  SqliteDatabase,
  SqliteDriver,
  SqlValue,
} from './specs/SqliteDriver.nitro';

export type { SqlValue } from './specs/SqliteDriver.nitro';

type Row = Record<string, SqlValue>;

export function toRows(columns: string[], values: SqlValue[]): Row[] {
  const rows: Row[] = [];
  for (let offset = 0; offset < values.length; offset += columns.length) {
    const row: Row = {};
    for (let i = 0; i < columns.length; i++) {
      row[columns[i]] = values[offset + i];
    }
    rows.push(row);
  }
  return rows;
}

function wrap(database: SqliteDatabase) {
  return {
    prepare(sql: string) {
      const statement = database.prepare(sql);
      return {
        all(params: SqlValue[]): Row[] {
          const { columns, values } = statement.all(params);
          return toRows(columns, values);
        },
        run: (params: SqlValue[]) => statement.run(params),
      };
    },
    exec: (sql: string) => database.exec(sql),
    createFunction(
      name: string,
      argCount: number,
      fn: (...args: SqlValue[]) => SqlValue,
    ) {
      database.createFunction(name, argCount, args => fn(...args));
    },
    close: () => database.close(),
  };
}

let driver: SqliteDriver | null = null;

/** Opens the database at an absolute path, or in memory for `:memory:`. */
export function openDatabase(path: string) {
  driver ??= NitroModules.createHybridObject<SqliteDriver>('SqliteDriver');
  return wrap(driver.open(path));
}
