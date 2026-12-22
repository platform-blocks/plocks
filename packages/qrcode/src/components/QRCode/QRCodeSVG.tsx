import React, { useMemo } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, { Path, Rect, Defs, LinearGradient, Stop, RadialGradient, ClipPath } from 'react-native-svg';
// Internal encoder implementation
import { encode as internalEncode } from './core/encoder';
import { buildMatrix as internalBuildMatrix } from './core/buildMatrix';
import {
  a11yProps,
  factory,
  getLayoutStyles,
  resolveBg,
  resolveImageSource,
  resolveRadius,
  Text,
  useStyleProps,
  useTheme,
} from '@plocks/ui';
import type { QRCodeSVGProps } from './types';
import { getQRCodeLabel } from './a11y';

/**
 * Behind-the-logo fill. White (not a theme color) on purpose: scanners need the
 * quiet area under a logo to read as "light" whatever the app's color scheme.
 */
const LOGO_BACKGROUND = '#FFFFFF';

function gradientEndpoints(rotation = 0) {
  const radians = rotation * Math.PI / 180;
  const dx = Math.cos(radians) * 50;
  const dy = Math.sin(radians) * 50;
  const percent = (value: number) => `${Number(value.toFixed(6))}%`;
  return {
    x1: percent(50 - dx),
    y1: percent(50 - dy),
    x2: percent(50 + dx),
    y2: percent(50 + dy),
  };
}

const styles = StyleSheet.create({
  logoOverlay: { position: 'absolute', top: 0, bottom: 0, start: 0, end: 0, alignItems: 'center', justifyContent: 'center' },
});

export const QRCodeSVG = factory<{ props: QRCodeSVGProps; ref: View }>((props, ref) => {
  const {
    value,
    size = 200,
    bg,
    // Scanner-facing defaults: black on white reads everywhere.
    color = '#000000',
    errorCorrectionLevel = 'M',
    quietZone = 4,
    logo,
    style,
    testID,
    accessibilityLabel,
    onError,
    moduleShape = 'square',
    cornerRadius = 0.25,
    gradient,
    fullWidth,
  } = props;

  const theme = useTheme();
  const backgroundColor = resolveBg(theme, bg) ?? '#FFFFFF';

  // `bg` fills the code itself (below), so it stays off the generic root style.
  const spacingStyles = useStyleProps({ ...props, bg: undefined });
  const layoutStyles = getLayoutStyles({ fullWidth });
  const imageA11y = a11yProps({ role: 'img', label: getQRCodeLabel(value, accessibilityLabel), accessible: true });
  const logoRadius = logo?.borderRadius ?? resolveRadius(theme, 'lg');

  const perModuleGradient = Boolean(gradient);

  // Generate the QR code matrix with the package's encoder.
  const qrData = useMemo(() => {
    try {
      if (!value || value.trim() === '') {
        throw new Error('QR Code value cannot be empty');
      }

      const eccMap: Record<string, 'L' | 'M' | 'Q' | 'H'> = { L: 'L', M: 'M', Q: 'Q', H: 'H' };
      const ecc = eccMap[errorCorrectionLevel] || 'M';

      const displayValue = value;
      const enc = internalEncode(displayValue, ecc);
      const darkMatrix = internalBuildMatrix(enc);
      const moduleCount = darkMatrix.length;
      const totalModules = moduleCount + quietZone * 2;
      const moduleSize = size / totalModules;
      const actualSize = moduleSize * totalModules;
      const offset = (size - actualSize) / 2;
      const format = (num: number) => Number(num.toFixed(6));

      // Build module paths individually (needed for rounded / diamond shapes)
      let path = '';
      const shapedModules: string[] = [];
      const isRounded = moduleShape === 'rounded';
      const isDiamond = moduleShape === 'diamond';
      const radius = isRounded ? Math.min(moduleSize / 2, moduleSize * cornerRadius) : 0;

      // Every module in a column or row shares these exact SVG coordinates.
      const side = format(moduleSize);
      const diamondHalf = moduleSize / Math.SQRT2 / 2;
      const axis = Array.from({ length: moduleCount }, (_, index) => {
        const start = offset + (index + quietZone) * moduleSize;
        const center = start + moduleSize / 2;
        return {
          start: format(start),
          end: format(start + moduleSize),
          inset: format(start + radius),
          farInset: format(start + moduleSize - radius),
          center: format(center),
          diamondStart: format(center - diamondHalf),
          diamondEnd: format(center + diamondHalf),
        };
      });

      for (let r = 0; r < moduleCount; r++) {
        for (let c = 0; c < moduleCount; c++) {
          if (darkMatrix[r][c] !== 1) continue;
          const x = axis[c];
          const y = axis[r];
          const isInFinder = (r < 7 && (c < 7 || c >= moduleCount - 7))
            || (r >= moduleCount - 7 && c < 7);

          if (isInFinder || (!isDiamond && !isRounded)) {
            path += `M${x.start},${y.start}h${side}v${side}h-${side}z`;
          } else if (isDiamond) {
            shapedModules.push(
              `M${x.center} ${y.diamondStart}L${x.diamondEnd} ${y.center}L${x.center} ${y.diamondEnd}L${x.diamondStart} ${y.center}Z`
            );
          } else if (isRounded) {
            // Rounded modules (but not finder patterns)
            shapedModules.push(
              `M${x.start} ${y.inset}Q${x.start} ${y.start} ${x.inset} ${y.start}H${x.farInset}Q${x.end} ${y.start} ${x.end} ${y.inset}V${y.farInset}Q${x.end} ${y.end} ${x.farInset} ${y.end}H${x.inset}Q${x.start} ${y.end} ${x.start} ${y.farInset}Z`
            );
          }
        }
      }

      return { path, shapedModules, error: null };
    } catch (error) {
      onError?.(error as Error);
      return { path: '', shapedModules: [], error: error as Error };
    }
  }, [value, size, errorCorrectionLevel, quietZone, onError, moduleShape, cornerRadius]);

  // Object-bounding-box gradients start over on each shaped module. Keep
  // their individual paths, while batching solid modules into a single draw.
  const shapedPaths = useMemo(() => {
    const modules = qrData.shapedModules;
    return perModuleGradient || !modules.length ? modules : [modules.join('')];
  }, [qrData, perModuleGradient]);

  const containerStyle = [
    {
      width: size,
      height: size,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
      backgroundColor: backgroundColor,
    },
    // `fullWidth` first, so an explicit `w` (in `spacingStyles`) wins.
    layoutStyles,
    spacingStyles,
    style,
  ];

  if (qrData.error || (!qrData.path && !shapedPaths.length)) {
    return (
      <View ref={ref} style={containerStyle} testID={testID} {...imageA11y}>
        <View
          style={{
            width: size * 0.8,
            height: size * 0.8,
            backgroundColor: theme.backgrounds.subtle,
            alignItems: 'center',
            borderRadius: resolveRadius(theme, 'lg'),
          }}
        >
          <Text variant="caption" c="secondary" ta="center">
            QR Code
            {'\n'}
            Generation
            {'\n'}
            Error
          </Text>
        </View>
      </View>
    );
  }

  const qrPath = qrData.path;
  const logoSize = logo?.size ?? 40;
  const logoX = (size - logoSize) / 2;
  const logoY = (size - logoSize) / 2;

  return (
    <View ref={ref} style={containerStyle} testID={testID} {...imageA11y}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Defs>
          {gradient && gradient.type !== 'radial' && (
            <LinearGradient id="qrGradient" {...gradientEndpoints(gradient.rotation)}>
              <Stop offset="0%" stopColor={gradient.from} />
              <Stop offset="100%" stopColor={gradient.to} />
            </LinearGradient>
          )}
          {gradient && gradient.type === 'radial' && (
            <RadialGradient id="qrGradient" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor={gradient.from} />
              <Stop offset="100%" stopColor={gradient.to} />
            </RadialGradient>
          )}
          {logo && (
            <ClipPath id="logoClip">
              <Rect
                x={logoX}
                y={logoY}
                width={logoSize}
                height={logoSize}
                rx={logoRadius}
                ry={logoRadius}
              />
            </ClipPath>
          )}
        </Defs>
        {/* Background */}
        <Rect
          x={0}
          y={0}
          width={size}
          height={size}
          fill={backgroundColor}
        />
        {/* Modules - Square modules (including finder patterns) and shaped data modules */}
        {/* Always render square modules (finder patterns + square moduleShape) */}
        <Path d={qrPath} fill={gradient ? 'url(#qrGradient)' : color} fillRule="evenodd" />

        {shapedPaths.map((d, i) => <Path key={i} d={d} fill={gradient ? 'url(#qrGradient)' : color} />)}
        {logo && (
          <Rect
            // Clear area under logo (white rect) for better scan reliability
            x={logoX}
            y={logoY}
            width={logoSize}
            height={logoSize}
            rx={logoRadius}
            ry={logoRadius}
            fill={logo.backgroundColor || LOGO_BACKGROUND}
          />
        )}
      </Svg>

      {/* Logo overlay — centered by a full-cover flex box, so RTL can't offset it. */}
      {logo && (
        <View style={styles.logoOverlay} pointerEvents="none">
          <View
            style={{
              width: logoSize,
              height: logoSize,
              backgroundColor: logo.backgroundColor || LOGO_BACKGROUND,
              borderRadius: logoRadius,
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
              padding: 2,
            }}
          >
            {logo.element ? (
              logo.element
            ) : (
              <Image
                source={resolveImageSource(logo.uri)}
                style={{ width: logoSize, height: logoSize, borderRadius: logoRadius }}
              />
            )}
          </View>
        </View>
      )}
    </View>
  );
}, { displayName: 'QRCodeSVG' });
