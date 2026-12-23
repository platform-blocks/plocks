import React, { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Image, PanResponder, StyleSheet, View } from 'react-native';
import type {
  AccessibilityActionEvent,
  GestureResponderEvent,
  ImageLoadEvent,
  ImageSourcePropType,
  LayoutChangeEvent,
} from 'react-native';

import { a11yProps } from '../../core/accessibility/a11yProps';
import { factory } from '../../core/factory';
import { useLatestCallback } from '../../core/hooks/useLatestCallback';
import { hasDOM } from '../../core/platform/flags';
import { pointerEventsStyles } from '../../core/platform/pointerEvents';
import { webProps, type WebKeyboardEvent } from '../../core/platform/webProps';
import { webStyle } from '../../core/platform/webStyle';
import { useTheme } from '../../core/theme/ThemeProvider';
import { resolveRadius, resolveScrim } from '../../core/theme/tokens';
import { extractStyleProps, useStyleProps } from '../../core/utils/spacing';
import { useControllableState } from '../../hooks/useControllableState';
import { Icon } from '../Icon';
import type { ExternalIconComponent, IconProps } from '../Icon/types';
import { IconButton } from '../IconButton';
import { Slider } from '../Slider';
import { exportBlob, exportDataURL, exportFile } from './exportImage';
import {
  clampOffset,
  clampZoom,
  getCropRect,
  normalizeRotation,
  rebaseOffset,
  sameCrop,
  totalScale,
  zoomAround,
  type CropAnchor,
  type CropFlip,
  type CropPoint,
  type CropRect,
  type CropSize,
} from './geometry';
import type { ImageCropperExportOptions, ImageCropperLabels, ImageCropperProps, ImageCropperRef } from './types';

const DEFAULT_LABELS: ImageCropperLabels = {
  cropArea: 'Image crop area',
  zoom: 'Zoom',
  rotateLeft: 'Rotate left',
  rotateRight: 'Rotate right',
  flipHorizontal: 'Flip horizontally',
  flipVertical: 'Flip vertically',
  reset: 'Reset',
};

const ORIGIN: CropPoint = { x: 0, y: 0 };
const NO_FLIP: CropFlip = Object.freeze({});
const NO_SIZE: CropSize = { width: 0, height: 0 };
/** Arrow keys move the image this many px (×4 with Shift). */
const KEY_PAN_STEP = 16;
/** `+` / `-` and the screen reader's increment / decrement multiply the zoom by this. */
const KEY_ZOOM_FACTOR = 1.1;
/** Wheel: scale factor per pixel of delta; a pinch on a trackpad arrives as ctrl + wheel with small deltas. */
const WHEEL_ZOOM_SPEED = 0.002;
const PINCH_WHEEL_ZOOM_SPEED = 0.01;
/** How long the grid stays after a wheel or key step, which have no end event. */
const GRID_LINGER = 600;
// Guide lines sit on arbitrary photos, so they are white with a dark edge rather than a theme color.
const GRID_LINE = 'rgba(255, 255, 255, 0.8)';
const GRID_EDGE = 'rgba(0, 0, 0, 0.25)';

const styles = StyleSheet.create({
  root: { width: '100%' },
  stage: { width: '100%', overflow: 'hidden' },
  image: { position: 'absolute' },
  probe: { position: 'absolute', width: 1, height: 1, opacity: 0 },
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  mask: { position: 'absolute' },
  gridLine: { position: 'absolute', backgroundColor: GRID_LINE, borderColor: GRID_EDGE },
  gridVertical: { top: 0, bottom: 0, width: 1, borderRightWidth: StyleSheet.hairlineWidth },
  gridHorizontal: { left: 0, right: 0, height: 1, borderBottomWidth: StyleSheet.hairlineWidth },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 8 },
  slider: { flex: 1, minWidth: 80, marginHorizontal: 8 },
});

type GlyphSize = IconProps['size'];
type GlyphColor = IconProps['color'];

const RotateRightIcon: ExternalIconComponent = ({ size, color }) => (
  <Icon name="rotate" size={size as GlyphSize} color={color as GlyphColor} decorative style={{ transform: [{ scaleX: -1 }] }} />
);
const FlipHorizontalIcon: ExternalIconComponent = ({ size, color }) => (
  <Icon name="chevrons-up-down" size={size as GlyphSize} color={color as GlyphColor} decorative style={{ transform: [{ rotate: '90deg' }] }} />
);

interface TouchLike {
  pageX: number;
  pageY: number;
}

function activeTouches(event: GestureResponderEvent | undefined): TouchLike[] {
  const touches = event?.nativeEvent?.touches;
  return Array.isArray(touches) ? (touches as TouchLike[]) : [];
}

const validSize = (size: Partial<CropSize> | null | undefined): size is CropSize =>
  !!size && Number.isFinite(size.width) && Number.isFinite(size.height) && size.width! > 0 && size.height! > 0;

/** The image source for RN's `Image`, its uri (for measuring and export) and its size when the source carries one. */
function resolveSource(src: ImageCropperProps['src']): { source: ImageSourcePropType; uri: string | null; size: CropSize | null } {
  if (typeof src === 'string') return { source: { uri: src }, uri: src, size: null };
  if (typeof src === 'number') {
    const asset = typeof Image.resolveAssetSource === 'function' ? Image.resolveAssetSource(src) : null;
    return { source: src, uri: asset?.uri ?? null, size: validSize(asset) ? { width: asset.width, height: asset.height } : null };
  }
  const single = Array.isArray(src) ? src[0] : src;
  if (!single || typeof single !== 'object') return { source: src, uri: null, size: null };
  const { uri, width, height } = single as { uri?: string; width?: number; height?: number };
  return {
    source: src,
    uri: typeof uri === 'string' ? uri : null,
    size: validSize({ width, height }) ? { width: width!, height: height! } : null,
  };
}

/**
 * Pan, zoom, rotate and flip an image inside a crop frame. The component only
 * positions the image: read the result with `onCropChange` or the ref's
 * `getCrop()` (source-image pixels), or export it with `toDataURL()` /
 * `toBlob()` (web) and `toFile()`.
 *
 * Drag to pan and pinch to zoom everywhere; on web the wheel zooms toward the
 * pointer and, when the crop area is focused, the arrow keys pan, `+` / `-`
 * zoom and `R` / `Shift+R` rotate by 90°. The image always covers the frame,
 * at any rotation.
 */
export const ImageCropper = factory<{ props: ImageCropperProps; ref: ImageCropperRef }>((props, ref) => {
  const { styleProps, otherProps } = extractStyleProps(props);
  const {
    src,
    imageSize,
    aspectRatio = 1,
    shape = 'rect',
    zoom: zoomProp,
    defaultZoom,
    onZoomChange,
    minZoom = 1,
    maxZoom = 4,
    rotation: rotationProp,
    defaultRotation,
    onRotationChange,
    flip: flipProp,
    defaultFlip,
    onFlipChange,
    withControls = false,
    withGrid = false,
    labels: labelsProp,
    onCropChange,
    crossOrigin,
    radius,
    disabled = false,
    onError,
    style,
    testID,
  } = otherProps;
  const spacing = useStyleProps(styleProps);
  const theme = useTheme();
  const labels = useMemo(() => ({ ...DEFAULT_LABELS, ...labelsProp }), [labelsProp]);
  const ratio = shape === 'circle' ? 1 : Number.isFinite(aspectRatio) && aspectRatio > 0 ? aspectRatio : 1;

  const [zoomState, setZoomState] = useControllableState<number>({
    value: zoomProp,
    defaultValue: defaultZoom,
    finalValue: 1,
    onChange: onZoomChange,
  });
  const [rotationState, setRotationState] = useControllableState<number>({
    value: rotationProp,
    defaultValue: defaultRotation,
    finalValue: 0,
    onChange: onRotationChange,
  });
  const [flipState, setFlipState] = useControllableState<CropFlip>({
    value: flipProp,
    defaultValue: defaultFlip,
    finalValue: NO_FLIP,
    onChange: onFlipChange,
  });
  const zoom = clampZoom(zoomState, minZoom, maxZoom);
  const rotation = Number.isFinite(rotationState) ? rotationState : 0;
  const flipHorizontal = !!flipState?.horizontal;
  const flipVertical = !!flipState?.vertical;

  // --- The image and its natural size ---
  const resolved = useMemo(() => resolveSource(src), [src]);
  const knownWidth = imageSize?.width ?? resolved.size?.width;
  const knownHeight = imageSize?.height ?? resolved.size?.height;
  const [measured, setMeasured] = useState<{ src: ImageCropperProps['src']; size: CropSize } | null>(null);
  const reportError = useLatestCallback(onError);
  const sizeKnown = validSize({ width: knownWidth, height: knownHeight });
  useEffect(() => {
    if (sizeKnown || !resolved.uri) return;
    let cancelled = false;
    const uri = resolved.uri;
    Image.getSize(
      uri,
      (width, height) => {
        if (!cancelled && validSize({ width, height })) setMeasured({ src, size: { width, height } });
      },
      (error) => {
        if (!cancelled) reportError(error instanceof Error ? error : new Error(`ImageCropper: could not measure "${uri}".`));
      }
    );
    return () => {
      cancelled = true;
    };
  }, [src, resolved.uri, sizeKnown, reportError]);

  // A loaded <Image> knows its size and uri too: native reports them in the
  // event, the browser on the element. This is what measures a bundled asset
  // on web, whose uri only react-native-web can resolve.
  const loadedUri = useRef<{ src: ImageCropperProps['src']; uri: string } | null>(null);
  const handleLoad = useCallback(
    (event: ImageLoadEvent) => {
      const native = event?.nativeEvent as
        | { source?: Partial<CropSize> & { uri?: string }; target?: { naturalWidth?: number; naturalHeight?: number; src?: string } }
        | undefined;
      const target = native?.target && typeof native.target === 'object' ? native.target : undefined;
      const uri = native?.source?.uri ?? target?.src;
      if (typeof uri === 'string' && uri) loadedUri.current = { src, uri };
      const size = { width: native?.source?.width ?? target?.naturalWidth, height: native?.source?.height ?? target?.naturalHeight };
      if (validSize(size)) {
        setMeasured((previous) =>
          previous && previous.src === src && previous.size.width === size.width && previous.size.height === size.height
            ? previous
            : { src, size: { width: size.width, height: size.height } }
        );
      }
    },
    [src]
  );

  const image = useMemo<CropSize | null>(() => {
    if (sizeKnown) return { width: knownWidth!, height: knownHeight! };
    return measured && measured.src === src ? measured.size : null;
  }, [sizeKnown, knownWidth, knownHeight, measured, src]);
  /** No size and no uri to measure by: load the image once, unseen, to find out. */
  const probing = image === null && !resolved.uri;

  // --- Frame and position ---
  const [frame, setFrame] = useState<CropSize>(NO_SIZE);
  // The offset is stored with the transform it was set under, so a zoom,
  // rotation or flip coming from anywhere (a prop, the toolbar) keeps the same
  // part of the image under the frame's centre.
  const [anchor, setAnchor] = useState<CropAnchor>({
    x: 0,
    y: 0,
    zoom,
    rotation,
    flipHorizontal,
    flipVertical,
  });
  const ready = image !== null && frame.width > 0 && frame.height > 0;
  const offset = useMemo<CropPoint>(() => {
    if (!image || !(frame.width > 0) || !(frame.height > 0)) return ORIGIN;
    const rebased = rebaseOffset(anchor, { zoom, rotation, flip: { horizontal: flipHorizontal, vertical: flipVertical } }, image, frame);
    return clampOffset({ image, frame, offset: rebased, zoom, rotation });
  }, [anchor, image, frame, zoom, rotation, flipHorizontal, flipVertical]);

  const crop = useMemo<CropRect>(
    () =>
      getCropRect(
        { image: image ?? NO_SIZE, frame, offset, zoom, rotation },
        { horizontal: flipHorizontal, vertical: flipVertical }
      ),
    [image, frame, offset, zoom, rotation, flipHorizontal, flipVertical]
  );

  // What the handlers below read. Written on render, and by the handlers
  // themselves so several events between two renders build on each other.
  const live = useRef({ image, frame, offset, zoom, rotation, flipHorizontal, flipVertical, minZoom, maxZoom, disabled, crop });
  live.current = { image, frame, offset, zoom, rotation, flipHorizontal, flipVertical, minZoom, maxZoom, disabled, crop };

  const place = useCallback((nextOffset: CropPoint, nextZoom: number) => {
    const current = live.current;
    if (!current.image) return;
    const clamped = clampOffset({ image: current.image, frame: current.frame, offset: nextOffset, zoom: nextZoom, rotation: current.rotation });
    live.current = { ...current, offset: clamped, zoom: nextZoom };
    setAnchor({
      ...clamped,
      zoom: nextZoom,
      rotation: current.rotation,
      flipHorizontal: current.flipHorizontal,
      flipVertical: current.flipVertical,
    });
  }, []);

  const zoomTo = useCallback(
    (requested: number, focal: CropPoint = ORIGIN) => {
      const current = live.current;
      const next = clampZoom(requested, current.minZoom, current.maxZoom);
      if (next === current.zoom) return;
      place(zoomAround(current.offset, current.zoom, next, focal), next);
      setZoomState(next);
    },
    [place, setZoomState]
  );

  const panBy = useCallback(
    (dx: number, dy: number) => {
      const current = live.current;
      place({ x: current.offset.x + dx, y: current.offset.y + dy }, current.zoom);
    },
    [place]
  );

  const rotateBy = useCallback(
    (degrees: number) => setRotationState(normalizeRotation(live.current.rotation + degrees)),
    [setRotationState]
  );

  const toggleFlip = useCallback(
    (axis: 'horizontal' | 'vertical') => {
      const { flipHorizontal: horizontal, flipVertical: vertical } = live.current;
      setFlipState(axis === 'horizontal' ? { horizontal: !horizontal, vertical } : { horizontal, vertical: !vertical });
    },
    [setFlipState]
  );

  const initial = useRef({ defaultZoom, defaultRotation, defaultFlip });
  initial.current = { defaultZoom, defaultRotation, defaultFlip };
  const reset = useCallback(() => {
    const current = live.current;
    const nextZoom = clampZoom(initial.current.defaultZoom ?? 1, current.minZoom, current.maxZoom);
    const nextRotation = initial.current.defaultRotation ?? 0;
    const nextFlip = initial.current.defaultFlip ?? NO_FLIP;
    setAnchor({
      x: 0,
      y: 0,
      zoom: nextZoom,
      rotation: nextRotation,
      flipHorizontal: !!nextFlip.horizontal,
      flipVertical: !!nextFlip.vertical,
    });
    if (nextZoom !== current.zoom) setZoomState(nextZoom);
    if (nextRotation !== current.rotation) setRotationState(nextRotation);
    if (!!nextFlip.horizontal !== current.flipHorizontal || !!nextFlip.vertical !== current.flipVertical) setFlipState(nextFlip);
  }, [setZoomState, setRotationState, setFlipState]);

  // --- Interaction state: the grid, and holding `onCropChange` until a gesture ends ---
  const [gesturing, setGesturing] = useState(false);
  const [nudged, setNudged] = useState(false);
  const nudgeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nudge = useCallback(() => {
    setNudged(true);
    if (nudgeTimer.current) clearTimeout(nudgeTimer.current);
    nudgeTimer.current = setTimeout(() => {
      nudgeTimer.current = null;
      setNudged(false);
    }, GRID_LINGER);
  }, []);
  useEffect(
    () => () => {
      if (nudgeTimer.current) clearTimeout(nudgeTimer.current);
    },
    []
  );

  const emitCrop = useLatestCallback(onCropChange);
  const emitted = useRef<CropRect | null>(null);
  useEffect(() => {
    if (!ready || gesturing || sameCrop(emitted.current, crop)) return;
    emitted.current = crop;
    emitCrop(crop);
  }, [ready, gesturing, crop, emitCrop]);

  // --- Gestures: one finger (or the mouse) pans, two pinch ---
  const [stageNode, setStageNode] = useState<View | null>(null);
  const stageRef = useRef<View | null>(null);
  const attachStage = useCallback((node: View | null) => {
    stageRef.current = node;
    setStageNode(node);
  }, []);
  /** The stage's top-left corner in page coordinates, for turning touches into frame-relative points. */
  const stageOrigin = useRef<CropPoint>(ORIGIN);
  const measureStage = useCallback(() => {
    const node = stageRef.current as unknown as (View & Partial<HTMLElement>) | null;
    if (!node) return;
    if (hasDOM && typeof node.getBoundingClientRect === 'function') {
      const rect = node.getBoundingClientRect();
      stageOrigin.current = { x: rect.left + window.scrollX, y: rect.top + window.scrollY };
    } else if (typeof node.measureInWindow === 'function') {
      node.measureInWindow((x, y) => {
        if (Number.isFinite(x) && Number.isFinite(y)) stageOrigin.current = { x, y };
      });
    }
  }, []);

  const baseline = useRef<{ offset: CropPoint; zoom: number; points: CropPoint[] } | null>(null);
  const panResponder = useMemo(() => {
    /** Touches as points relative to the frame's centre. */
    const points = (event: GestureResponderEvent): CropPoint[] => {
      const { frame: size } = live.current;
      return activeTouches(event).map((touch) => ({
        x: touch.pageX - stageOrigin.current.x - size.width / 2,
        y: touch.pageY - stageOrigin.current.y - size.height / 2,
      }));
    };
    const rebaseline = (current: CropPoint[]) => {
      baseline.current = { offset: live.current.offset, zoom: live.current.zoom, points: current.slice(0, 2) };
    };
    const end = () => {
      baseline.current = null;
      setGesturing(false);
    };
    const enabled = () => !live.current.disabled && live.current.image !== null;
    return PanResponder.create({
      onStartShouldSetPanResponder: enabled,
      onMoveShouldSetPanResponder: enabled,
      onPanResponderGrant: (event) => {
        measureStage();
        rebaseline(points(event));
        setGesturing(true);
      },
      onPanResponderMove: (event) => {
        const current = points(event);
        const start = baseline.current;
        if (current.length === 0) return;
        // A finger was added or lifted: carry on from where the image is now.
        if (!start || start.points.length !== Math.min(current.length, 2)) {
          rebaseline(current);
          return;
        }
        if (current.length >= 2) {
          const [a0, b0] = start.points;
          const spread = Math.hypot(a0.x - b0.x, a0.y - b0.y);
          if (spread < 1) return;
          const startMid = { x: (a0.x + b0.x) / 2, y: (a0.y + b0.y) / 2 };
          const mid = { x: (current[0].x + current[1].x) / 2, y: (current[0].y + current[1].y) / 2 };
          const { minZoom: min, maxZoom: max } = live.current;
          const nextZoom = clampZoom(
            (start.zoom * Math.hypot(current[0].x - current[1].x, current[0].y - current[1].y)) / spread,
            min,
            max
          );
          const zoomed = zoomAround(start.offset, start.zoom, nextZoom, startMid);
          // Follow the fingers' midpoint as well as their spread.
          const changed = nextZoom !== live.current.zoom;
          place({ x: zoomed.x + mid.x - startMid.x, y: zoomed.y + mid.y - startMid.y }, nextZoom);
          if (changed) setZoomState(nextZoom);
        } else {
          const [p0] = start.points;
          place({ x: start.offset.x + current[0].x - p0.x, y: start.offset.y + current[0].y - p0.y }, start.zoom);
        }
      },
      // Don't hand the drag to a parent (a scroll view) mid-gesture.
      onPanResponderTerminationRequest: () => false,
      onPanResponderRelease: end,
      onPanResponderTerminate: end,
    });
  }, [measureStage, place, setZoomState]);

  // Web: the wheel zooms toward the pointer. A native listener, since React's
  // wheel listener is passive and could not stop the page from scrolling.
  useEffect(() => {
    if (!hasDOM || disabled || !stageNode) return;
    const node = stageNode as unknown as HTMLElement;
    if (typeof node.addEventListener !== 'function') return;
    const onWheel = (event: WheelEvent) => {
      if (!live.current.image) return;
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? node.clientHeight || 400 : 1;
      const delta = Math.max(-100, Math.min(100, event.deltaY * unit));
      const rect = node.getBoundingClientRect();
      zoomTo(live.current.zoom * Math.exp(-delta * (event.ctrlKey ? PINCH_WHEEL_ZOOM_SPEED : WHEEL_ZOOM_SPEED)), {
        x: event.clientX - rect.left - rect.width / 2,
        y: event.clientY - rect.top - rect.height / 2,
      });
      nudge();
    };
    node.addEventListener('wheel', onWheel, { passive: false });
    return () => node.removeEventListener('wheel', onWheel);
  }, [stageNode, disabled, zoomTo, nudge]);

  // Web: keys while the crop area is focused.
  const [focused, setFocused] = useState(false);
  const handleKeyDown = useCallback(
    (event: WebKeyboardEvent) => {
      if (live.current.disabled || !live.current.image || event.altKey || event.ctrlKey || event.metaKey) return;
      const step = KEY_PAN_STEP * (event.shiftKey ? 4 : 1);
      switch (event.key) {
        case 'ArrowLeft': panBy(-step, 0); break;
        case 'ArrowRight': panBy(step, 0); break;
        case 'ArrowUp': panBy(0, -step); break;
        case 'ArrowDown': panBy(0, step); break;
        case '+':
        case '=': zoomTo(live.current.zoom * KEY_ZOOM_FACTOR); break;
        case '-':
        case '_': zoomTo(live.current.zoom / KEY_ZOOM_FACTOR); break;
        case 'r':
        case 'R': rotateBy(event.shiftKey ? -90 : 90); break;
        default: return;
      }
      event.preventDefault();
      nudge();
    },
    [panBy, zoomTo, rotateBy, nudge]
  );

  // Native screen readers: swipe up / down on the crop area to zoom.
  const handleAction = useCallback(
    (event: AccessibilityActionEvent) => {
      if (live.current.disabled) return;
      if (event.nativeEvent.actionName === 'increment') zoomTo(live.current.zoom * KEY_ZOOM_FACTOR);
      else if (event.nativeEvent.actionName === 'decrement') zoomTo(live.current.zoom / KEY_ZOOM_FACTOR);
    },
    [zoomTo]
  );

  // --- Imperative handle ---
  const exportInputs = useRef({ src, uri: resolved.uri, crossOrigin });
  exportInputs.current = { src, uri: resolved.uri, crossOrigin };
  useImperativeHandle(
    ref,
    () => {
      const request = (options?: ImageCropperExportOptions) => ({
        uri:
          exportInputs.current.uri ??
          (loadedUri.current?.src === exportInputs.current.src ? loadedUri.current.uri : null),
        image: live.current.image,
        crop: live.current.crop,
        crossOrigin: exportInputs.current.crossOrigin,
        options,
      });
      return {
        getCrop: () => live.current.crop,
        reset,
        toDataURL: (options) => exportDataURL(request(options)),
        toBlob: (options) => exportBlob(request(options)),
        toFile: (options) => exportFile(request(options)),
      };
    },
    [reset]
  );

  const onStageLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const { width, height } = event.nativeEvent.layout;
      setFrame((previous) => (previous.width === width && previous.height === height ? previous : { width, height }));
      measureStage();
    },
    [measureStage]
  );

  // --- Render ---
  const scale = image ? totalScale({ image, frame, zoom: 1, rotation }) : 1;
  const baseWidth = image ? image.width * scale : 0;
  const baseHeight = image ? image.height * scale : 0;
  const cornerRadius = radius !== undefined ? resolveRadius(theme, radius) : 0;
  const showGrid = withGrid && ready && (gesturing || nudged);
  const circle = shape === 'circle' && ready;
  const diameter = Math.min(frame.width, frame.height);
  const focusColor = theme.states?.focusRing ?? theme.colors.primary[5];

  return (
    <View testID={testID} style={[styles.root, spacing, style]}>
      <View
        ref={attachStage}
        testID={testID ? `${testID}-stage` : undefined}
        onLayout={onStageLayout}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        {...panResponder.panHandlers}
        {...webProps({ onKeyDown: handleKeyDown, tabIndex: disabled ? undefined : 0 })}
        {...a11yProps({
          role: 'application',
          accessible: true,
          label: labels.cropArea,
          disabled,
          actions: disabled ? undefined : [{ name: 'increment' }, { name: 'decrement' }],
          onAction: handleAction,
        })}
        style={[
          styles.stage,
          { aspectRatio: ratio, backgroundColor: theme.backgrounds.subtle, borderRadius: cornerRadius },
          webStyle({
            cursor: disabled ? 'default' : gesturing ? 'grabbing' : 'grab',
            touchAction: 'none',
            userSelect: 'none',
            outlineStyle: focused && !disabled ? 'solid' : 'none',
            outlineWidth: 2,
            outlineColor: focusColor,
            outlineOffset: 2,
          }),
        ]}
      >
        {ready && image ? (
          // The wrapper takes no pointer events, so drags always land on the stage
          // (and a browser never starts its own image drag).
          <View style={[styles.overlay, pointerEventsStyles.none]}>
            <Image
              testID={testID ? `${testID}-image` : undefined}
              source={resolved.source}
              crossOrigin={crossOrigin}
              resizeMode="stretch"
              onLoad={handleLoad}
              onError={() => reportError(new Error('ImageCropper: the image failed to load.'))}
              {...a11yProps({ hidden: true })}
              style={[
                styles.image,
                {
                  width: baseWidth,
                  height: baseHeight,
                  left: (frame.width - baseWidth) / 2,
                  top: (frame.height - baseHeight) / 2,
                  transform: [
                    { translateX: offset.x },
                    { translateY: offset.y },
                    { rotate: `${rotation}deg` },
                    { scale: zoom },
                    { scaleX: flipHorizontal ? -1 : 1 },
                    { scaleY: flipVertical ? -1 : 1 },
                  ],
                },
              ]}
            />
          </View>
        ) : null}
        {probing ? (
          <Image
            testID={testID ? `${testID}-probe` : undefined}
            source={resolved.source}
            crossOrigin={crossOrigin}
            onLoad={handleLoad}
            onError={() => reportError(new Error('ImageCropper: the image failed to load.'))}
            {...a11yProps({ hidden: true })}
            style={styles.probe}
          />
        ) : null}
        {circle ? (
          // A ring whose hole is the crop circle: its border dims everything outside it.
          <View
            testID={testID ? `${testID}-mask` : undefined}
            style={[
              styles.mask,
              pointerEventsStyles.none,
              {
                width: diameter * 3,
                height: diameter * 3,
                left: (frame.width - diameter * 3) / 2,
                top: (frame.height - diameter * 3) / 2,
                borderRadius: diameter * 1.5,
                borderWidth: diameter,
                borderColor: resolveScrim(theme),
              },
            ]}
          />
        ) : null}
        {showGrid ? (
          <View testID={testID ? `${testID}-grid` : undefined} style={[styles.overlay, pointerEventsStyles.none]} {...a11yProps({ hidden: true })}>
            <View style={[styles.gridLine, styles.gridVertical, { left: '33.333%' }]} />
            <View style={[styles.gridLine, styles.gridVertical, { left: '66.667%' }]} />
            <View style={[styles.gridLine, styles.gridHorizontal, { top: '33.333%' }]} />
            <View style={[styles.gridLine, styles.gridHorizontal, { top: '66.667%' }]} />
          </View>
        ) : null}
      </View>
      {withControls ? (
        <View testID={testID ? `${testID}-controls` : undefined} style={styles.controls} {...a11yProps({ role: 'toolbar' })}>
          <IconButton icon="rotate" size="sm" variant="ghost" accessibilityLabel={labels.rotateLeft} disabled={disabled || !ready} onPress={() => rotateBy(-90)} />
          <IconButton icon={RotateRightIcon} size="sm" variant="ghost" accessibilityLabel={labels.rotateRight} disabled={disabled || !ready} onPress={() => rotateBy(90)} />
          <IconButton icon={FlipHorizontalIcon} size="sm" variant="ghost" accessibilityLabel={labels.flipHorizontal} disabled={disabled || !ready} onPress={() => toggleFlip('horizontal')} />
          <IconButton icon="chevrons-up-down" size="sm" variant="ghost" accessibilityLabel={labels.flipVertical} disabled={disabled || !ready} onPress={() => toggleFlip('vertical')} />
          <View style={styles.slider}>
            <Slider
              testID={testID ? `${testID}-zoom` : undefined}
              accessibilityLabel={labels.zoom}
              value={zoom}
              min={minZoom}
              max={Math.max(minZoom, maxZoom)}
              step={0.01}
              disabled={disabled || !ready}
              valueLabel={(value) => `${Math.round(value * 100)}%`}
              onChange={(value) => zoomTo(value)}
            />
          </View>
          <IconButton icon="refresh" size="sm" variant="ghost" accessibilityLabel={labels.reset} disabled={disabled || !ready} onPress={reset} />
        </View>
      ) : null}
    </View>
  );
}, { displayName: 'ImageCropper' });
