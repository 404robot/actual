import { send } from '@actual-app/core/native';

export type BudgetFile = {
  name: string;
  /** Set when there is a copy on this phone. */
  localId: string | null;
  /** Set when it syncs with a server. */
  cloudFileId: string | null;
  /** Encrypted with a password this phone does not know. */
  isLocked: boolean;
};

export type BudgetFiles = {
  files: BudgetFile[];
  /** False when the server could not be asked. */
  hasServerFiles: boolean;
};

export async function loadBudgetFiles(): Promise<BudgetFiles> {
  const [local, remote] = await Promise.all([
    send('get-budgets'),
    send('get-remote-files'),
  ]);
  const downloaded = new Set(local.map(budget => budget.cloudFileId));
  return {
    files: [
      ...local.map(budget => ({
        name: budget.name,
        localId: budget.id,
        cloudFileId: budget.cloudFileId ?? null,
        isLocked: false,
      })),
      ...(remote ?? [])
        .filter(file => !file.deleted && !downloaded.has(file.fileId))
        .map(file => ({
          name: file.name,
          localId: null,
          cloudFileId: file.fileId,
          isLocked: Boolean(file.encryptKeyId) && !file.hasKey,
        })),
    ].sort((a, b) => a.name.localeCompare(b.name)),
    hasServerFiles: remote != null,
  };
}
