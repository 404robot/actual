import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createServer } from 'node:net';
import { join, resolve } from 'node:path';

function findFreePort(): Promise<number> {
  return new Promise((resolvePort, reject) => {
    const server = createServer();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      server.close(() => {
        if (address && typeof address === 'object') {
          resolvePort(address.port);
        } else {
          reject(new Error('Could not find a free port'));
        }
      });
    });
  });
}

/** Starts Actual's own sync server with an empty data directory. */
export async function startSyncServer(root: string) {
  const port = await findFreePort();
  const url = `http://127.0.0.1:${port}`;
  const directory = resolve(import.meta.dirname, '../../sync-server');
  const dataDir = join(root, 'server');
  mkdirSync(dataDir, { recursive: true });
  const child = spawn(process.execPath, [join(directory, 'build/app.js')], {
    cwd: directory,
    env: {
      ...process.env,
      // Does not serve the web app, which would have to be built first
      NODE_ENV: 'development',
      ACTUAL_DATA_DIR: dataDir,
      ACTUAL_HOSTNAME: '127.0.0.1',
      ACTUAL_PORT: String(port),
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  child.stdout.on('data', chunk => (output += String(chunk)));
  child.stderr.on('data', chunk => (output += String(chunk)));

  const deadline = Date.now() + 30_000;
  for (;;) {
    if (child.exitCode !== null || Date.now() > deadline) {
      child.kill();
      throw new Error(`The sync server did not start:\n${output}`);
    }
    const response = await fetch(`${url}/info`).catch(() => null);
    if (response?.ok) {
      break;
    }
    await new Promise(done => setTimeout(done, 100));
  }
  return { url, stop: () => void child.kill() };
}
