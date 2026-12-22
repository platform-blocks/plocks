import type { MentionsValue } from './types';

/** Preserve untouched identities and convert an edited mention back into ordinary text. */
export function editMentions(
  previous: MentionsValue,
  text: string,
  selection: { start: number; end: number },
) {
  const old = previous.text;
  let start = 0;
  // Prefer the reported selection when it explains the edit (repeated names/text).
  const inserted = text.length - old.length + selection.end - selection.start;
  let oldEnd = selection.end;
  let end = selection.start + inserted;
  if (
    inserted >= 0 &&
    old.slice(0, selection.start) === text.slice(0, selection.start) &&
    old.slice(oldEnd) === text.slice(end)
  ) {
    start = selection.start;
  } else {
    while (start < old.length && start < text.length && old[start] === text[start]) start++;
    oldEnd = old.length;
    end = text.length;
    while (oldEnd > start && end > start && old[oldEnd - 1] === text[end - 1]) {
      oldEnd--;
      end--;
    }
  }
  const delta = text.length - old.length;
  const mentions = previous.mentions.flatMap((mention) => {
    if (mention.end <= start) return [mention];
    if (mention.start >= oldEnd)
      return [{ ...mention, start: mention.start + delta, end: mention.end + delta }];
    return [];
  });
  return { value: { text, mentions }, caret: end };
}
