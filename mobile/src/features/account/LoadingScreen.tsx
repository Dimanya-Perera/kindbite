import { ScreenBackdrop } from '@/ui/ScreenBackdrop';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Platform,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fontKey, palette } from '@/ui/theme';

const logo = require('./assets/loading-logo.png');

// Timing is transcribed from design/Screens/01 - Loading.mp4 (30 fps, 3.53 s).
const LOGO_FADE_MS = 430;
const LOGO_GROW_MS = 450;
const LOGO_SETTLE_MS = 150;
const WORDMARK_START_MS = 410;
const WORDMARK_FADE_MS = 340;
const WORDMARK_RISE_MS = 370;
const TAGLINE_START_MS = 620;
const TAGLINE_FADE_MS = 350;
const TAGLINE_RISE_MS = 380;
const LOADER_START_MS = 710;
const LOADER_FADE_MS = 270;
const PROGRESS_START_MS = 840;
const PROGRESS_MS = 1860;
const TOTAL_MS = 3530;
const REDUCED_MOTION_MS = 1200;

// The reference art uses an upright casual face. Playpen Sans is the token-mandated
// brand font, so its narrower letterforms get a little tracking to hold the line widths.
// Design units from the 440 x 956 loading frame.
const DESIGN = {
  logoWidth: 122,
  logoHeight: 116,
  wordmarkSize: 40,
  wordmarkLineHeight: 48,
  wordmarkMarginTop: 21.5,
  taglineSize: 16,
  taglineLineHeight: 22,
  // Slight tracking keeps the bundled wordmark and copy at the reference width.
  taglineLetterSpacing: 0.1,
  taglineMarginTop: 11.5,
  contentOffsetY: 6.5,
  trackWidth: 224,
  trackHeight: 8,
  trackToStatus: 15,
  dotSize: 10,
  dotGap: 8,
  statusSize: 12,
  statusLineHeight: 18,
  statusLetterSpacing: 0.1,
  bottom: 31,
  // The reference logo sits a hair left of the text column.
  logoOffsetX: -1.5,
} as const;

const colors = {
  background: '#FBF9F6',
  wordmark: '#1E1E1E',
  tagline: '#3F3E3E',
  track: '#DCE1DB',
  status: '#71706F',
} as const;

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

export function LoadingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const scale = Math.min(Math.max(width / 440, 0.8), 1.15);

  const [reduceMotion, setReduceMotion] = useState<boolean | null>(null);

  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.6)).current;
  const wordmarkOpacity = useRef(new Animated.Value(0)).current;
  const wordmarkRise = useRef(new Animated.Value(19 * scale)).current;
  const taglineOpacity = useRef(new Animated.Value(0)).current;
  const taglineRise = useRef(new Animated.Value(13 * scale)).current;
  const loaderOpacity = useRef(new Animated.Value(0)).current;
  const dotScale = useRef(new Animated.Value(0.6)).current;
  const progress = useRef(new Animated.Value(0)).current;

  const trackWidth = DESIGN.trackWidth * scale;
  const fillWidth = useMemo(
    () => progress.interpolate({ inputRange: [0, 1], outputRange: [0, trackWidth] }),
    [progress, trackWidth],
  );

  const goLanguage = useCallback(() => router.replace('/language'), [router]);
  const jumpToEnd = useCallback(() => {
    logoOpacity.setValue(1);
    logoScale.setValue(1);
    wordmarkOpacity.setValue(1);
    wordmarkRise.setValue(0);
    taglineOpacity.setValue(1);
    taglineRise.setValue(0);
    loaderOpacity.setValue(1);
    dotScale.setValue(1);
    progress.setValue(1);
  }, [dotScale, loaderOpacity, logoOpacity, logoScale, progress, taglineOpacity, taglineRise, wordmarkOpacity, wordmarkRise]);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then(value => { if (active) setReduceMotion(value); })
      .catch(() => { if (active) setReduceMotion(false); });
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    if (reduceMotion === null) return;

    if (reduceMotion) {
      jumpToEnd();
      const timer = setTimeout(goLanguage, REDUCED_MOTION_MS);
      return () => clearTimeout(timer);
    }

    const animation = Animated.parallel([
      Animated.parallel([
        Animated.timing(logoOpacity, {
          toValue: 1, duration: LOGO_FADE_MS, easing: Easing.out(Easing.sin), useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.sequence([
          Animated.timing(logoScale, {
            toValue: 1.06, duration: LOGO_GROW_MS, easing: Easing.out(Easing.quad), useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.timing(logoScale, {
            toValue: 1, duration: LOGO_SETTLE_MS, easing: Easing.inOut(Easing.quad), useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]),
      ]),
      Animated.sequence([
        Animated.delay(WORDMARK_START_MS),
        Animated.parallel([
          Animated.timing(wordmarkOpacity, {
            toValue: 1, duration: WORDMARK_FADE_MS, easing: Easing.linear, useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.timing(wordmarkRise, {
            toValue: 0, duration: WORDMARK_RISE_MS, easing: Easing.linear, useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]),
      ]),
      Animated.sequence([
        Animated.delay(TAGLINE_START_MS),
        Animated.parallel([
          Animated.timing(taglineOpacity, {
            toValue: 1, duration: TAGLINE_FADE_MS, easing: Easing.linear, useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.timing(taglineRise, {
            toValue: 0, duration: TAGLINE_RISE_MS, easing: Easing.linear, useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]),
      ]),
      Animated.sequence([
        Animated.delay(LOADER_START_MS),
        Animated.parallel([
          Animated.timing(loaderOpacity, {
            toValue: 1, duration: LOADER_FADE_MS, easing: Easing.linear, useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.timing(dotScale, {
            toValue: 1, duration: 170, easing: Easing.out(Easing.quad), useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]),
      ]),
      Animated.sequence([
        Animated.delay(PROGRESS_START_MS),
        Animated.timing(progress, {
          toValue: 1, duration: PROGRESS_MS, easing: Easing.bezier(0.35, 0, 0.65, 1), useNativeDriver: false,
        }),
      ]),
    ], { stopTogether: false });

    animation.start();
    const timer = setTimeout(goLanguage, TOTAL_MS);
    return () => {
      clearTimeout(timer);
      animation.stop();
    };
  }, [
    dotScale, goLanguage, jumpToEnd, loaderOpacity, logoOpacity, logoScale, progress,
    reduceMotion, taglineOpacity, taglineRise, wordmarkOpacity, wordmarkRise,
  ]);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenBackdrop lightSurface />
      <StatusBar style="dark" />
      <View style={[styles.content, { transform: [{ translateY: DESIGN.contentOffsetY * scale }] }]} pointerEvents="none">
        <Animated.Image
          source={logo}
          accessible={false}
          style={{
            left: DESIGN.logoOffsetX * scale,
            width: DESIGN.logoWidth * scale,
            height: DESIGN.logoHeight * scale,
            opacity: logoOpacity,
            transform: [{ scale: logoScale }],
          }}
        />
        <Animated.Text
          allowFontScaling={false}
          style={[
            styles.wordmark,
            {
              fontSize: DESIGN.wordmarkSize * scale,
              lineHeight: DESIGN.wordmarkLineHeight * scale,
              marginTop: DESIGN.wordmarkMarginTop * scale,
              opacity: wordmarkOpacity,
              transform: [{ translateY: wordmarkRise }],
            },
          ]}
        >
          KindBite
        </Animated.Text>
        <Animated.Text
          maxFontSizeMultiplier={1.3}
          style={[
            styles.tagline,
            {
              fontSize: DESIGN.taglineSize * scale,
              lineHeight: DESIGN.taglineLineHeight * scale,
              letterSpacing: DESIGN.taglineLetterSpacing * scale,
              marginTop: DESIGN.taglineMarginTop * scale,
              opacity: taglineOpacity,
              transform: [{ translateY: taglineRise }],
            },
          ]}
        >
          Share Food • Grow Kindness
        </Animated.Text>
      </View>

      <View
        style={[
          styles.loader,
          {
            bottom: Math.max(DESIGN.bottom * scale, insets.bottom + 10 * scale),
            width: trackWidth,
          },
        ]}
      >
        <Animated.View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel="Preparing your neighborhood"
          accessibilityValue={{ text: 'Loading' }}
          style={[
            styles.track,
            {
              width: trackWidth,
              height: DESIGN.trackHeight * scale,
              borderRadius: (DESIGN.trackHeight * scale) / 2,
              opacity: loaderOpacity,
            },
          ]}
        >
          <Animated.View
            style={[
              styles.fill,
              {
                width: fillWidth,
                borderRadius: (DESIGN.trackHeight * scale) / 2,
                backgroundColor: palette.forest,
              },
            ]}
          />
        </Animated.View>
        <View
          accessible={false}
          accessibilityElementsHidden
          aria-hidden
          importantForAccessibility="no-hide-descendants"
          style={[
            styles.statusRow,
            { marginTop: DESIGN.trackToStatus * scale },
          ]}
        >
          <Animated.View
            style={{
              width: DESIGN.dotSize * scale,
              height: DESIGN.dotSize * scale,
              borderRadius: (DESIGN.dotSize * scale) / 2,
              backgroundColor: palette.forest,
              opacity: loaderOpacity,
              transform: [{ scale: dotScale }],
            }}
          />
          <Animated.Text
            maxFontSizeMultiplier={1.3}
            style={[
              styles.status,
              {
                fontSize: DESIGN.statusSize * scale,
                lineHeight: DESIGN.statusLineHeight * scale,
                letterSpacing: DESIGN.statusLetterSpacing * scale,
                marginLeft: DESIGN.dotGap * scale,
                opacity: loaderOpacity,
              },
            ]}
          >
            Preparing your neighborhood...
          </Animated.Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    alignItems: 'center',
  },
  wordmark: {
    fontFamily: fontKey('Playpen Sans', 700),
    color: colors.wordmark,
    textAlign: 'center',
    includeFontPadding: false,
  },
  tagline: {
    fontFamily: fontKey('Playpen Sans', 400),
    color: colors.tagline,
    textAlign: 'center',
    includeFontPadding: false,
  },
  loader: {
    position: 'absolute',
    alignItems: 'center',
  },
  track: {
    overflow: 'hidden',
    backgroundColor: colors.track,
  },
  fill: {
    height: '100%',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  status: {
    fontFamily: fontKey('Playpen Sans', 400),
    color: colors.status,
    includeFontPadding: false,
  },
});
