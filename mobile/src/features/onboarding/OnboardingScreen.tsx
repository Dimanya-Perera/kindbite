import { ScreenBackdrop } from '@/ui/ScreenBackdrop';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Image,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  languageOptions,
  loadLanguage,
  type LanguageCode,
} from '@/features/account/languagePreference';
import { fontKey, palette } from '@/ui/theme';
import { onboardingSlides } from './onboardingSlides';

// Design units from the 440 x 956 onboarding frames. Text line boxes are measured
// from the exported PNGs so the copy lands on the same baseline as the design.
const DESIGN = {
  width: 440,
  statusBarHeight: 44,
  sideMargin: 24,
  topBarTop: 10,
  barHeight: 36,
  chipWidth: 45,
  chipHeight: 36,
  chipRadius: 10,
  chipLabelSize: 12,
  skipSize: 14,
  skipLineHeight: 20,
  skipTarget: 44,
  cardTop: 26,
  cardWidth: 392,
  cardHeight: 412,
  cardRadius: 24,
  cardGap: 24,
  pillTopGap: 15,
  pillTargetWidth: 32,
  pillTargetHeight: 44,
  pillWidth: 24,
  pillHeight: 6,
  pillOffsetX: -14,
  copyTopGap: 5,
  eyebrowSize: 13,
  eyebrowLineHeight: 18,
  eyebrowLetterSpacing: 0.2,
  eyebrowToHeading: 11,
  headingSize: 37,
  headingLineHeight: 43,
  headingToCopy: 15,
  copySize: 16,
  copyLineHeight: 25,
  buttonHeight: 60,
  buttonRadius: 16,
  buttonLabelSize: 17,
  bottomInset: 44,
  minSpacer: 24,
} as const;

const colors = {
  background: '#FBF9F6',
  chip: '#E9EDE3',
  chipLabel: '#156730',
  skip: '#506657',
  eyebrow: '#476748',
  heading: '#173D2E',
  copy: '#526257',
  activePill: palette.forest,
  inactivePill: '#DCE3D6',
  button: palette.forest,
  buttonLabel: '#FFFFFF',
} as const;

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const ENTRANCE_MS = 300;
const COPY_RISE = 6;
const SLIDE_MS = 370;
const COPY_OUT_MS = 140;
const COPY_IN_MS = 300;
const COPY_IN_RISE = 5;
const DRAG_SLIDE_MS = 300;
const AUTO_FIRST_MS = 3630;
const AUTO_NEXT_MS = 4000;

interface GoToOptions {
  announce?: boolean;
  duration?: number;
}

export function OnboardingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const scale = Math.min(Math.max(width / DESIGN.width, 0.8), 1.15);

  const cardWidth = DESIGN.cardWidth * scale;
  const cardHeight = DESIGN.cardHeight * scale;
  const cardRadius = DESIGN.cardRadius * scale;
  const cardGap = DESIGN.cardGap * scale;
  const pitch = cardWidth + cardGap;
  const pillWidth = DESIGN.pillWidth * scale;
  const pillHeight = DESIGN.pillHeight * scale;
  // Keep the pagination row at a usable height on narrower phones while the
  // visible pills stay on the scaled design coordinates.
  const pillTargetHeight = Math.max(DESIGN.pillTargetHeight * scale, 44);

  const [index, setIndex] = useState(0);
  const [language, setLanguage] = useState<LanguageCode>('en');
  const [reduceMotion, setReduceMotion] = useState<boolean | null>(null);
  const [screenReader, setScreenReader] = useState(false);

  const trackX = useRef(new Animated.Value(0)).current;
  const copyOpacity = useRef(new Animated.Value(0)).current;
  const copyRise = useRef(new Animated.Value(COPY_RISE * scale)).current;
  const indexRef = useRef(0);
  const dragStart = useRef(0);
  const transitionToken = useRef(0);
  const interacted = useRef(false);
  const autoTimers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const slide = onboardingSlides[index];
  const languageName = languageOptions.find(option => option.code === language)?.name ?? 'English';

  const announceSlide = useCallback((next: number) => {
    if (Platform.OS === 'web') return;
    const nextSlide = onboardingSlides[next];
    AccessibilityInfo.announceForAccessibility(
      `Page ${next + 1} of ${onboardingSlides.length}, ${nextSlide.announcement}`,
    );
  }, []);

  const stopAutoAdvance = useCallback(() => {
    interacted.current = true;
    autoTimers.current.forEach(clearTimeout);
    autoTimers.current = [];
  }, []);

  const goTo = useCallback((target: number, options: GoToOptions = {}) => {
    const clamped = Math.max(0, Math.min(onboardingSlides.length - 1, target));
    const announce = options.announce ?? true;
    const token = ++transitionToken.current;

    if (reduceMotion === true) {
      trackX.stopAnimation();
      trackX.setValue(-clamped * pitch);
      copyOpacity.stopAnimation();
      copyRise.stopAnimation();
      copyOpacity.setValue(1);
      copyRise.setValue(0);
      if (clamped !== indexRef.current) {
        indexRef.current = clamped;
        setIndex(clamped);
        if (announce) announceSlide(clamped);
      }
      return;
    }

    copyOpacity.stopAnimation();
    copyRise.stopAnimation();

    if (clamped === indexRef.current) {
      Animated.parallel([
        Animated.timing(trackX, {
          toValue: -clamped * pitch,
          duration: 220,
          easing: Easing.out(Easing.quad),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(copyOpacity, {
          toValue: 1,
          duration: 180,
          easing: Easing.out(Easing.quad),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(copyRise, {
          toValue: 0,
          duration: 180,
          easing: Easing.out(Easing.quad),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]).start();
      return;
    }

    Animated.timing(trackX, {
      toValue: -clamped * pitch,
      duration: options.duration ?? SLIDE_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();

    Animated.timing(copyOpacity, {
      toValue: 0,
      duration: COPY_OUT_MS,
      easing: Easing.in(Easing.quad),
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start(({ finished }) => {
      if (!finished || token !== transitionToken.current) return;
      indexRef.current = clamped;
      setIndex(clamped);
      copyRise.setValue(COPY_IN_RISE * scale);
      Animated.parallel([
        Animated.timing(copyOpacity, {
          toValue: 1,
          duration: COPY_IN_MS,
          easing: Easing.out(Easing.quad),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(copyRise, {
          toValue: 0,
          duration: COPY_IN_MS,
          easing: Easing.out(Easing.quad),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]).start();
      if (announce) announceSlide(clamped);
    });
  }, [announceSlide, copyOpacity, copyRise, pitch, reduceMotion, scale, trackX]);

  useEffect(() => {
    let active = true;
    loadLanguage().then(saved => {
      if (active && saved) setLanguage(saved);
    });
    return () => { active = false; };
  }, []);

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
    // react-native-web always reports a screen reader as enabled, so only native
    // platforms can reliably pause the automatic banner timer for assistive tech.
    if (Platform.OS === 'web') return;

    let active = true;
    AccessibilityInfo.isScreenReaderEnabled()
      .then(value => { if (active) setScreenReader(value); })
      .catch(() => {});
    const subscription = AccessibilityInfo.addEventListener('screenReaderChanged', setScreenReader);
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    // Keep the active banner aligned when the card pitch changes, such as after
    // a rotation or browser resize.
    trackX.stopAnimation();
    trackX.setValue(-indexRef.current * pitch);
  }, [pitch, trackX]);

  useEffect(() => {
    if (reduceMotion === null) return;

    if (reduceMotion) {
      copyOpacity.setValue(1);
      copyRise.setValue(0);
      return;
    }

    const animation = Animated.parallel([
      Animated.timing(copyOpacity, {
        toValue: 1,
        duration: ENTRANCE_MS,
        easing: Easing.out(Easing.quad),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(copyRise, {
        toValue: 0,
        duration: ENTRANCE_MS,
        easing: Easing.out(Easing.quad),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]);

    animation.start();
    return () => animation.stop();
  }, [copyOpacity, copyRise, reduceMotion]);

  useEffect(() => {
    if (reduceMotion === null || reduceMotion || screenReader || interacted.current) return;

    const timers = [
      setTimeout(() => goTo(1, { announce: true }), AUTO_FIRST_MS),
      setTimeout(() => goTo(2, { announce: true }), AUTO_FIRST_MS + AUTO_NEXT_MS),
    ];
    autoTimers.current = timers;

    return () => {
      timers.forEach(clearTimeout);
      autoTimers.current = autoTimers.current.filter(timer => !timers.includes(timer));
    };
  }, [goTo, reduceMotion, screenReader]);

  const panResponder = useMemo(() => {
    const minTrack = -(onboardingSlides.length - 1) * pitch;
    const withResistance = (value: number) => {
      if (value > 0) return value * 0.25;
      if (value < minTrack) return minTrack + (value - minTrack) * 0.25;
      return value;
    };

    return PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gesture) => (
        Math.abs(gesture.dx) > 6 && Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.2
      ),
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        stopAutoAdvance();
        transitionToken.current += 1;
        trackX.stopAnimation(value => { dragStart.current = value; });
        copyOpacity.stopAnimation();
        copyRise.stopAnimation();
        copyOpacity.setValue(1);
        copyRise.setValue(0);
      },
      onPanResponderMove: (_, gesture) => {
        trackX.setValue(withResistance(dragStart.current + gesture.dx));
      },
      onPanResponderRelease: (_, gesture) => {
        const current = indexRef.current;
        const fast = Math.abs(gesture.vx) > 0.35;
        let target = current;
        if (gesture.dx < -pitch * 0.22 || (fast && gesture.vx < 0)) target = current + 1;
        else if (gesture.dx > pitch * 0.22 || (fast && gesture.vx > 0)) target = current - 1;
        target = Math.max(0, Math.min(onboardingSlides.length - 1, target));
        goTo(target, { announce: true, duration: DRAG_SLIDE_MS });
      },
      onPanResponderTerminate: () => {
        goTo(indexRef.current, { announce: false, duration: 240 });
      },
    });
  }, [copyOpacity, copyRise, goTo, pitch, stopAutoAdvance, trackX]);

  const handlePillPress = useCallback((next: number) => {
    stopAutoAdvance();
    goTo(next, { announce: true, duration: DRAG_SLIDE_MS });
  }, [goTo, stopAutoAdvance]);

  const finish = useCallback(() => {
    stopAutoAdvance();
    router.replace('/login');
  }, [router, stopAutoAdvance]);

  const topInset = insets.top > 0 ? insets.top : DESIGN.statusBarHeight * scale;
  const bottomInset = Math.max(DESIGN.bottomInset * scale, insets.bottom + 10 * scale);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenBackdrop lightSurface />
      <StatusBar style="dark" />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: DESIGN.sideMargin * scale,
          paddingTop: topInset + DESIGN.topBarTop * scale,
          paddingBottom: bottomInset,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ height: DESIGN.barHeight * scale, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Change language"
            accessibilityValue={{ text: languageName }}
            hitSlop={{ top: 4, bottom: 4, left: 0, right: 0 }}
            onPress={() => {
              stopAutoAdvance();
              router.replace('/language');
            }}
            style={({ pressed }) => [
              styles.chip,
              {
                width: DESIGN.chipWidth * scale,
                height: DESIGN.chipHeight * scale,
                borderRadius: DESIGN.chipRadius * scale,
              },
              Platform.OS === 'web' && styles.webTarget,
              pressed && { opacity: 0.7 },
            ]}
          >
            <Text
              aria-hidden
              maxFontSizeMultiplier={1.3}
              style={[
                styles.chipLabel,
                {
                  fontSize: DESIGN.chipLabelSize * scale,
                  lineHeight: DESIGN.chipLabelSize * scale * 1.25,
                },
              ]}
            >
              {language.toUpperCase()}
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Skip onboarding"
            onPress={finish}
            style={({ pressed }) => [
              styles.skipTarget,
              {
                height: Math.max(DESIGN.skipTarget * scale, 44),
                opacity: pressed ? 0.7 : 1,
              },
              Platform.OS === 'web' && styles.webTarget,
            ]}
          >
            <Text
              maxFontSizeMultiplier={1.3}
              style={[
                styles.skip,
                {
                  fontSize: DESIGN.skipSize * scale,
                  lineHeight: DESIGN.skipLineHeight * scale,
                },
              ]}
            >
              Skip
            </Text>
          </Pressable>
        </View>

        <View
          style={{
            marginTop: DESIGN.cardTop * scale,
            width: cardWidth,
            height: cardHeight,
            alignSelf: 'center',
            borderRadius: cardRadius,
            overflow: 'hidden',
          }}
          {...panResponder.panHandlers}
        >
          <Animated.View
            style={{
              flexDirection: 'row',
              gap: cardGap,
              transform: [{ translateX: trackX }],
            }}
          >
            {onboardingSlides.map(item => (
              <View
                key={item.id}
                style={{
                  width: cardWidth,
                  height: cardHeight,
                  borderRadius: cardRadius,
                  overflow: 'hidden',
                  backgroundColor: item.surface,
                }}
              >
                <Image
                  source={item.image}
                  accessible={false}
                  resizeMode="cover"
                  style={{ width: cardWidth, height: cardHeight }}
                />
              </View>
            ))}
          </Animated.View>
        </View>

        <View
          accessibilityRole="tablist"
          accessibilityLabel="Banner pagination"
          style={{
            marginTop: DESIGN.pillTopGap * scale - (pillTargetHeight - pillHeight) / 2,
            height: pillTargetHeight,
            flexDirection: 'row',
            alignSelf: 'center',
            transform: [{ translateX: DESIGN.pillOffsetX * scale }],
          }}
        >
          {onboardingSlides.map((item, pillIndex) => {
            const active = pillIndex === index;
            return (
              <Pressable
                key={item.id}
                accessibilityRole="tab"
                accessibilityLabel={`Banner ${pillIndex + 1} of ${onboardingSlides.length}`}
                accessibilityState={{ selected: active }}
                aria-selected={active}
                onPress={() => handlePillPress(pillIndex)}
                style={({ pressed }) => [
                  styles.pillTarget,
                  {
                    width: DESIGN.pillTargetWidth * scale,
                    height: pillTargetHeight,
                    opacity: pressed ? 0.7 : 1,
                  },
                  Platform.OS === 'web' && styles.webTarget,
                ]}
              >
                <View
                  style={{
                    width: pillWidth,
                    height: pillHeight,
                    borderRadius: pillHeight / 2,
                    backgroundColor: active ? colors.activePill : colors.inactivePill,
                  }}
                />
              </Pressable>
            );
          })}
        </View>

        <Animated.View
          {...(Platform.OS === 'web' ? { 'aria-live': 'polite' as const } : {})}
          style={{
            marginTop: (-DESIGN.copyTopGap) * scale,
            opacity: copyOpacity,
            transform: [{ translateY: copyRise }],
          }}
        >
          <Text
            maxFontSizeMultiplier={1.3}
            style={[
              styles.eyebrow,
              {
                fontSize: DESIGN.eyebrowSize * scale,
                lineHeight: DESIGN.eyebrowLineHeight * scale,
                letterSpacing: DESIGN.eyebrowLetterSpacing * scale,
              },
            ]}
          >
            {slide.eyebrow}
          </Text>
          <Text
            accessibilityRole="header"
            maxFontSizeMultiplier={1.3}
            style={[
              styles.heading,
              {
                marginTop: DESIGN.eyebrowToHeading * scale,
                fontSize: DESIGN.headingSize * scale,
                lineHeight: DESIGN.headingLineHeight * scale,
              },
            ]}
          >
            {slide.heading}
          </Text>
          <Text
            maxFontSizeMultiplier={1.3}
            style={[
              styles.copy,
              {
                marginTop: DESIGN.headingToCopy * scale,
                fontSize: DESIGN.copySize * scale,
                lineHeight: DESIGN.copyLineHeight * scale,
              },
            ]}
          >
            {slide.body}
          </Text>
        </Animated.View>

        <View style={{ flexGrow: 1, minHeight: DESIGN.minSpacer * scale }} />

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Get started"
          onPress={finish}
          style={({ pressed }) => [
            styles.button,
            {
              height: DESIGN.buttonHeight * scale,
              borderRadius: DESIGN.buttonRadius * scale,
              opacity: pressed ? 0.85 : 1,
            },
            Platform.OS === 'web' && styles.webTarget,
          ]}
        >
          <Text
            maxFontSizeMultiplier={1.3}
            style={[
              styles.buttonLabel,
              { fontSize: DESIGN.buttonLabelSize * scale },
            ]}
          >
            Get started
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  chip: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.chip,
  },
  chipLabel: {
    fontFamily: fontKey('Playpen Sans', 600),
    color: colors.chipLabel,
    includeFontPadding: false,
  },
  skipTarget: {
    width: 44,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  skip: {
    fontFamily: fontKey('Playpen Sans', 400),
    color: colors.skip,
    includeFontPadding: false,
  },
  pillTarget: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyebrow: {
    fontFamily: fontKey('Playpen Sans', 500),
    color: colors.eyebrow,
    textTransform: 'uppercase',
    includeFontPadding: false,
  },
  heading: {
    fontFamily: fontKey('Playpen Sans', 700),
    color: colors.heading,
    includeFontPadding: false,
  },
  copy: {
    fontFamily: fontKey('Playpen Sans', 400),
    color: colors.copy,
    includeFontPadding: false,
  },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.button,
  },
  buttonLabel: {
    fontFamily: fontKey('Playpen Sans', 600),
    color: colors.buttonLabel,
    textAlign: 'center',
    includeFontPadding: false,
  },
  webTarget: {
    cursor: 'pointer',
  },
});
