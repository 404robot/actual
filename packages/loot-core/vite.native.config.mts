import path from 'node:path';

import { peggyLoader } from '@actual-app/vite-plugin-peggy';
import { visualizer } from 'rollup-plugin-visualizer';
import { defineConfig } from 'vite';
import type { Plugin } from 'vite';

import { collectEmbeddedAssets } from './default-filesystem.mjs';

const MODULE_ID = 'virtual:default-filesystem';

// The phone has no copy of the migrations and the default database to read, so
// they are embedded (see src/platform/server/fs/index.native.ts)
function defaultFilesystem(): Plugin {
  return {
    name: 'default-filesystem',
    resolveId: id => (id === MODULE_ID ? `\0${MODULE_ID}` : null),
    load(id) {
      if (id !== `\0${MODULE_ID}`) {
        return null;
      }
      const { dataFiles } = collectEmbeddedAssets();
      return `export const dataFiles = ${JSON.stringify(dataFiles)};`;
    },
  };
}

// The engine for the iOS and Android app (packages/native-client). Metro adds
// this file to the app like any other dependency.
export default defineConfig(({ mode }) => {
  const outDir = path.resolve(import.meta.dirname, 'lib-dist/native');

  return {
    mode,
    build: {
      target: 'es2020',
      outDir,
      emptyOutDir: true,
      lib: {
        entry: path.resolve(import.meta.dirname, 'src/server/main.native.ts'),
        formats: ['cjs'],
        fileName: () => 'engine.js',
      },
      minify: false,
      sourcemap: true,
      rolldownOptions: {
        // Node's API, provided by the app through a native module
        external: [/^(node:)?crypto$/],
      },
    },
    define: {
      'process.env.NODE_ENV': JSON.stringify('production'),
    },
    resolve: {
      conditions: ['native', 'module', 'browser'],
    },
    plugins: [
      defaultFilesystem(),
      peggyLoader(),
      visualizer({ template: 'raw-data', filename: `${outDir}/stats.json` }),
    ],
  };
});
