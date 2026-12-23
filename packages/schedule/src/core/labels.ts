import { useMemo } from 'react';
import { useI18n } from '@plocks/ui';

import type { ScheduleViewType } from './types';

/** Every built-in string of the schedule components. */
export interface ScheduleLabels {
  /** Button that returns to the current date. @default 'Today' */
  today: string;
  /** Previous period button. @default 'Previous' */
  previous: string;
  /** Next period button. @default 'Next' */
  next: string;
  /** Day view name. @default 'Day' */
  day: string;
  /** Week view name. @default 'Week' */
  week: string;
  /** Month view name. @default 'Month' */
  month: string;
  /** Year view name. @default 'Year' */
  year: string;
  /** Agenda view name. @default 'Agenda' */
  agenda: string;
  /** Resource day view name. @default 'Resources' */
  resourceDay: string;
  /** Resource timeline view name. @default 'Timeline' */
  resourceTimeline: string;
  /** Heading of the resource names, and the accessible name of their list. @default 'Resources' */
  resources: string;
  /** Name of the column / row that collects events without a resource. @default 'Unassigned' */
  unassigned: string;
  /** Accessible name of the view switcher. @default 'View' */
  view: string;
  /** All-day row and all-day events. @default 'All day' */
  allDay: string;
  /** Empty state title. @default 'No events' */
  noEvents: string;
  /** Empty state description. @default 'Nothing is scheduled for this period.' */
  noEventsDescription: string;
  /** Overflow link of a month cell. @default '+{count} more' */
  more: (count: number) => string;
  /** Accessible name of that link. @default 'Show {count} more events on {date}' */
  moreLabel: (count: number, date: string) => string;
  /** Title of the list that link opens. @default 'Events on {date}' */
  eventsOn: (date: string) => string;
  /** Number of events of a day, read after its date. @default '{count} events' / '1 event' */
  eventCount: (count: number) => string;
  /** A time or date range. @default '{start} to {end}' */
  timeRange: (start: string, end: string) => string;
  /** Accessible name of an empty slot of a time grid. @default 'Create event, {date}, {time}' */
  slot: (date: string, time: string) => string;
  /** Accessible name of the current-time line. @default 'Current time, {time}' */
  currentTime: (time: string) => string;
  /** Accessible name of an event's resize handle. @default 'Resize {title}' */
  resize: (title: string) => string;
  /** Keyboard instructions read with a draggable event. @default 'Alt + arrow keys move, Alt + Shift + up or down resizes' */
  dragHint: string;
  /** Accessible name of an empty slot of a resource view. @default 'Create event, {resource}, {date}, {time}' */
  resourceSlot: (resource: string, date: string, time: string) => string;
  /**
   * Keyboard instructions read with a draggable event of the resource timeline.
   * @default 'Alt + left or right moves in time, Alt + up or down moves to another resource, Alt + Shift + left or right resizes'
   */
  timelineDragHint: string;
}

/** English defaults of {@link ScheduleLabels}. */
export const DEFAULT_SCHEDULE_LABELS: ScheduleLabels = Object.freeze({
  today: 'Today',
  previous: 'Previous',
  next: 'Next',
  day: 'Day',
  week: 'Week',
  month: 'Month',
  year: 'Year',
  agenda: 'Agenda',
  resourceDay: 'Resources',
  resourceTimeline: 'Timeline',
  resources: 'Resources',
  unassigned: 'Unassigned',
  view: 'View',
  allDay: 'All day',
  noEvents: 'No events',
  noEventsDescription: 'Nothing is scheduled for this period.',
  more: (count: number) => `+${count} more`,
  moreLabel: (count: number, date: string) => `Show ${count} more ${count === 1 ? 'event' : 'events'} on ${date}`,
  eventsOn: (date: string) => `Events on ${date}`,
  eventCount: (count: number) => (count === 1 ? '1 event' : `${count} events`),
  timeRange: (start: string, end: string) => `${start} to ${end}`,
  slot: (date: string, time: string) => `Create event, ${date}, ${time}`,
  currentTime: (time: string) => `Current time, ${time}`,
  resize: (title: string) => `Resize ${title}`,
  dragHint: 'Alt + arrow keys move, Alt + Shift + up or down resizes',
  resourceSlot: (resource: string, date: string, time: string) => `Create event, ${resource}, ${date}, ${time}`,
  timelineDragHint:
    'Alt + left or right moves in time, Alt + up or down moves to another resource, Alt + Shift + left or right resizes',
});

/**
 * i18n keys read from the `@plocks/ui` provider (`i18nResources`). `plocks.day`,
 * `plocks.month` and `plocks.year` are part of the built-in catalog; the `plocks.schedule.*`
 * keys are used when the application defines them. Parameters are interpolated
 * as `{{count}}`, `{{date}}`, `{{time}}`, `{{start}}`, `{{end}}`, `{{title}}`,
 * `{{resource}}`.
 */
export const SCHEDULE_MESSAGE_KEYS: Record<keyof ScheduleLabels, string> = Object.freeze({
  today: 'plocks.schedule.today',
  previous: 'plocks.schedule.previous',
  next: 'plocks.schedule.next',
  day: 'plocks.day',
  week: 'plocks.schedule.week',
  month: 'plocks.month',
  year: 'plocks.year',
  agenda: 'plocks.schedule.agenda',
  resourceDay: 'plocks.schedule.resource_day',
  resourceTimeline: 'plocks.schedule.resource_timeline',
  resources: 'plocks.schedule.resources',
  unassigned: 'plocks.schedule.unassigned',
  view: 'plocks.schedule.view',
  allDay: 'plocks.schedule.all_day',
  noEvents: 'plocks.schedule.no_events',
  noEventsDescription: 'plocks.schedule.no_events_description',
  more: 'plocks.schedule.more',
  moreLabel: 'plocks.schedule.more_label',
  eventsOn: 'plocks.schedule.events_on',
  eventCount: 'plocks.schedule.event_count',
  timeRange: 'plocks.schedule.time_range',
  slot: 'plocks.schedule.slot',
  currentTime: 'plocks.schedule.current_time',
  resize: 'plocks.schedule.resize',
  dragHint: 'plocks.schedule.drag_hint',
  resourceSlot: 'plocks.schedule.resource_slot',
  timelineDragHint: 'plocks.schedule.timeline_drag_hint',
});

/** The labels that are plain strings (the rest take parameters). */
const TEXT_LABELS = [
  'today',
  'previous',
  'next',
  'day',
  'week',
  'month',
  'year',
  'agenda',
  'resourceDay',
  'resourceTimeline',
  'resources',
  'unassigned',
  'view',
  'allDay',
  'noEvents',
  'noEventsDescription',
  'dragHint',
  'timelineDragHint',
] as const;

/** The name of a view in the switcher. */
export const getViewLabel = (labels: ScheduleLabels, view: ScheduleViewType): string =>
  view === 'resource-day' ? labels.resourceDay : view === 'resource-timeline' ? labels.resourceTimeline : labels[view];

type Translate = (key: string, params?: Record<string, unknown>) => string;

const translated = (t: Translate, hasKey: (key: string) => boolean): Partial<ScheduleLabels> => {
  const keys = SCHEDULE_MESSAGE_KEYS;
  const result: Partial<ScheduleLabels> = {};
  for (const name of TEXT_LABELS) {
    if (hasKey(keys[name])) result[name] = t(keys[name]);
  }
  if (hasKey(keys.more)) result.more = (count) => t(keys.more, { count });
  if (hasKey(keys.moreLabel)) result.moreLabel = (count, date) => t(keys.moreLabel, { count, date });
  if (hasKey(keys.eventsOn)) result.eventsOn = (date) => t(keys.eventsOn, { date });
  if (hasKey(keys.eventCount)) result.eventCount = (count) => t(keys.eventCount, { count });
  if (hasKey(keys.timeRange)) result.timeRange = (start, end) => t(keys.timeRange, { start, end });
  if (hasKey(keys.slot)) result.slot = (date, time) => t(keys.slot, { date, time });
  if (hasKey(keys.currentTime)) result.currentTime = (time) => t(keys.currentTime, { time });
  if (hasKey(keys.resize)) result.resize = (title) => t(keys.resize, { title });
  if (hasKey(keys.resourceSlot)) result.resourceSlot = (resource, date, time) => t(keys.resourceSlot, { resource, date, time });
  return result;
};

/**
 * The strings a schedule component shows: the `labels` prop first, then the
 * application's i18n resources, then English. The result keeps its identity
 * while `labels`, the locale and the resources do.
 */
export function useScheduleLabels(labels?: Partial<ScheduleLabels>): ScheduleLabels {
  const { t, hasKey } = useI18n();
  return useMemo(
    () => ({ ...DEFAULT_SCHEDULE_LABELS, ...translated(t, hasKey), ...labels }),
    [t, hasKey, labels]
  );
}

/** The locale a schedule component formats with: its `locale` prop, else the provider's. */
export function useScheduleLocale(locale?: string): string {
  const { locale: appLocale } = useI18n();
  return locale ?? appLocale ?? 'en-US';
}
