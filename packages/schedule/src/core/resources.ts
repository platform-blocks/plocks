import type { NormalizedEvent, ResourceId, ScheduleResource } from './types';

/** A column of `ResourceDayView` or a row of `ResourceTimelineView`. */
export interface ResourceEntry {
  /** The resource id; `null` for the entry that collects unassigned events. */
  id: ResourceId | null;
  /** Stable key (`r:room-1`, `unassigned`). */
  key: string;
  /** The resource, absent for the unassigned entry. */
  resource?: ScheduleResource;
}

export interface ResourceGroups<TData = unknown> {
  /** The resources in display order, then the unassigned entry when asked for. */
  entries: ResourceEntry[];
  /** Per entry: its events, in the order of the input. */
  events: NormalizedEvent<TData>[][];
}

export interface GroupByResourceOptions {
  /**
   * Add a last entry (`id: null`) collecting the events that belong to no
   * listed resource. Without it those events are left out. @default false
   */
  withUnassigned?: boolean;
}

/** The resources an event belongs to: `resourceIds`, else `resourceId`, else none. */
export const getEventResourceIds = (
  event: Pick<NormalizedEvent<unknown>, 'resourceId' | 'resourceIds'>
): ReadonlyArray<ResourceId> => {
  if (event.resourceIds) return event.resourceIds;
  return event.resourceId === undefined || event.resourceId === null ? [] : [event.resourceId];
};

const NO_RESOURCES: ReadonlyArray<ScheduleResource> = Object.freeze([]);

/**
 * Split events over resources in one pass. An event with several `resourceIds`
 * appears under each of them. An event that names no listed resource is
 * **unassigned**: it goes to the trailing `null` entry when `withUnassigned`
 * is set and is dropped otherwise. Ids are compared strictly (`1` is not `'1'`).
 */
export function groupEventsByResource<TData = unknown>(
  events: ReadonlyArray<NormalizedEvent<TData>>,
  resources: ReadonlyArray<ScheduleResource> | null | undefined,
  options: GroupByResourceOptions = {}
): ResourceGroups<TData> {
  const list = resources ?? NO_RESOURCES;
  const entries: ResourceEntry[] = [];
  const indexById = new Map<ResourceId, number>();
  for (const resource of list) {
    // A repeated id keeps its first position.
    if (indexById.has(resource.id)) continue;
    indexById.set(resource.id, entries.length);
    entries.push({ id: resource.id, key: `r:${typeof resource.id}:${resource.id}`, resource });
  }
  const unassigned = options.withUnassigned ? entries.length : -1;
  if (unassigned !== -1) entries.push({ id: null, key: 'unassigned' });
  const groups: NormalizedEvent<TData>[][] = entries.map(() => []);

  for (const event of events) {
    let placed = false;
    for (const id of getEventResourceIds(event)) {
      const index = indexById.get(id);
      if (index === undefined) continue;
      const group = groups[index];
      // `resourceIds: ['a', 'a']` shows the event once.
      if (group[group.length - 1] !== event) group.push(event);
      placed = true;
    }
    if (!placed && unassigned !== -1) groups[unassigned].push(event);
  }
  return { entries, events: groups };
}

/**
 * The `resourceIds` of an event after it moved from one resource to another:
 * `from` is replaced by `to` in place, and a duplicate is dropped.
 */
export function moveResourceId(
  ids: ReadonlyArray<ResourceId>,
  from: ResourceId | null,
  to: ResourceId | null
): ResourceId[] {
  const result: ResourceId[] = [];
  let replaced = false;
  for (const id of ids) {
    const next = id === from && !replaced ? to : id;
    if (id === from) replaced = true;
    if (next !== null && !result.includes(next)) result.push(next);
  }
  if (!replaced && to !== null && !result.includes(to)) result.push(to);
  return result;
}
