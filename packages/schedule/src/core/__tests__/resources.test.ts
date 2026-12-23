import { normalizeEvents } from '../events';
import { getEventResourceIds, groupEventsByResource, moveResourceId } from '../resources';
import { layoutResourceTimeGrid } from '../timeGrid';
import type { ScheduleEvent, ScheduleResource } from '../types';

const d = (day: number, hours = 0, minutes = 0) => new Date(2026, 2, day, hours, minutes);
const RESOURCES: ScheduleResource[] = [
  { id: 'a', title: 'Room A' },
  { id: 'b', title: 'Room B', color: 'success' },
  { id: 3, title: 'Room 3' },
];
const EVENTS: ScheduleEvent[] = [
  { id: 1, title: 'In A', start: d(3, 9), end: d(3, 10), resourceId: 'a' },
  { id: 2, title: 'In A and B', start: d(3, 9, 30), end: d(3, 11), resourceIds: ['a', 'b'] },
  { id: 3, title: 'Nowhere', start: d(3, 12), end: d(3, 13) },
  { id: 4, title: 'Unknown room', start: d(3, 13), end: d(3, 14), resourceId: 'zzz' },
  { id: 5, title: 'Numeric', start: d(3, 14), end: d(3, 15), resourceId: 3 },
  { id: 6, title: 'String three', start: d(3, 15), end: d(3, 16), resourceId: '3' },
  { id: 7, title: 'All day in B', start: d(3), end: d(3), allDay: true, resourceId: 'b' },
];
const titles = (events: { title: string }[]) => events.map((event) => event.title);

describe('groupEventsByResource', () => {
  const normalized = normalizeEvents(EVENTS);

  it('puts an event under every resource it names and drops unassigned ones', () => {
    const groups = groupEventsByResource(normalized, RESOURCES);
    expect(groups.entries.map((entry) => entry.id)).toEqual(['a', 'b', 3]);
    expect(titles(groups.events[0])).toEqual(['In A', 'In A and B']);
    expect(titles(groups.events[1])).toEqual(['All day in B', 'In A and B']);
    // Ids are compared strictly: '3' is not 3.
    expect(titles(groups.events[2])).toEqual(['Numeric']);
  });

  it('collects unassigned events in a trailing null entry when asked', () => {
    const groups = groupEventsByResource(normalized, RESOURCES, { withUnassigned: true });
    expect(groups.entries.map((entry) => entry.id)).toEqual(['a', 'b', 3, null]);
    expect(groups.entries[3]).toEqual({ id: null, key: 'unassigned' });
    expect(titles(groups.events[3])).toEqual(['Nowhere', 'Unknown room', 'String three']);
  });

  it('gives distinct keys to 3 and "3", and keeps the first of a repeated id', () => {
    const groups = groupEventsByResource(normalized, [
      { id: 3, title: 'Number' },
      { id: '3', title: 'String' },
      { id: 3, title: 'Again' },
    ]);
    expect(groups.entries.map((entry) => entry.resource?.title)).toEqual(['Number', 'String']);
    expect(new Set(groups.entries.map((entry) => entry.key)).size).toBe(2);
    expect(titles(groups.events[1])).toEqual(['String three']);
  });

  it('handles no resources, and shows a repeated resource id once', () => {
    expect(groupEventsByResource(normalized, undefined)).toEqual({ entries: [], events: [] });
    const twice = normalizeEvents([{ id: 1, title: 'x', start: d(3, 9), end: d(3, 10), resourceIds: ['a', 'a'] }]);
    expect(groupEventsByResource(twice, RESOURCES).events[0]).toHaveLength(1);
  });

  it('reads resourceIds before resourceId', () => {
    expect(getEventResourceIds({ resourceId: 'a', resourceIds: ['b'] })).toEqual(['b']);
    expect(getEventResourceIds({ resourceId: 0 })).toEqual([0]);
    expect(getEventResourceIds({})).toEqual([]);
  });
});

describe('moveResourceId', () => {
  it('replaces the resource the event left', () => {
    expect(moveResourceId(['a', 'b'], 'a', 'c')).toEqual(['c', 'b']);
    expect(moveResourceId(['a', 'b'], 'a', 'b')).toEqual(['b']);
    expect(moveResourceId(['a'], 'a', null)).toEqual([]);
    expect(moveResourceId([], null, 'a')).toEqual(['a']);
  });
});

describe('layoutResourceTimeGrid', () => {
  it('lays each resource out as its own day column and all-day cell', () => {
    const groups = groupEventsByResource(normalizeEvents(EVENTS), RESOURCES, { withUnassigned: true });
    const layout = layoutResourceTimeGrid(groups.events, d(3));
    expect(layout.columns.map((column) => titles(column.map((segment) => segment.event)))).toEqual([
      ['In A', 'In A and B'],
      ['In A and B'],
      ['Numeric'],
      ['Nowhere', 'Unknown room', 'String three'],
    ]);
    // The two events overlap in room A only.
    expect(layout.columns[0].map((segment) => segment.columns)).toEqual([2, 2]);
    expect(layout.columns[1][0]).toMatchObject({ columns: 1, width: 1, startMinutes: 570, endMinutes: 660 });
    expect(layout.allDay).toHaveLength(1);
    expect(layout.allDay[0]).toMatchObject({ startIndex: 1, span: 1, lane: 0 });
    expect(layout.laneCount).toBe(1);
  });
});
