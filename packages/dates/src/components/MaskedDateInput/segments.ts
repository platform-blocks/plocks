export type DateSegment = 'day' | 'month' | 'year';
export type Segment = DateSegment | 'hour' | 'minute';
export type Segments = Record<Segment, string>;
export const emptySegments: Segments = { day: '', month: '', year: '', hour: '', minute: '' };
export const width = (segment: Segment) => (segment === 'year' ? 4 : 2);
export function fromDate(date: Date | null): Segments {
  if (!date || !Number.isFinite(+date)) return { ...emptySegments };
  const pad = (value: number, size = 2) => String(value).padStart(size, '0');
  return {
    year: pad(date.getFullYear(), 4),
    month: pad(date.getMonth() + 1),
    day: pad(date.getDate()),
    hour: pad(date.getHours()),
    minute: pad(date.getMinutes()),
  };
}
export function toDate(parts: Segments, withTime: boolean) {
  if (!parts.day || !parts.month || parts.year.length !== 4 || (withTime && (!parts.hour || !parts.minute)))
    return null;
  const date = new Date(0);
  date.setFullYear(+parts.year, +parts.month - 1, +parts.day);
  date.setHours(withTime ? +parts.hour : 0, withTime ? +parts.minute : 0, 0, 0);
  if (
    date.getFullYear() !== +parts.year ||
    date.getMonth() + 1 !== +parts.month ||
    date.getDate() !== +parts.day ||
    (withTime && (date.getHours() !== +parts.hour || date.getMinutes() !== +parts.minute))
  )
    return null;
  return date;
}
export function dateOrder(locale: string): DateSegment[] {
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    calendar: 'gregory',
  })
    .formatToParts(new Date(2000, 10, 22))
    .map((part) => part.type)
    .filter((part): part is DateSegment => part === 'day' || part === 'month' || part === 'year');
}
export function parsePaste(text: string, order: readonly DateSegment[], previous: Segments): Segments | null {
  if (/^\d{8}$/.test(text)) {
    const next = { ...previous };
    let offset = 0;
    for (const key of order) {
      next[key] = text.slice(offset, offset + width(key));
      offset += width(key);
    }
    return next;
  }
  const match = /^(\d{1,4})[^\d]+(\d{1,2})[^\d]+(\d{1,4})(?:[ T]+(\d{1,2}):(\d{2}))?$/.exec(text.trim());
  if (!match) return null;
  const keys: readonly DateSegment[] = match[1].length === 4 ? ['year', 'month', 'day'] : order;
  const next = { ...previous };
  keys.forEach((key, i) => {
    next[key] = match[i + 1];
  });
  if (match[4]) {
    next.hour = match[4];
    next.minute = match[5];
  }
  return next;
}
