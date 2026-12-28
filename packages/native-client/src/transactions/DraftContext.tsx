import { createContext, use, useEffect, useState } from 'react';
import type { ReactNode } from 'react';

import { applyRules, createDraft, loadDraft, loadDraftChoices } from './draft';
import type { Draft, DraftChoices, DraftSplit } from './draft';

type DraftContextValue = {
  draft: Draft;
  choices: DraftChoices;
  change: (changes: Partial<Draft>) => void;
  changeSplit: (id: string, changes: Partial<DraftSplit>) => void;
  /** Also runs the rules, which may know the category of the payee. */
  choosePayee: (payee: Draft['payee']) => void;
};

const DraftContext = createContext<DraftContextValue | null>(null);

type DraftProviderProps = {
  transactionId?: string;
  accountId?: string;
  categoryId?: string;
  onMissing: () => void;
  children: ReactNode;
};

/** Holds what is being entered while the pickers cover the form. */
export function DraftProvider({
  transactionId,
  accountId,
  categoryId,
  onMissing,
  children,
}: DraftProviderProps) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [choices, setChoices] = useState<DraftChoices | null>(null);

  useEffect(() => {
    let isActive = true;
    async function load() {
      const loadedChoices = await loadDraftChoices();
      const loadedDraft = transactionId
        ? await loadDraft(transactionId, loadedChoices)
        : createDraft(loadedChoices, { accountId, categoryId });
      if (!isActive) {
        return;
      }
      if (!loadedDraft) {
        // Deleted on another device in the meantime
        onMissing();
        return;
      }
      setChoices(loadedChoices);
      setDraft(loadedDraft);
    }
    void load();
    return () => {
      isActive = false;
    };
    // oxlint-disable-next-line react-hooks/exhaustive-deps, react/exhaustive-effect-dependencies -- typed text must not be replaced by loading again
  }, []);

  if (!draft || !choices) {
    return null;
  }

  function change(changes: Partial<Draft>) {
    setDraft(current => current && { ...current, ...changes });
  }

  function changeSplit(id: string, changes: Partial<DraftSplit>) {
    setDraft(
      current =>
        current && {
          ...current,
          splits: current.splits.map(split =>
            split.id === id ? { ...split, ...changes } : split,
          ),
        },
    );
  }

  async function choosePayee(payee: Draft['payee']) {
    change({ payee });
    const { categoryId: category, notes } = await applyRules({
      ...draft!,
      payee,
    });
    setDraft(
      current =>
        current && {
          ...current,
          categoryId: current.categoryId ?? category,
          notes: current.notes || notes,
        },
    );
  }

  return (
    <DraftContext
      value={{
        draft,
        choices,
        change,
        changeSplit,
        choosePayee: payee => void choosePayee(payee),
      }}
    >
      {children}
    </DraftContext>
  );
}

export function useDraft(): DraftContextValue {
  const value = use(DraftContext);
  if (!value) {
    throw new Error('useDraft needs a DraftProvider');
  }
  return value;
}
