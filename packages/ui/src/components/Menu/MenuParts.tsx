import React, { useContext, useEffect, useRef } from 'react';
import { View } from 'react-native';
import type { NativeSyntheticEvent, ScrollView, TargetedEvent, ViewStyle } from 'react-native';

import { a11yProps } from '../../core/accessibility/a11yProps';
import { announce } from '../../core/accessibility/announce';
import { getNodeText } from '../../core/accessibility/useA11yId';
import { factory } from '../../core/factory';
import { useLatestCallback } from '../../core/hooks/useLatestCallback';
import { useI18n } from '../../core/i18n/I18nContext';
import { resolveDOMElement } from '../../core/overlay/focus';
import { hasDOM, isNative, isWeb, webProps } from '../../core/platform';
import { useMergedRef } from '../../core/utils/mergeRefs';
import { mergeSlotProps } from '../../core/utils/mergeSlotProps';
import { useStyleProps } from '../../core/utils/spacing';
import { Loader } from '../Loader';
import { MenuItemButton } from '../MenuItemButton';
import type { MenuItemButtonProps } from '../MenuItemButton';
import { ScrollArea } from '../ScrollArea';
import { Text } from '../Text';
import { useMenuContext } from './MenuContext';
import { MenuEndReachedContext, useMenuEndReached } from './MenuScrollContext';
import { useMenuStyles } from './styles';
import type { MenuEmptyProps, MenuLoadMoreProps, MenuScrollAreaProps } from './types';

const EMPTY_ROW: ViewStyle = { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 36 };

// ---------------------------------------------------------------------------
// Menu.Empty
// ---------------------------------------------------------------------------

function MenuEmptyBase(props: MenuEmptyProps, ref: React.Ref<View>) {
  const { children, loading = false, textProps, testID, style, ...spacingProps } = props;
  const { t } = useI18n();
  const styles = useMenuStyles();
  const spacingStyles = useStyleProps(spacingProps);
  const { opened } = useMenuContext();
  const message = children ?? (loading ? t('plocks.loading') : null);

  // A live region only speaks when it changes, and this one usually arrives
  // together with the menu; native has no live regions on iOS at all. So the
  // message is also announced when it appears in an open menu, and when it changes.
  const spoken = opened && isNative ? getNodeText(message) : '';
  useEffect(() => {
    if (spoken) announce(spoken);
  }, [spoken]);

  return (
    <View
      ref={ref}
      style={[styles.label, EMPTY_ROW, spacingStyles, style]}
      testID={testID}
      {...a11yProps({ role: 'status', live: 'polite', busy: loading })}
    >
      {/* The message names the state; the spinner is decoration beside it. */}
      {loading ? (
        <View aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Loader size="sm" />
        </View>
      ) : null}
      {message != null && message !== false ? (
        <Text {...mergeSlotProps({ size: 'sm', c: 'muted', ta: 'center' }, textProps)}>{message}</Text>
      ) : null}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Menu.LoadMore
// ---------------------------------------------------------------------------

function MenuLoadMoreBase(props: MenuLoadMoreProps, ref: React.Ref<View>) {
  const { children, onLoadMore, loading = false, disabled = false, testID, style, ...spacingProps } = props;
  const { t } = useI18n();
  const endReached = useContext(MenuEndReachedContext);
  const nodeRef = useRef<View>(null);
  const mergedRef = useMergedRef<View>(ref, nodeRef);

  // One request at a time: nothing fires while a load is already running.
  const load = useLatestCallback(() => {
    if (loading || disabled) return;
    onLoadMore?.();
  });

  // Scrolled into view. Web: the row observes itself. Native: the menu's
  // scroll container reports reaching its end, where this row sits.
  useEffect(() => {
    if (isWeb) {
      if (!hasDOM || typeof IntersectionObserver === 'undefined') return;
      const element = resolveDOMElement(nodeRef);
      if (!element) return;
      const observer = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting)) load();
      });
      observer.observe(element);
      return () => observer.disconnect();
    }
    return endReached?.subscribe(load);
  }, [endReached, load]);

  const label = children ?? (loading ? t('plocks.loading') : t('plocks.load_more'));

  return (
    <MenuItemButton
      ref={mergedRef}
      onPress={load}
      onFocus={load as unknown as (event: NativeSyntheticEvent<TargetedEvent>) => void}
      disabled={disabled}
      startSection={loading ? <Loader size="sm" /> : undefined}
      testID={testID}
      style={style}
      {...spacingProps}
      {...({
        role: 'menuitem',
        'aria-disabled': disabled || undefined,
        'aria-busy': loading || undefined,
        // Menus manage focus with the arrow keys; items are never tab stops.
        ...webProps({ tabIndex: -1 }),
      } as Partial<MenuItemButtonProps>)}
    >
      {label}
    </MenuItemButton>
  );
}

// ---------------------------------------------------------------------------
// Menu.ScrollArea
// ---------------------------------------------------------------------------

function MenuScrollAreaBase(props: MenuScrollAreaProps, ref: React.Ref<ScrollView>) {
  const { children, mah = 240, onScroll, onLayout, onContentSizeChange, ...rest } = props;
  const { value, scrollProps } = useMenuEndReached();

  return (
    <MenuEndReachedContext.Provider value={value}>
      <ScrollArea
        ref={ref}
        mah={mah}
        // A press on an item must not be swallowed as "dismiss the keyboard".
        keyboardShouldPersistTaps="handled"
        nestedScrollEnabled
        {...rest}
        scrollEventThrottle={rest.scrollEventThrottle ?? scrollProps?.scrollEventThrottle}
        onScroll={scrollProps ? (event) => { scrollProps.onScroll(event); onScroll?.(event); } : onScroll}
        onLayout={scrollProps ? (event) => { scrollProps.onLayout(event); onLayout?.(event); } : onLayout}
        onContentSizeChange={scrollProps
          ? (width, height) => { scrollProps.onContentSizeChange(width, height); onContentSizeChange?.(width, height); }
          : onContentSizeChange}
      >
        {children}
      </ScrollArea>
    </MenuEndReachedContext.Provider>
  );
}

export const MenuEmpty = factory<{ props: MenuEmptyProps; ref: View }>(MenuEmptyBase, { displayName: 'Menu.Empty' });
export const MenuLoadMore = factory<{ props: MenuLoadMoreProps; ref: View }>(MenuLoadMoreBase, { displayName: 'Menu.LoadMore' });
export const MenuScrollArea = factory<{ props: MenuScrollAreaProps; ref: ScrollView }>(MenuScrollAreaBase, { displayName: 'Menu.ScrollArea' });
