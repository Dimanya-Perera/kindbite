import { ScreenBackdrop } from '@/ui/ScreenBackdrop';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fontKey } from '@/ui/theme';
import {
  languageOptions,
  loadLanguage,
  saveLanguage,
  type LanguageCode,
} from './languagePreference';

const icon = require('./assets/language-icon.png');

const DESIGN = {
  width: 440,
  statusBarHeight: 44,
  sideMargin: 24,
  iconWidth: 80,
  iconHeight: 81,
  topGap: 40,
  iconToHeading: 31,
  headingSize: 32,
  headingLineHeight: 39,
  subtitleSize: 14,
  subtitleLineHeight: 20,
  subtitleMaxWidth: 352,
  headingToSubtitle: 6,
  subtitleToOptions: 24,
  cardMinHeight: 78,
  cardRadius: 16,
  cardPadding: 20,
  cardGap: 12,
  cardTitleSize: 16,
  cardTitleLineHeight: 22,
  cardHintSize: 12,
  cardHintLineHeight: 17,
  cardHintGap: 6,
  radioSize: 22,
  radioDotSize: 12,
  buttonHeight: 52,
  buttonRadius: 12,
  buttonLabelSize: 16,
  buttonBottom: 44,
} as const;

const colors = {
  background: '#FBF9F6',
  brand: '#1B5E3A',
  heading: '#111827',
  copy: '#374151',
  card: '#FFFFFF',
  cardBorder: '#E2E7E3',
  selectedSurface: '#E8F1EC',
  buttonLabel: '#FFFFFF',
} as const;

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const FADE_MS = 260;
const RISE = 8;
const BUTTON_DELAY_MS = 380;

function entrance(opacity: Animated.Value, rise: Animated.Value, delay: number) {
  return Animated.sequence([
    Animated.delay(delay),
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: FADE_MS,
        easing: Easing.out(Easing.quad),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(rise, {
        toValue: 0,
        duration: FADE_MS,
        easing: Easing.out(Easing.quad),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]),
  ]);
}

export function LanguageSelectScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const scale = Math.min(Math.max(width / DESIGN.width, 0.8), 1.15);

  const [language, setLanguage] = useState<LanguageCode>('en');
  const [preferenceLoaded, setPreferenceLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [reduceMotion, setReduceMotion] = useState<boolean | null>(null);
  const [focused, setFocused] = useState<string | null>(null);

  const headingOpacity = useRef(new Animated.Value(0)).current;
  const headingRise = useRef(new Animated.Value(RISE * scale)).current;
  const optionAnimations = useRef(
    languageOptions.map(() => ({
      opacity: new Animated.Value(0),
      rise: new Animated.Value(RISE * scale),
    })),
  ).current;
  const buttonOpacity = useRef(new Animated.Value(0)).current;
  const buttonRise = useRef(new Animated.Value(RISE * scale)).current;

  const jumpToEnd = useCallback(() => {
    headingOpacity.setValue(1);
    headingRise.setValue(0);
    optionAnimations.forEach(animation => {
      animation.opacity.setValue(1);
      animation.rise.setValue(0);
    });
    buttonOpacity.setValue(1);
    buttonRise.setValue(0);
  }, [buttonOpacity, buttonRise, headingOpacity, headingRise, optionAnimations]);

  useEffect(() => {
    let active = true;
    loadLanguage().then(saved => {
      if (!active) return;
      if (saved) setLanguage(saved);
      setPreferenceLoaded(true);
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
    if (reduceMotion === null || !preferenceLoaded) return;

    if (reduceMotion) {
      jumpToEnd();
      return;
    }

    const animation = Animated.parallel([
      entrance(headingOpacity, headingRise, 100),
      ...optionAnimations.map((option, index) => (
        entrance(option.opacity, option.rise, [170, 230, 300][index])
      )),
      entrance(buttonOpacity, buttonRise, BUTTON_DELAY_MS),
    ]);

    animation.start();
    return () => animation.stop();
  }, [
    buttonOpacity, buttonRise, headingOpacity, headingRise, jumpToEnd,
    optionAnimations, preferenceLoaded, reduceMotion,
  ]);

  const handleContinue = useCallback(async () => {
    if (saving) return;
    setSaving(true);
    await saveLanguage(language);
    router.replace('/onboarding');
  }, [language, router, saving]);

  const topInset = insets.top > 0 ? insets.top : DESIGN.statusBarHeight * scale;
  const bottomInset = Math.max(
    DESIGN.buttonBottom * scale,
    insets.bottom + 10 * scale,
  );

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenBackdrop lightSurface />
      <StatusBar style="dark" />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: DESIGN.sideMargin * scale,
          paddingTop: topInset + DESIGN.topGap * scale,
          paddingBottom: bottomInset,
        }}
        showsVerticalScrollIndicator={false}
      >
        <Image
          source={icon}
          accessible={false}
          style={{
            width: DESIGN.iconWidth * scale,
            height: DESIGN.iconHeight * scale,
            alignSelf: 'center',
          }}
        />

        <Animated.View
          style={{
            marginTop: DESIGN.iconToHeading * scale,
            opacity: headingOpacity,
            transform: [{ translateY: headingRise }],
          }}
        >
          <Text
            accessibilityRole="header"
            maxFontSizeMultiplier={1.3}
            style={[
              styles.heading,
              {
                fontSize: DESIGN.headingSize * scale,
                lineHeight: DESIGN.headingLineHeight * scale * fontScale,
              },
            ]}
          >
            {'Choose Your\nLanguage'}
          </Text>
          <Text
            maxFontSizeMultiplier={1.3}
            style={[
              styles.subtitle,
              {
                maxWidth: DESIGN.subtitleMaxWidth * scale,
                marginTop: DESIGN.headingToSubtitle * scale,
                fontSize: DESIGN.subtitleSize * scale,
                lineHeight: DESIGN.subtitleLineHeight * scale * fontScale,
              },
            ]}
          >
            Select your preferred language. You can change this anytime.
          </Text>
        </Animated.View>

        <View
          accessibilityRole="radiogroup"
          accessibilityLabel="Language"
          style={{
            marginTop: DESIGN.subtitleToOptions * scale,
            gap: DESIGN.cardGap * scale,
          }}
        >
          {languageOptions.map((option, index) => {
            const selected = language === option.code;
            const animation = optionAnimations[index];
            return (
              <Animated.View
                key={option.code}
                style={{
                  opacity: animation.opacity,
                  transform: [{ translateY: animation.rise }],
                }}
              >
                <Pressable
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  aria-checked={selected}
                  accessibilityLabel={`${option.name}. ${option.hint}`}
                  onPress={() => setLanguage(option.code)}
                  onFocus={() => setFocused(option.code)}
                  onBlur={() => setFocused(current => current === option.code ? null : current)}
                  style={({ pressed }) => [
                    styles.card,
                    {
                      minHeight: DESIGN.cardMinHeight * scale,
                      borderRadius: DESIGN.cardRadius * scale,
                      paddingHorizontal: DESIGN.cardPadding * scale,
                      paddingVertical: (DESIGN.cardPadding * 0.75) * scale,
                      borderWidth: (selected ? 1.5 : 1) * scale,
                      borderColor:
                        selected || focused === option.code ? colors.brand : colors.cardBorder,
                      backgroundColor: selected ? colors.selectedSurface : colors.card,
                      opacity: pressed ? 0.85 : 1,
                    },
                    Platform.OS === 'web' && styles.webCard,
                  ]}
                >
                  <View style={styles.cardCopy}>
                    <Text
                      maxFontSizeMultiplier={1.3}
                      style={[
                        styles.cardTitle,
                        {
                          fontSize: DESIGN.cardTitleSize * scale,
                          lineHeight: DESIGN.cardTitleLineHeight * scale * fontScale,
                        },
                      ]}
                    >
                      {option.name}
                    </Text>
                    <Text
                      maxFontSizeMultiplier={1.3}
                      style={[
                        styles.cardHint,
                        {
                          marginTop: DESIGN.cardHintGap * scale,
                          fontSize: DESIGN.cardHintSize * scale,
                          lineHeight: DESIGN.cardHintLineHeight * scale * fontScale,
                        },
                      ]}
                    >
                      {option.hint}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.radio,
                      {
                        width: DESIGN.radioSize * scale,
                        height: DESIGN.radioSize * scale,
                        borderRadius: (DESIGN.radioSize * scale) / 2,
                        borderWidth: (selected ? 2 : 1) * scale,
                        borderColor: selected ? colors.brand : colors.cardBorder,
                        marginLeft: 12 * scale,
                        marginRight: 2 * scale,
                      },
                    ]}
                  >
                    {selected ? (
                      <View
                        style={{
                          width: DESIGN.radioDotSize * scale,
                          height: DESIGN.radioDotSize * scale,
                          borderRadius: (DESIGN.radioDotSize * scale) / 2,
                          backgroundColor: colors.brand,
                        }}
                      />
                    ) : null}
                  </View>
                </Pressable>
              </Animated.View>
            );
          })}
        </View>

        <View style={{ flexGrow: 1, minHeight: 24 * scale }} />

        <Animated.View
          style={{
            opacity: buttonOpacity,
            transform: [{ translateY: buttonRise }],
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: saving }}
            disabled={saving}
            onPress={handleContinue}
            style={({ pressed }) => [
              styles.button,
              {
                height: DESIGN.buttonHeight * scale,
                borderRadius: DESIGN.buttonRadius * scale,
                opacity: pressed || saving ? 0.85 : 1,
              },
              Platform.OS === 'web' && styles.webCard,
            ]}
          >
            <Text
              maxFontSizeMultiplier={1.3}
              style={[
                styles.buttonLabel,
                { fontSize: DESIGN.buttonLabelSize * scale },
              ]}
            >
              Continue
            </Text>
          </Pressable>
        </Animated.View>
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
  heading: {
    fontFamily: fontKey('Playpen Sans', 700),
    color: colors.heading,
    includeFontPadding: false,
  },
  subtitle: {
    fontFamily: fontKey('Playpen Sans', 400),
    color: colors.copy,
    includeFontPadding: false,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardCopy: {
    flex: 1,
    minWidth: 0,
  },
  cardTitle: {
    fontFamily: fontKey('Playpen Sans', 600),
    color: colors.heading,
    includeFontPadding: false,
  },
  cardHint: {
    fontFamily: fontKey('Playpen Sans', 400),
    color: colors.copy,
    includeFontPadding: false,
  },
  radio: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F0F3F1',
  },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.brand,
  },
  buttonLabel: {
    fontFamily: fontKey('Playpen Sans', 600),
    color: colors.buttonLabel,
    textAlign: 'center',
    includeFontPadding: false,
  },
  webCard: {
    cursor: 'pointer',
  },
});
