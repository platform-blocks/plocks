import type { ReactElement, ReactNode } from 'react';
import type { SectionListProps } from 'react-native';

import type { AgendaSection } from '../../core/agenda';
import type { DaySegment } from '../../core/types';
import type { ScheduleViewBaseProps } from '../shared/types';

export interface AgendaViewProps extends ScheduleViewBaseProps {
  /** Days listed from the shown date. @default 30 */
  numberOfDays?: number;
  /** Leave out days without events. @default true */
  hideEmptyDays?: boolean;
  /** Keep the day header pinned while its events scroll. @default true */
  stickyDayHeaders?: boolean;
  /** Replaces the day header. */
  renderDayHeader?: (date: Date, context: { today: boolean; count: number }) => ReactNode;
  /** Shown when the period has no events, instead of the built-in `EmptyState`. */
  emptyState?: ReactElement | null;
  /** Pull-to-refresh: whether a refresh is in flight. */
  refreshing?: boolean;
  /** Pull-to-refresh: called when the list is pulled. */
  onRefresh?: () => void;
  /** Extra props for the underlying `SectionList` (`onEndReached`, `contentContainerStyle`…). */
  listProps?: Partial<Omit<SectionListProps<DaySegment, AgendaSection>, 'sections' | 'renderItem' | 'renderSectionHeader'>>;
}
