import React from 'react';
import { View } from 'react-native';
import { Dialog, useBreakpoint } from '@plocks/ui';

import { formatFullDate } from '../../core/format';
import type { ScheduleLabels } from '../../core/labels';
import type { NormalizedEvent, RenderEvent, ScheduleEvent } from '../../core/types';
import { EventListItem } from './EventListItem';

const NARROW = new Set(['base', 'xs', 'sm']);

/** Whether the viewport is phone-sized (below the `md` breakpoint). */
export function useIsNarrow(): boolean {
  return NARROW.has(useBreakpoint());
}

export interface DayEventsDialogProps {
  /** The day whose events are listed; `null` closes the dialog. */
  day: Date | null;
  events: ReadonlyArray<NormalizedEvent>;
  locale: string;
  labels: ScheduleLabels;
  renderEvent?: RenderEvent;
  onEventPress?: (event: ScheduleEvent) => void;
  onClose: () => void;
}

/** Every event of one day: a bottom sheet on narrow screens, a modal otherwise. */
export function DayEventsDialog({ day, events, locale, labels, renderEvent, onEventPress, onClose }: DayEventsDialogProps) {
  const narrow = useIsNarrow();
  if (!day) return null;
  return (
    <Dialog
      opened
      variant={narrow ? 'bottomsheet' : 'modal'}
      title={labels.eventsOn(formatFullDate(day, locale))}
      onClose={onClose}
      p={0}
      w={narrow ? undefined : 360}
    >
      <View>
        {events.map((event) => (
          <EventListItem
            key={event.id}
            event={event}
            view="overflow"
            locale={locale}
            labels={labels}
            renderEvent={renderEvent}
            onPress={onEventPress}
          />
        ))}
      </View>
    </Dialog>
  );
}
