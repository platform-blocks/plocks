import type { PersonaPresenceStatus, PersonaPresenceValue } from './types';

export interface ResolvedPresence {
  status: PersonaPresenceStatus;
  outOfOffice: boolean;
}

const LABELS: Record<PersonaPresenceStatus, string> = {
  available: 'Available',
  away: 'Away',
  busy: 'Busy',
  'do-not-disturb': 'Do not disturb',
  offline: 'Offline',
  unknown: 'Unknown',
};

/** Theme color token of each status. Offline and unknown are neutral. */
export const PRESENCE_COLOR: Record<PersonaPresenceStatus, string> = {
  available: 'success',
  away: 'warning',
  busy: 'error',
  'do-not-disturb': 'error',
  offline: 'gray',
  unknown: 'gray',
};

/** Normalises the `presence` prop; an unrecognised status is `unknown`. */
export function resolvePresence(presence: PersonaPresenceValue | undefined): ResolvedPresence | undefined {
  if (presence == null) return undefined;
  const status = typeof presence === 'string' ? presence : presence.status;
  const outOfOffice = typeof presence === 'object' && presence.outOfOffice === true;
  return { status: status in LABELS ? status : 'unknown', outOfOffice };
}

/** Default (English) accessible name of a presence. */
export function getPresenceLabel(presence: ResolvedPresence): string {
  const label = LABELS[presence.status];
  return presence.outOfOffice ? `${label}, out of office` : label;
}

/** "Ada Lovelace" → "AL", "Cher" → "C", "" → "". First and last word, by code point. */
export function getInitials(name: string): string {
  const words = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '';
  const first = Array.from(words[0])[0] ?? '';
  const last = words.length > 1 ? Array.from(words[words.length - 1])[0] ?? '' : '';
  return `${first}${last}`.toUpperCase();
}
