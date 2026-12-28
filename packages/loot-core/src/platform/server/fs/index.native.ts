import { dataFiles } from 'virtual:default-filesystem';

import { getNativeHost } from '#platform/server/native-host';

import { join } from './path-join';

import type * as T from './index';

export { getDocumentDir, getBudgetDir, _setDocumentDir } from './shared';
export { join };

// The default database and the migrations are part of the JavaScript bundle.
// They are read through this directory, which does not exist on the device.
const BUNDLED_ROOT = '/__bundled__';

export const bundledDatabasePath: typeof T.bundledDatabasePath = join(
  BUNDLED_ROOT,
  'default-db.sqlite',
);
export const migrationsPath: typeof T.migrationsPath = join(
  BUNDLED_ROOT,
  'migrations',
);
export const demoBudgetPath: typeof T.demoBudgetPath = join(
  BUNDLED_ROOT,
  'demo-budget',
);

function isBundled(filepath: string): boolean {
  return filepath.startsWith(BUNDLED_ROOT);
}

function readBundled(filepath: string): Buffer {
  const base64 = dataFiles[filepath.slice(BUNDLED_ROOT.length + 1)];
  if (base64 == null) {
    throw new Error(`File is not part of the app: ${filepath}`);
  }
  return Buffer.from(base64, 'base64');
}

export const init: typeof T.init = async () => {
  // Nothing to do
};

export const getDataDir: typeof T.getDataDir = () => getNativeHost().dataDir;

export const listDir: typeof T.listDir = async filepath => {
  if (isBundled(filepath)) {
    const prefix = `${filepath.slice(BUNDLED_ROOT.length + 1)}/`;
    return Object.keys(dataFiles)
      .filter(name => name.startsWith(prefix))
      .map(name => name.slice(prefix.length));
  }
  return getNativeHost().files.list(filepath);
};

export const exists: typeof T.exists = async filepath =>
  isBundled(filepath)
    ? filepath.slice(BUNDLED_ROOT.length + 1) in dataFiles
    : getNativeHost().files.exists(filepath);

export const mkdir: typeof T.mkdir = async filepath => {
  getNativeHost().files.mkdir(filepath);
  return undefined;
};

export const copyFile: typeof T.copyFile = async (frompath, topath) => {
  if (isBundled(frompath)) {
    await getNativeHost().files.write(topath, readBundled(frompath));
  } else {
    await getNativeHost().files.copy(frompath, topath);
  }
  return true;
};

async function read(
  filepath: string,
  encoding: 'utf8' | 'binary' | null = 'utf8',
): Promise<string | Buffer> {
  if (isBundled(filepath)) {
    const contents = readBundled(filepath);
    return encoding === 'utf8' ? contents.toString('utf8') : contents;
  }
  if (encoding === 'utf8') {
    return getNativeHost().files.readText(filepath);
  }
  return Buffer.from(await getNativeHost().files.readBytes(filepath));
}
export const readFile = read as typeof T.readFile;

export const writeFile: typeof T.writeFile = async (filepath, contents) => {
  await getNativeHost().files.write(
    filepath,
    contents instanceof ArrayBuffer
      ? new Uint8Array(contents)
      : (contents as string | Uint8Array),
  );
  return true;
};

export const removeFile: typeof T.removeFile = async filepath => {
  getNativeHost().files.removeFile(filepath);
  return undefined;
};

export const removeDir: typeof T.removeDir = async dirpath => {
  getNativeHost().files.removeDirectory(dirpath);
  return undefined;
};

export const removeDirRecursively: typeof T.removeDirRecursively =
  async dirpath => {
    const { files } = getNativeHost();
    if (!files.exists(dirpath)) {
      return;
    }
    for (const name of files.list(dirpath)) {
      const fullpath = join(dirpath, name);
      if (files.isDirectory(fullpath)) {
        await removeDirRecursively(fullpath);
      } else {
        files.removeFile(fullpath);
      }
    }
    files.removeDirectory(dirpath);
  };

export const getModifiedTime: typeof T.getModifiedTime = async filepath =>
  getNativeHost().files.modifiedTime(filepath);
