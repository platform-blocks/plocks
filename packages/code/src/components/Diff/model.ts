import { diffArrays } from 'diff';

export interface DiffRow {
  left?: { number: number; text: string };
  right?: { number: number; text: string };
  changed: boolean;
}

export function compareLines(previous: string, current: string): DiffRow[] {
  // Retain line endings during comparison so a final newline is a real edit.
  const lines = (text: string) => text.match(/[^\n]*\n|[^\n]+$/g) ?? [];
  let left = 0;
  let right = 0;
  const rows: DiffRow[] = [];
  let removed: string[] = [];
  let added: string[] = [];
  function flush() {
    for (let i = 0; i < Math.max(removed.length, added.length); i++) {
      rows.push({
        changed: true,
        left: i < removed.length ? { number: ++left, text: removed[i] } : undefined,
        right: i < added.length ? { number: ++right, text: added[i] } : undefined,
      });
    }
    removed = [];
    added = [];
  }
  for (const part of diffArrays(lines(previous), lines(current))) {
    if (part.removed) removed = part.value;
    else if (part.added) added = part.value;
    else {
      flush();
      for (const text of part.value)
        rows.push({ changed: false, left: { number: ++left, text }, right: { number: ++right, text } });
    }
  }
  flush();
  return rows;
}
