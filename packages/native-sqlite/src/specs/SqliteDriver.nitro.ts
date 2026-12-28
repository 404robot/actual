import type { HybridObject, Sync } from 'react-native-nitro-modules';

export type SqlValue = string | number | null;

type RunResult = {
  changes: number;
  insertId: number;
};

// Values come back as one flat list, row after row: building an object per row
// is cheaper in JavaScript than through the native bridge.
type QueryResult = {
  columns: string[];
  values: SqlValue[];
};

// oxlint-disable typescript/consistent-type-definitions -- the generator only reads interfaces

export interface SqliteStatement extends HybridObject<{
  ios: 'c++';
  android: 'c++';
}> {
  all(params: SqlValue[]): QueryResult;
  run(params: SqlValue[]): RunResult;
}

export interface SqliteDatabase extends HybridObject<{
  ios: 'c++';
  android: 'c++';
}> {
  prepare(sql: string): SqliteStatement;
  exec(sql: string): void;
  createFunction(
    name: string,
    argCount: number,
    fn: Sync<(args: SqlValue[]) => SqlValue>,
  ): void;
  close(): void;
}

export interface SqliteDriver extends HybridObject<{
  ios: 'c++';
  android: 'c++';
}> {
  open(path: string): SqliteDatabase;
}
