import { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type ImageSourcePropType,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { fontKey } from '@/ui/theme';

// Shared geometry from the 440 x 956 reset-password frames (06, 07, 08).
export const AUTH = {
  width: 440,
  statusBarHeight: 44,
  sideMargin: 28,
  backTop: 8,
  backLeft: 20,
  backSize: 44,
  backRadius: 22,
  backArrowWidth: 13,
  backArrowHeight: 12,
  headingSize: 30,
  headingLineHeight: 39,
  subtitleSize: 15,
  subtitleLineHeight: 24,
  labelSize: 14,
  labelLineHeight: 18,
  buttonHeight: 60,
  buttonRadius: 20,
  buttonLabelSize: 16,
} as const;

export const authColors = {
  background: '#FBF9F6',
  heading: '#192E24',
  body: '#66746B',
  label: '#263D30',
  brand: '#21633D',
  tile: '#E5EFE3',
  surface: '#FFFFFF',
  fieldBorder: '#D8E1D6',
  fieldPlaceholder: '#738076',
  mutedAction: '#A3C2B1',
  buttonLabel: '#FFFFFF',
} as const;

export function useAuthScale() {
  const { width } = useWindowDimensions();
  return Math.min(Math.max(width / AUTH.width, 0.8), 1.15);
}

// Tracks the OS reduced-motion preference so colour and slide transitions can
// jump straight to their end state instead of animating.
export function useReduceMotion() {
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then(value => {
        if (active) setReduceMotion(value);
      })
      .catch(() => {
        if (active) setReduceMotion(false);
      });
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  return reduceMotion;
}

interface BackButtonProps {
  onPress: () => void;
  scale: number;
  style?: StyleProp<ViewStyle>;
}

export function AuthBackButton({ onPress, scale, style }: BackButtonProps) {
  const [focused, setFocused] = useState(false);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Go back"
      onPress={onPress}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={({ pressed }) => [
        styles.back,
        {
          marginLeft: (AUTH.backLeft - AUTH.sideMargin) * scale,
          width: AUTH.backSize * scale,
          height: AUTH.backSize * scale,
          borderRadius: AUTH.backRadius * scale,
          borderColor: focused ? authColors.brand : '#D1D5DB',
        },
        Platform.OS === 'web' && authWeb.target,
        pressed && styles.pressed,
        style,
      ]}
    >
      <Image
        accessible={false}
        source={require('./assets/back-arrow.png')}
        style={{
          width: AUTH.backArrowWidth * scale,
          height: AUTH.backArrowHeight * scale,
        }}
      />
    </Pressable>
  );
}

interface IconTileProps {
  source: ImageSourcePropType;
  iconWidth: number;
  iconHeight: number;
  size: number;
  radius: number;
  scale: number;
  style?: StyleProp<ViewStyle>;
}

export function AuthIconTile({
  source,
  iconWidth,
  iconHeight,
  size,
  radius,
  scale,
  style,
}: IconTileProps) {
  return (
    <View
      style={[
        styles.tile,
        {
          width: size * scale,
          height: size * scale,
          borderRadius: radius * scale,
        },
        style,
      ]}
    >
      <Image
        accessible={false}
        source={source}
        style={{ width: iconWidth * scale, height: iconHeight * scale }}
      />
    </View>
  );
}

interface HeadingProps {
  children: string;
  scale: number;
  style?: StyleProp<TextStyle>;
}

export function AuthHeading({ children, scale, style }: HeadingProps) {
  return (
    <Text
      accessibilityRole="header"
      maxFontSizeMultiplier={1.3}
      style={[
        styles.heading,
        {
          fontSize: AUTH.headingSize * scale,
          lineHeight: AUTH.headingLineHeight * scale,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

interface SubtitleProps {
  children: string;
  scale: number;
  maxWidth?: number;
  style?: StyleProp<TextStyle>;
}

export function AuthSubtitle({ children, scale, maxWidth, style }: SubtitleProps) {
  return (
    <Text
      maxFontSizeMultiplier={1.3}
      style={[
        styles.subtitle,
        {
          fontSize: AUTH.subtitleSize * scale,
          lineHeight: AUTH.subtitleLineHeight * scale,
          ...(maxWidth === undefined ? null : { maxWidth: maxWidth * scale }),
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

interface ActionButtonProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  scale: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}

export function AuthActionButton({
  label,
  onPress,
  disabled = false,
  scale,
  radius = AUTH.buttonRadius,
  style,
}: ActionButtonProps) {
  const reduceMotion = useReduceMotion();
  const fill = useRef(new Animated.Value(disabled ? 0 : 1)).current;
  const firstFill = useRef(true);

  useEffect(() => {
    const target = disabled ? 0 : 1;
    if (firstFill.current) {
      firstFill.current = false;
      return;
    }
    if (reduceMotion) {
      fill.setValue(target);
      return;
    }
    const animation = Animated.timing(fill, {
      toValue: target,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    });
    animation.start();
    return () => animation.stop();
  }, [disabled, fill, reduceMotion]);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          height: AUTH.buttonHeight * scale,
          borderRadius: radius * scale,
          backgroundColor: authColors.mutedAction,
        },
        !disabled && styles.buttonEnabled,
        Platform.OS === 'web' && !disabled && authWeb.target,
        pressed && !disabled && styles.pressed,
        style,
      ]}
    >
      <Animated.View
        accessible={false}
        pointerEvents="none"
        style={[
          styles.buttonFill,
          { borderRadius: radius * scale, opacity: fill },
        ]}
      />
      <Text
        maxFontSizeMultiplier={1.3}
        style={[
          styles.buttonLabel,
          {
            fontSize: AUTH.buttonLabelSize * scale,
            lineHeight: AUTH.buttonLabelSize * 1.35 * scale,
          },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export const authWeb = StyleSheet.create({
  target: { cursor: 'pointer' },
  inputNoRing: { outlineStyle: 'solid', outlineWidth: 0 },
});

const styles = StyleSheet.create({
  back: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: authColors.surface,
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  tile: {
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: authColors.tile,
  },
  heading: {
    fontFamily: fontKey('Playpen Sans', 700),
    color: authColors.heading,
    textAlign: 'center',
    includeFontPadding: false,
  },
  subtitle: {
    alignSelf: 'center',
    fontFamily: fontKey('Playpen Sans', 400),
    color: authColors.body,
    textAlign: 'center',
    includeFontPadding: false,
  },
  button: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonFill: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: authColors.brand,
  },
  buttonEnabled: {
    shadowColor: authColors.brand,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 4,
  },
  buttonLabel: {
    fontFamily: fontKey('Playpen Sans', 600),
    color: authColors.buttonLabel,
    includeFontPadding: false,
  },
  pressed: { opacity: 0.75 },
});
