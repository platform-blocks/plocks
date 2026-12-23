import { useCallback, useState } from 'react';

export interface UsePickerDraftOptions<T> {
  /** The committed value. */
  value: T;
  /** Commits a value (the input's own setter). */
  onCommit: (next: T) => void;
  /** Whether selections are held as a draft (`applyOnSubmit` in a sheet / modal). */
  enabled: boolean;
  /** Whether the panel is open; the draft is dropped whenever it is not. */
  opened: boolean;
}

export interface PickerDraft<T> {
  /** What the panel shows: the draft while there is one, else the committed value. */
  value: T;
  /** Selection handler for the panel: drafts when enabled, commits otherwise. */
  setValue: (next: T) => void;
  /** Commits the draft, if any. */
  apply: () => void;
  /** Commits `next` right away, draft or not (a preset that also closes the panel). */
  commit: (next: T) => void;
  /** Whether selections are being drafted (show Cancel / Apply). */
  drafting: boolean;
}

/**
 * Internal: the `applyOnSubmit` draft of a picker input. While enabled, the
 * panel edits a copy that `apply()` commits; closing the panel drops it.
 */
export function usePickerDraft<T>({ value, onCommit, enabled, opened }: UsePickerDraftOptions<T>): PickerDraft<T> {
  const [draft, setDraft] = useState<{ value: T } | null>(null);
  // Derived during render: a closed (or no longer drafting) panel has no draft.
  if (draft && (!enabled || !opened)) setDraft(null);
  const live = enabled && opened ? draft : null;

  const setValue = useCallback(
    (next: T) => {
      if (enabled) setDraft({ value: next });
      else onCommit(next);
    },
    [enabled, onCommit]
  );

  const apply = useCallback(() => {
    if (live) onCommit(live.value);
  }, [live, onCommit]);

  return { value: live ? live.value : value, setValue, apply, commit: onCommit, drafting: enabled };
}
