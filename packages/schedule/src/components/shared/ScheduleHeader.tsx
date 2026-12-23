import React from 'react';
import { StyleSheet, View } from 'react-native';
import {
  a11yProps,
  Button,
  createThemedStyles,
  IconButton,
  resolveSpacing,
  Text,
  useDirection,
  useTheme,
  type PlocksTheme,
} from '@plocks/ui';

import type { ScheduleLabels } from '../../core/labels';

const px = (value: number | 'auto'): number => (typeof value === 'number' ? value : 0);

const getStyles = createThemedStyles((theme: PlocksTheme) => {
  // Named so eslint-plugin-react-native can match `styles.x` uses to this sheet.
  const styles = StyleSheet.create({
    header: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: px(resolveSpacing(theme, 'sm')),
      paddingBottom: px(resolveSpacing(theme, 'sm')),
    },
    nav: { flexDirection: 'row', alignItems: 'center', gap: px(resolveSpacing(theme, 'xs')) },
    title: { color: theme.text.primary, flexShrink: 1 },
  });
  return styles;
});

export interface ScheduleHeaderProps {
  /** What the view shows: `March 2026`. */
  title: string;
  labels: ScheduleLabels;
  onPrevious: () => void;
  onNext: () => void;
  onToday: () => void;
  previousDisabled?: boolean;
  nextDisabled?: boolean;
  todayDisabled?: boolean;
  /** Content after the title (the view switcher). */
  children?: React.ReactNode;
  testID?: string;
}

/** Title with previous / next / today controls. The title is a polite live region. */
export function ScheduleHeader({
  title,
  labels,
  onPrevious,
  onNext,
  onToday,
  previousDisabled,
  nextDisabled,
  todayDisabled,
  children,
  testID,
}: ScheduleHeaderProps) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { isRTL } = useDirection();
  return (
    <View style={styles.header} testID={testID}>
      <View style={styles.nav}>
        <IconButton
          icon={isRTL ? 'chevron-right' : 'chevron-left'}
          variant="ghost"
          size="sm"
          accessibilityLabel={labels.previous}
          onPress={onPrevious}
          disabled={previousDisabled}
        />
        <IconButton
          icon={isRTL ? 'chevron-left' : 'chevron-right'}
          variant="ghost"
          size="sm"
          accessibilityLabel={labels.next}
          onPress={onNext}
          disabled={nextDisabled}
        />
        <Button variant="outline" size="sm" onPress={onToday} disabled={todayDisabled}>
          {labels.today}
        </Button>
      </View>
      <Text size="lg" fw="semibold" style={styles.title} {...a11yProps({ live: 'polite' })}>
        {title}
      </Text>
      {children}
    </View>
  );
}
