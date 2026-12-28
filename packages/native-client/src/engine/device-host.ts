import type { NativeHost } from '@actual-app/core/native';
import { openDatabase } from '@actual-app/native-sqlite';
import { Directory, File, Paths } from 'expo-file-system';
import * as SecureStore from 'expo-secure-store';

// The engine works with plain paths and Expo with file URLs
function toUrl(path: string): string {
  return `file://${path.split('/').map(encodeURIComponent).join('/')}`;
}

function toPath(url: string): string {
  return decodeURIComponent(url.replace(/^file:\/\//, '')).replace(/\/$/, '');
}

// On iOS, Expo tells the kinds of arrays apart by the name of the constructor
// and crashes on the engine's `Buffer`, which is a `Uint8Array` by another name
function toPlainBytes(contents: string | Uint8Array): string | Uint8Array {
  return typeof contents === 'string'
    ? contents
    : new Uint8Array(contents.buffer, contents.byteOffset, contents.byteLength);
}

const files: NativeHost['files'] = {
  list: path => new Directory(toUrl(path)).list().map(entry => entry.name),
  exists: path => Paths.info(toUrl(path)).exists,
  isDirectory: path => Paths.info(toUrl(path)).isDirectory === true,
  mkdir: path => new Directory(toUrl(path)).create(),
  readText: path => new File(toUrl(path)).text(),
  readBytes: path => new File(toUrl(path)).bytes(),
  async write(path, contents) {
    // Written next to the target and then moved over it, so that the app
    // being killed half-way leaves the old file intact
    const temporary = new File(toUrl(`${path}.tmp`));
    temporary.create({ overwrite: true });
    temporary.writeSync(toPlainBytes(contents));
    await temporary.move(new File(toUrl(path)), { overwrite: true });
  },
  async copy(from, to) {
    await new File(toUrl(from)).copy(new File(toUrl(to)));
  },
  removeFile: path => new File(toUrl(path)).delete(),
  removeDirectory: path => new Directory(toUrl(path)).delete(),
  modifiedTime: path =>
    new Date(new File(toUrl(path)).info().modificationTime ?? 0),
};

const secureStoreOptions: SecureStore.SecureStoreOptions = {
  // Readable while the phone is locked, so that a sync that is still running
  // can finish, and never moved to another device through a backup
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

export function createDeviceHost(): NativeHost {
  return {
    dataDir: toPath(Paths.document.uri),
    cacheDir: toPath(Paths.cache.uri),
    openDatabase,
    files,
    secureStore: {
      get: key => SecureStore.getItemAsync(key, secureStoreOptions),
      set: (key, value) =>
        SecureStore.setItemAsync(key, value, secureStoreOptions),
      remove: key => SecureStore.deleteItemAsync(key, secureStoreOptions),
    },
    fetch: (input, options) => fetch(input, options),
  };
}
