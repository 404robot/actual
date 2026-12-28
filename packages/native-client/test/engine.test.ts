import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { createDevice } from './device';
import type { Device } from './device';
import { startSyncServer } from './sync-server';

const PASSWORD = 'correct horse';
const MONTH = '2026-03';

let root: string;
let server: Awaited<ReturnType<typeof startSyncServer>>;
const devices: Device[] = [];

async function newDevice(name: string) {
  const device = await createDevice(join(root, name));
  devices.push(device);
  return device;
}

async function connect(device: Device) {
  expect(await device.send('set-server-url', { url: server.url })).toEqual({});
  expect(
    await device.send('subscribe-sign-in', {
      password: PASSWORD,
      loginMethod: 'password',
    }),
  ).toEqual({});
}

async function getNotes(device: Device): Promise<string[]> {
  const { data } = await device.send(
    'query',
    device.q('transactions').select(['notes']).serialize(),
  );
  return (data as Array<{ notes: string }>).map(row => row.notes).sort();
}

async function addTransaction(device: Device, notes: string, amount: number) {
  const [account] = await device.send('accounts-get');
  await device.send('transactions-batch-update', {
    added: [
      {
        id: crypto.randomUUID(),
        account: account.id,
        date: `${MONTH}-05`,
        amount,
        notes,
        cleared: true,
      },
    ],
  });
}

beforeAll(async () => {
  root = mkdtempSync(join(tmpdir(), 'actual-native-'));
  server = await startSyncServer(root);
  const response = await fetch(`${server.url}/account/bootstrap`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: PASSWORD }),
  });
  if (!response.ok) {
    throw new Error('Could not set the server password');
  }
});

afterAll(async () => {
  for (const device of devices) {
    await device.send('close-budget');
  }
  server.stop();
  rmSync(root, { recursive: true, force: true });
});

describe('the engine on a device', () => {
  let first: Device;
  let second: Device;
  let cloudFileId: string;

  it('creates a budget without any server', async () => {
    first = await newDevice('first');
    expect(await first.send('create-budget', { budgetName: 'Home' })).toEqual(
      {},
    );
    await first.send('account-create', { name: 'Checking', balance: 1000 });

    const accounts = await first.send('accounts-get');
    expect(accounts.map(account => account.name)).toEqual(['Checking']);
  });

  it('signs in with a password and keeps the token out of plain files', async () => {
    await connect(first);

    const token = first.secrets.get('user-token');
    expect(token).toBeTruthy();
    const { dataDir } = first.host;
    const plainFiles = readdirSync(dataDir)
      .filter(name => name.endsWith('.json'))
      .map(name => readFileSync(join(dataDir, name), 'utf8'));
    expect(plainFiles.join('\n')).not.toContain(token);
  });

  it('rejects a wrong password', async () => {
    const device = await newDevice('wrong-password');
    await device.send('set-server-url', { url: server.url });
    expect(
      await device.send('subscribe-sign-in', {
        password: 'nope',
        loginMethod: 'password',
      }),
    ).toEqual({ error: 'invalid-password' });
  });

  it('uploads the budget and opens it on a second device', async () => {
    const [budget] = await first.send('get-budgets');
    await first.send('close-budget');
    expect(await first.send('upload-budget', { id: budget.id })).toEqual({});
    await first.send('load-budget', { id: budget.id });

    second = await newDevice('second');
    await connect(second);
    const files = await second.send('get-remote-files');
    expect(files?.map(file => file.name)).toEqual(['Home']);
    cloudFileId = files![0].fileId;

    const result = await second.send('download-budget', { cloudFileId });
    expect(result.error).toBeUndefined();
    const accounts = await second.send('accounts-get');
    expect(accounts.map(account => account.name)).toEqual(['Checking']);
  });

  it('keeps working offline and merges both sides afterwards', async () => {
    first.network.isOnline = false;
    await addTransaction(first, 'offline coffee', -450);
    expect(await getNotes(first)).toContain('offline coffee');
    await first.send('sync');
    expect(first.syncErrors).toContain('network');

    await addTransaction(second, 'online lunch', -1200);
    await second.send('sync');
    expect(await getNotes(second)).not.toContain('offline coffee');

    first.network.isOnline = true;
    await first.send('sync');
    await second.send('sync');

    const notes = await getNotes(first);
    expect(notes).toEqual(
      expect.arrayContaining(['offline coffee', 'online lunch']),
    );
    expect(await getNotes(second)).toEqual(notes);
  });

  it('opens the last budget without a connection after a restart', async () => {
    const budgets = await first.send('get-budgets');
    await first.send('close-budget');

    const restarted = await newDevice('first');
    restarted.network.isOnline = false;
    expect(await restarted.send('load-budget', { id: budgets[0].id })).toEqual(
      {},
    );
    expect(await getNotes(restarted)).toContain('offline coffee');
    await restarted.send('close-budget');
    await first.send('load-budget', { id: budgets[0].id });
  });

  it('budgets a category and syncs the amount', async () => {
    const { grouped } = await first.send('get-categories');
    const category = grouped.find(group => !group.is_income)!.categories![0];
    await first.send('budget/budget-amount', {
      category: category.id,
      month: MONTH,
      amount: 30000,
    });
    await first.send('sync');
    await second.send('sync');

    const { categoryGroups } = await second.send('api/budget-month', {
      month: MONTH,
    });
    const synced = categoryGroups
      .flatMap(group => (group.categories ?? []) as Array<{ id: string }>)
      .find(({ id }) => id === category.id);
    expect(synced).toMatchObject({ budgeted: 30000, balance: 30000 });
  });

  it('runs the search functions SQLite does not have', async () => {
    await addTransaction(first, 'Crème BRÛLÉE', -700);
    const search = async (filter: Record<string, unknown>) => {
      const { data } = await first.send(
        'query',
        first.q('transactions').filter(filter).select(['notes']).serialize(),
      );
      return data as Array<{ notes: string }>;
    };
    expect(await search({ notes: { $like: '%creme brulee%' } })).toHaveLength(
      1,
    );
    expect(await search({ notes: { $regexp: '^Cr.me' } })).toHaveLength(1);
  });

  it('reads an end-to-end encrypted budget with the right password', async () => {
    expect(await first.send('key-make', { password: 'secret' })).toEqual({});
    await first.send('sync');

    const third = await newDevice('third');
    await connect(third);
    const files = await third.send('get-remote-files');
    expect(files![0]).toMatchObject({ hasKey: false });
    expect(files![0].encryptKeyId).toBeTruthy();

    expect(
      await third.send('key-test', { cloudFileId, password: 'wrong' }),
    ).toMatchObject({ error: { reason: 'decrypt-failure' } });
    expect(
      await third.send('key-test', { cloudFileId, password: 'secret' }),
    ).toEqual({});
    const result = await third.send('download-budget', { cloudFileId });
    expect(result.error).toBeUndefined();
    expect(await getNotes(third)).toContain('offline coffee');
  });
});
