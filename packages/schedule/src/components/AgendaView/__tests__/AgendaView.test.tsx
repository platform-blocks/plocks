import React from 'react';
import { SectionList, Text } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';

import * as agenda from '../../../core/agenda';
import { normalizeEvents } from '../../../core/events';
import type { ScheduleEvent } from '../../../core/types';
import { AgendaView } from '../AgendaView';

const d = (day: number, hours = 0, minutes = 0) => new Date(2026, 2, day, hours, minutes);
const EVENTS: ScheduleEvent[] = [
  { id: 1, title: 'Review', start: d(3, 14), end: d(3, 15) },
  { id: 2, title: 'Standup', start: d(3, 9), end: d(3, 9, 15) },
  { id: 3, title: 'Offsite', start: d(4), end: d(5), allDay: true },
  { id: 4, title: 'Night shift', start: d(5, 22), end: d(6, 6) },
  { id: 5, title: 'Next month', start: new Date(2026, 4, 1, 9), end: new Date(2026, 4, 1, 10) },
];

describe('buildAgendaSections', () => {
  it('groups by day, repeats multi-day events and skips empty days', () => {
    const sections = agenda.buildAgendaSections(normalizeEvents(EVENTS), d(3, 13), 7);
    expect(sections.map((section) => section.key)).toEqual(['2026-03-03', '2026-03-04', '2026-03-05', '2026-03-06']);
    expect(sections[0].data.map((segment) => segment.event.title)).toEqual(['Standup', 'Review']);
    // The all-day event comes before the timed one on March 5.
    expect(sections[2].data.map((segment) => segment.event.title)).toEqual(['Offsite', 'Night shift']);
    expect(sections[3].data[0]).toMatchObject({ startsBefore: true, endMinutes: 360 });
  });

  it('keeps empty days and drops weekend days when asked', () => {
    const all = agenda.buildAgendaSections(normalizeEvents(EVENTS), d(3), 7, { hideEmptyDays: false });
    expect(all).toHaveLength(7);
    const weekdays = agenda.buildAgendaSections(normalizeEvents(EVENTS), d(3), 7, {
      hideEmptyDays: false,
      withWeekendDays: false,
    });
    expect(weekdays.map((section) => section.date.getDate())).toEqual([3, 4, 5, 6, 9]);
  });
});

describe('AgendaView', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(d(3, 10));
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('renders day sections with their events', () => {
    render(
      <AgendaView defaultDate={d(3)} events={EVENTS} locale="en-US" numberOfDays={7} listProps={{ initialNumToRender: 30 }} />
    );
    expect(screen.getByText('Mar 3 – Mar 9, 2026')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Tuesday, March 3' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Friday, March 6' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Review, Tuesday, March 3, 2:00 to 3:00 PM' })).toBeTruthy();
    expect(screen.getAllByText('Offsite')).toHaveLength(2);
    // The slice of the overnight event on its second day.
    expect(screen.getByText('12:00 to 6:00 AM')).toBeTruthy();
    expect(screen.queryByText('Next month')).toBeNull();
  });

  it('uses a virtualized SectionList with sticky headers and pull-to-refresh', () => {
    const onRefresh = jest.fn();
    render(
      <AgendaView
        defaultDate={d(3)}
        events={EVENTS}
        locale="en-US"
        refreshing
        onRefresh={onRefresh}
        listProps={{ testID: 'agenda-list', initialNumToRender: 4 }}
      />
    );
    const list = screen.UNSAFE_getByType(SectionList);
    expect(list.props.stickySectionHeadersEnabled).toBe(true);
    expect(list.props.refreshing).toBe(true);
    expect(list.props.onRefresh).toBe(onRefresh);
    expect(list.props.initialNumToRender).toBe(4);
    expect(list.props.sections).toHaveLength(4);
    expect(screen.getByTestId('agenda-list')).toBeTruthy();
  });

  it('reports event presses and pages by its length', () => {
    const onEventPress = jest.fn();
    const onDateChange = jest.fn();
    render(
      <AgendaView defaultDate={d(3)} events={EVENTS} locale="en-US" numberOfDays={7} onEventPress={onEventPress} onDateChange={onDateChange} />
    );
    fireEvent.press(screen.getByRole('button', { name: 'Standup, Tuesday, March 3, 9:00 to 9:15 AM' }));
    expect(onEventPress).toHaveBeenCalledWith(EVENTS[1]);
    fireEvent.press(screen.getByRole('button', { name: 'Next' }));
    expect(onDateChange).toHaveBeenCalledWith(d(10));
    expect(screen.getByText('Mar 10 – Mar 16, 2026')).toBeTruthy();
  });

  it('shows the empty state, or a custom one', () => {
    const { rerender } = render(<AgendaView defaultDate={d(20)} events={EVENTS} locale="en-US" numberOfDays={5} />);
    expect(screen.getByText('No events')).toBeTruthy();
    expect(screen.getByText('Nothing is scheduled for this period.')).toBeTruthy();
    rerender(
      <AgendaView defaultDate={d(20)} events={EVENTS} locale="en-US" numberOfDays={5} emptyState={<Text>All clear</Text>} />
    );
    expect(screen.getByText('All clear')).toBeTruthy();
  });

  it('supports renderEvent, renderDayHeader and labels', () => {
    render(
      <AgendaView
        defaultDate={d(3)}
        events={EVENTS}
        locale="en-US"
        numberOfDays={2}
        labels={{ allDay: 'Whole day' }}
        renderDayHeader={(date, context) => <Text>{`${date.getDate()} (${context.count})${context.today ? ' today' : ''}`}</Text>}
        renderEvent={(event, context) => <Text>{`${event.title}: ${context.timeLabel}`}</Text>}
      />
    );
    expect(screen.getByText('3 (2) today')).toBeTruthy();
    expect(screen.getByText('Offsite: Whole day')).toBeTruthy();
  });

  it('does not rebuild its sections on unrelated re-renders', () => {
    const build = jest.spyOn(agenda, 'buildAgendaSections');
    const { rerender } = render(<AgendaView date={d(3)} events={EVENTS} locale="en-US" />);
    expect(build).toHaveBeenCalledTimes(1);
    rerender(<AgendaView date={new Date(d(3))} events={EVENTS} locale="en-US" onEventPress={() => {}} testID="x" />);
    expect(build).toHaveBeenCalledTimes(1);
  });
});
