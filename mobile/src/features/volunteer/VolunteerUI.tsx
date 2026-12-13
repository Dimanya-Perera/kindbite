import { useState, type ReactNode } from 'react';
import { Image, Pressable, StyleSheet, Text, View, type ImageSourcePropType, type StyleProp, type TextProps, type ViewStyle } from 'react-native';
import { useTheme } from '@/ui/ThemeProvider';
import { fontKey, palette } from '@/ui/theme';

export const locationIcon = require('./assets/1-LocationIcon.png');
export const clockIcon = require('./assets/1-PreparationTimeIcon.png');

type LabelTone = 'default' | 'title' | 'muted' | 'green' | 'white';
export function VolunteerText({
  size = 14, weight = 500, tone = 'default', style, ...props
}: TextProps & { size?: number; weight?: number; tone?: LabelTone }) {
  const { colors, isDark } = useTheme();
  const textColors = {
    default: colors.tealInk, title: isDark ? colors.tealInk : palette.charcoal,
    muted: colors.mutedOlive, green: colors.primaryText, white: palette.white,
  };
  return <Text {...props} style={[{
    fontFamily: fontKey('Playpen Sans', weight), fontSize: size, lineHeight: Math.ceil(size * 1.28), color: textColors[tone],
  }, style]} />;
}

export function Action({ label, onPress, outlined = false, disabled = false }: {
  label: string; onPress: () => void; outlined?: boolean; disabled?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button, outlined && { backgroundColor: colors.surface, borderColor: colors.primaryText, borderWidth: 1.5, minHeight: 48 },
        (disabled || pressed) && styles.dimmed,
      ]}
    >
      <VolunteerText size={16} tone={outlined ? 'green' : 'white'} weight={outlined ? 500 : 700}>{label}</VolunteerText>
    </Pressable>
  );
}

export function Panel({ children, tone = 'plain', style }: {
  children: ReactNode; tone?: 'plain' | 'warm' | 'mint'; style?: StyleProp<ViewStyle>;
}) {
  const { colors, isDark } = useTheme();
  return (
    <View style={[styles.panel, {
      backgroundColor: tone === 'warm' ? colors.cream : tone === 'mint' ? colors.mint : colors.surface,
      borderColor: isDark ? colors.cardBorder : tone === 'warm' ? '#e2e5d9' : '#dce8df',
    }, style]}>{children}</View>
  );
}

export function Badge({ children, tone = 'mint' }: { children: ReactNode; tone?: 'mint' | 'warm' | 'urgent' }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.badge, { backgroundColor: tone === 'mint' ? colors.mint : tone === 'warm' ? colors.cream : '#fff3cd' }]}>
      {typeof children === 'string'
        ? <VolunteerText size={12} weight={700} tone="green" style={tone === 'urgent' && { color: palette.celebration }}>{children}</VolunteerText>
        : children}
    </View>
  );
}

export function Glyph({ source, size = 16 }: { source: ImageSourcePropType; size?: number }) {
  return <Image source={source} resizeMode="contain" style={{ width: size, height: size }} />;
}

export function ResultArtwork({ success }: { success: boolean }) {
  const [scale, setScale] = useState(1);
  const assets = success ? [
    [require('./assets/4-OuterMintHalo.png'), 84, 6, 238],
    [require('./assets/4-InnerMintHalo.png'), 101, 23, 204],
    [require('./assets/4-MintConfettiDot.png'), 67, 125, 7],
    [require('./assets/4-GoldConfettiDot.png'), 322, 111, 7],
    [require('./assets/4-LeftSparkle.png'), 73, 45, 22],
    [require('./assets/4-RightSparkle.png'), 332, 95, 20],
  ] as const : [
    [require('./assets/5-OuterWarmHalo.png'), 92, 6, 224],
    [require('./assets/5-InnerWarmHalo.png'), 104, 18, 200],
    [require('./assets/5-SoftAccent.png'), 67, 125, 7],
    [require('./assets/5-SoftAccent1.png'), 322, 111, 7],
    [require('./assets/5-SoftAccent2.png'), 73, 45, 22],
    [require('./assets/5-SoftAccent3.png'), 332, 95, 20],
  ] as const;
  const at = (left: number, top: number, size: number) => ({
    position: 'absolute' as const, left: left * scale, top: top * scale, width: size * scale, height: size * scale,
  });
  const badge = success ? require('./assets/4-GreenVerificationBadge.png') : require('./assets/5-WarmAmberWarningBadge.png');
  const icon = success ? require('./assets/4-SuccessCheckmark.png') : require('./assets/5-OrangeWarningIcon.png');

  return (
    <View
      style={[styles.artwork, { aspectRatio: 408 / (success ? 250 : 236), backgroundColor: success ? palette.mint : '#fff8eb' }]}
      onLayout={({ nativeEvent: { layout } }) => setScale(layout.width / 408)}
    >
      {assets.map(([source, left, top, size]) => <Image key={left} source={source} style={at(left, top, size)} resizeMode="contain" />)}
      {[{ left: 42, top: 79, rotate: '31deg' }, { left: 344, top: 50, rotate: '-30deg' }, { left: 74, top: 171, rotate: '-28deg' }, { left: 346, top: 160, rotate: '22deg' }].map(({ left, top, rotate }, index) => (
        <View key={left} style={{
          position: 'absolute', left: left * scale, top: top * scale, width: 8 * scale, height: 19 * scale,
          transform: [{ rotate }], borderRadius: 5,
          backgroundColor: success ? (index === 2 ? '#d1b56b' : '#9cd0b3') : '#e6c8a5',
        }} />
      ))}
      <View style={[styles.portrait, at(success ? 104 : 105, success ? 26 : 18, 198)]}>
        <View style={styles.portraitCrop}>
          <Image source={require('../home/assets/bunny.png')} style={styles.portraitImage} resizeMode="stretch" />
        </View>
      </View>
      <Image source={badge} style={at(252, success ? 148 : 141, 72)} resizeMode="contain" />
      <Image source={icon} style={at(success ? 272 : 270, success ? 168 : 159, success ? 32 : 36)} resizeMode="contain" />
    </View>
  );
}

const styles = StyleSheet.create({
  button: { backgroundColor: palette.forest, minHeight: 52, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  dimmed: { opacity: 0.55 },
  panel: { borderWidth: 1, borderRadius: 16, padding: 16, gap: 8 },
  badge: { alignSelf: 'flex-start', minHeight: 26, paddingHorizontal: 10, justifyContent: 'center', borderRadius: 100 },
  artwork: { overflow: 'hidden', borderRadius: 20, position: 'relative' },
  portrait: { overflow: 'hidden', borderRadius: 200, backgroundColor: '#d9d9d9bf' },
  portraitCrop: { position: 'absolute', left: '13.58%', top: '6%', width: '72.84%', height: '88%', overflow: 'hidden' },
  portraitImage: { position: 'absolute', left: '-64.67%', top: '-8.65%', width: '235.97%', height: '108.73%' },
});
