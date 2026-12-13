import {
  languageOptions,
  loadLanguage,
  saveLanguage,
  type LanguageCode,
} from '@/features/account/languagePreference';
import { usePreviewName } from '@/shared/previewIdentity';
import { useRecipientSession } from '@/shared/recipientSession';
import { roleLabels } from '@/shared/roles';
import { useWallet } from '@/shared/wallet';
import { fontKey } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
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
  accountEmail,
  defaultPreferences,
  initials,
  parsePreferences,
  sections,
  settingsKey,
  staticValues,
  themeNames,
  type Preferences,
  type SettingsRow,
  type ToggleKey,
  type ValueId,
} from './settings';

// Design units from the 440 × 956 Settings frame.
const DESIGN = {
  width: 440,
  sideMargin: 20,
  headerTop: 7,
  backSize: 42,
  headerToCard: 19,
  cardRadius: 16,
  profileHeight: 96,
  avatar: 52,
  sectionTop: 23,
  sectionLine: 14,
  sectionGap: 9,
  rowSimple: 47,
  rowSubtitle: 66,
  rowToggle: 55,
  rowStacked: 67,
  rowInsetLeft: 17,
  rowInsetRight: 18,
  toggleWidth: 48,
  toggleHeight: 27,
  toggleKnob: 21,
  savedHeight: 30,
  bottomSpace: 33,
} as const;

const LIGHT = {
  page: '#F7F9F5',
  card: '#FFFFFF',
  profile: '#E9F3EB',
  ink: '#202B24',
  soft: '#526258',
  accent: '#156730',
  section: '#45604E',
  divider: '#E5EAE4',
  toggleOff: '#87938A',
  knob: '#FFFFFF',
  saved: '#E5F0E7',
  danger: '#B42324',
  border: 'transparent',
  pressed: '#F2F6F1',
  scrim: 'rgba(17, 24, 39, 0.38)',
  avatarInk: '#FFFFFF',
};

const DARK: typeof LIGHT = {
  page: '#15221C',
  card: '#27372B',
  profile: '#294636',
  ink: '#E5F2E9',
  soft: '#B1C5B8',
  accent: '#9CE3AC',
  section: '#BCCDC1',
  divider: '#34483C',
  toggleOff: '#5C6E62',
  knob: '#F7F9F5',
  saved: '#2C4435',
  danger: '#FFADB1',
  border: '#43594A',
  pressed: '#2E4034',
  scrim: 'rgba(0, 0, 0, 0.5)',
  avatarInk: '#15221C',
};

const BOLD = fontKey('Playpen Sans', 700);
const SEMIBOLD = fontKey('Playpen Sans', 600);
const REGULAR = fontKey('Playpen Sans', 400);
const USE_NATIVE_DRIVER = Platform.OS !== 'web';

// Waits for the OS preference so the first frame is already correct.
function useReduceMotionSetting() {
  const [reduceMotion, setReduceMotion] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (active) setReduceMotion(value);
      })
      .catch(() => {
        if (active) setReduceMotion(false);
      });
    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      setReduceMotion,
    );
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  return reduceMotion;
}

export function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { width: viewportWidth } = useWindowDimensions();
  const { isDark, toggle } = useTheme();
  const router = useRouter();
  const { role } = useRecipientSession();
  const name = usePreviewName(role);
  const wallet = useWallet();
  const reduceMotion = useReduceMotionSetting();
  const colors = isDark ? DARK : LIGHT;

  const contentWidth = Math.min(
    viewportWidth - DESIGN.sideMargin * 2,
    520,
  );
  const scale = Math.min(
    Math.max(contentWidth / (DESIGN.width - DESIGN.sideMargin * 2), 0.82),
    1.16,
  );

  const [prefs, setPrefs] = useState<Preferences>(defaultPreferences);
  const [language, setLanguage] = useState<LanguageCode>('en');
  const [confirming, setConfirming] = useState<'logout' | 'delete'>();
  const savedPulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    let active = true;
    Promise.all([AsyncStorage.getItem(settingsKey), loadLanguage()])
      .then(([raw, code]) => {
        if (!active) return;
        setPrefs(parsePreferences(raw));
        if (code) setLanguage(code);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const celebrate = useCallback(() => {
    savedPulse.stopAnimation();
    if (reduceMotion !== false) {
      savedPulse.setValue(1);
      return;
    }
    Animated.sequence([
      Animated.timing(savedPulse, {
        toValue: 1.08,
        duration: 110,
        easing: Easing.out(Easing.quad),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.spring(savedPulse, {
        toValue: 1,
        friction: 5,
        tension: 160,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start();
  }, [reduceMotion, savedPulse]);

  function changeToggle(key: ToggleKey, value: boolean) {
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    void AsyncStorage.setItem(settingsKey, JSON.stringify(next)).catch(() => {});
    celebrate();
  }

  function changeTheme() {
    toggle();
    celebrate();
  }

  function changeLanguage() {
    const index = languageOptions.findIndex((option) => option.code === language);
    const next = languageOptions[(index + 1) % languageOptions.length].code;
    setLanguage(next);
    void saveLanguage(next);
    celebrate();
  }

  function pressRow(row: SettingsRow) {
    if (row.kind === 'value' && row.id === 'theme') changeTheme();
    else if (row.kind === 'value' && row.id === 'language') changeLanguage();
    else if (row.kind === 'action') setConfirming(row.id);
  }

  const languageOption =
    languageOptions.find((option) => option.code === language) ??
    languageOptions[0];
  const languageHint = `Switch to ${languageOptions
    .filter((option) => option.code !== language)
    .map((option) => option.name)
    .join(' or ')}`;

  function valueFor(id: ValueId) {
    if (id === 'theme') return themeNames[isDark ? 'dark' : 'light'];
    if (id === 'language') {
      return `${languageOption.name} (${language.toUpperCase()})`;
    }
    return staticValues[id];
  }

  const goBack = () =>
    router.canGoBack() ? router.back() : router.replace('/home');

  return (
    <View style={[styles.screen, { backgroundColor: colors.page }]}>
      <View
        style={{
          paddingTop: insets.top + DESIGN.headerTop * scale,
          paddingHorizontal: DESIGN.sideMargin * scale,
        }}
      >
        <View
          style={{
            height: DESIGN.backSize * scale,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            onPress={goBack}
            style={({ pressed }) => [
              styles.back,
              {
                width: DESIGN.backSize * scale,
                height: DESIGN.backSize * scale,
                borderRadius: (DESIGN.backSize * scale) / 2,
                backgroundColor: colors.card,
                borderColor: colors.divider,
              },
              pressed && styles.pressedControl,
            ]}
          >
            <View
              style={{
                width: 9 * scale,
                height: 9 * scale,
                marginLeft: 3 * scale,
                borderLeftWidth: 2 * scale,
                borderBottomWidth: 2 * scale,
                borderColor: colors.ink,
                transform: [{ rotate: '45deg' }],
              }}
            />
          </Pressable>

          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              alignItems: 'center',
            }}
          >
            <Text
              maxFontSizeMultiplier={1.3}
              accessibilityRole="header"
              style={{
                fontFamily: BOLD,
                fontSize: 24 * scale,
                lineHeight: 30 * scale,
                color: colors.ink,
                includeFontPadding: false,
              }}
            >
              Settings
            </Text>
          </View>

          <Animated.View
            accessibilityLiveRegion="polite"
            style={[
              styles.saved,
              {
                height: DESIGN.savedHeight * scale,
                borderRadius: (DESIGN.savedHeight * scale) / 2,
                paddingHorizontal: 13 * scale,
                backgroundColor: colors.saved,
                transform: [{ scale: savedPulse }],
              },
            ]}
          >
            <Text
              maxFontSizeMultiplier={1.2}
              style={{
                fontFamily: SEMIBOLD,
                fontSize: 12 * scale,
                lineHeight: 18 * scale,
                color: colors.accent,
                includeFontPadding: false,
              }}
            >
              Saved ✓
            </Text>
          </Animated.View>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{
          paddingHorizontal: DESIGN.sideMargin * scale,
          paddingTop: DESIGN.headerToCard * scale,
          paddingBottom: insets.bottom + DESIGN.bottomSpace * scale,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={{
            minHeight: DESIGN.profileHeight * scale,
            borderRadius: DESIGN.cardRadius * scale,
            backgroundColor: colors.profile,
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 17 * scale,
          }}
        >
          <View
            style={{
              width: DESIGN.avatar * scale,
              height: DESIGN.avatar * scale,
              borderRadius: (DESIGN.avatar * scale) / 2,
              backgroundColor: colors.accent,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text
              maxFontSizeMultiplier={1.2}
              style={{
                fontFamily: BOLD,
                fontSize: 16.5 * scale,
                letterSpacing: 0.2 * scale,
                color: colors.avatarInk,
                includeFontPadding: false,
              }}
            >
              {initials(name)}
            </Text>
          </View>

          <View style={{ flex: 1, minWidth: 0, marginLeft: 2 * scale }}>
            <Text
              numberOfLines={1}
              maxFontSizeMultiplier={1.25}
              style={{
                fontFamily: BOLD,
                fontSize: 18 * scale,
                lineHeight: 22 * scale,
                color: colors.ink,
                includeFontPadding: false,
              }}
            >
              {name}
            </Text>
            <Text
              numberOfLines={1}
              maxFontSizeMultiplier={1.25}
              style={{
                marginTop: 4 * scale,
                fontFamily: SEMIBOLD,
                fontSize: 11.5 * scale,
                lineHeight: 16 * scale,
                color: colors.accent,
                includeFontPadding: false,
              }}
            >
              {roleLabels[role]} • Level {wallet.level}
            </Text>
            <Text
              numberOfLines={1}
              maxFontSizeMultiplier={1.25}
              style={{
                marginTop: 3 * scale,
                fontFamily: REGULAR,
                fontSize: 11.5 * scale,
                lineHeight: 15 * scale,
                color: colors.soft,
                includeFontPadding: false,
              }}
            >
              {accountEmail(name)}
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Edit profile"
            onPress={() => router.push('/profile')}
            style={({ pressed }) => [
              styles.edit,
              { gap: 3 * scale },
              pressed && styles.pressedControl,
            ]}
          >
            <Text
              maxFontSizeMultiplier={1.2}
              style={{
                fontFamily: SEMIBOLD,
                fontSize: 13 * scale,
                color: colors.accent,
                includeFontPadding: false,
              }}
            >
              Edit
            </Text>
            <Text
              maxFontSizeMultiplier={1.2}
              style={{
                fontFamily: SEMIBOLD,
                fontSize: 14 * scale,
                lineHeight: 18 * scale,
                color: colors.accent,
                includeFontPadding: false,
              }}
            >
              ›
            </Text>
          </Pressable>
        </View>

        {sections.map((section) => (
          <View key={section.label}>
            <Text
              maxFontSizeMultiplier={1.3}
              style={{
                marginTop: DESIGN.sectionTop * scale,
                marginBottom: DESIGN.sectionGap * scale,
                fontFamily: SEMIBOLD,
                fontSize: 10.5 * scale,
                lineHeight: DESIGN.sectionLine * scale,
                letterSpacing: 1 * scale,
                color: colors.section,
                includeFontPadding: false,
              }}
            >
              {section.label}
            </Text>
            <View
              style={[
                styles.card,
                {
                  borderRadius: DESIGN.cardRadius * scale,
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                },
                isDark && styles.darkBorder,
              ]}
            >
              {section.rows.map((row, index) => (
                <RowView
                  key={`${section.label}-${index}`}
                  row={row}
                  first={index === 0}
                  value={row.kind === 'value' ? valueFor(row.id) : ''}
                  hint={
                    row.kind === 'value' && row.id === 'language'
                      ? languageHint
                      : row.kind === 'toggle' || row.kind === 'value'
                        ? row.hint
                        : undefined
                  }
                  prefs={prefs}
                  scale={scale}
                  colors={colors}
                  reduceMotion={reduceMotion}
                  onToggle={changeToggle}
                  onPress={pressRow}
                />
              ))}
            </View>
          </View>
        ))}
      </ScrollView>

      {confirming ? (
        <ConfirmDialog
          action={confirming}
          scale={scale}
          colors={colors}
          onCancel={() => setConfirming(undefined)}
          onConfirm={() => {
            setConfirming(undefined);
            router.replace('/account');
          }}
        />
      ) : null}
    </View>
  );
}

function RowView({
  row,
  first,
  value,
  hint,
  prefs,
  scale,
  colors,
  reduceMotion,
  onToggle,
  onPress,
}: {
  row: SettingsRow;
  first: boolean;
  value: string;
  hint?: string;
  prefs: Preferences;
  scale: number;
  colors: typeof LIGHT;
  reduceMotion: boolean | null;
  onToggle: (key: ToggleKey, value: boolean) => void;
  onPress: (row: SettingsRow) => void;
}) {
  const showHint = !!hint && row.kind !== 'action' && row.kind !== 'link';
  const height =
    row.kind === 'toggle'
      ? showHint
        ? DESIGN.rowSubtitle
        : DESIGN.rowToggle
      : row.kind === 'value' && row.stacked
        ? DESIGN.rowStacked
        : showHint
          ? DESIGN.rowSubtitle
          : DESIGN.rowSimple;
  const interactive =
    row.kind === 'toggle' ||
    row.kind === 'action' ||
    (row.kind === 'value' && (row.id === 'theme' || row.id === 'language'));

  const title = (
    <Text
      numberOfLines={1}
      maxFontSizeMultiplier={1.3}
      style={{
        fontFamily: SEMIBOLD,
        fontSize: 14 * scale,
        lineHeight: 20 * scale,
        color: colors.ink,
        includeFontPadding: false,
      }}
    >
      {row.label}
    </Text>
  );

  const hintText = showHint ? (
    <Text
      numberOfLines={2}
      maxFontSizeMultiplier={1.3}
      style={{
        marginTop: 2 * scale,
        fontFamily: REGULAR,
        fontSize: 12 * scale,
        lineHeight: 16 * scale,
        color: colors.soft,
        includeFontPadding: false,
      }}
    >
      {hint}
    </Text>
  ) : null;

  const rowStyle = {
    minHeight: height * scale,
    paddingLeft: DESIGN.rowInsetLeft * scale,
    paddingRight: DESIGN.rowInsetRight * scale,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
  };

  const divider = !first ? (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: 1,
        backgroundColor: colors.divider,
      }}
    />
  ) : null;

  if (row.kind === 'toggle') {
    const on = prefs[row.key];
    return (
      <Pressable
        accessibilityRole="switch"
        accessibilityLabel={row.label}
        accessibilityHint={hint}
        accessibilityState={{ checked: on }}
        aria-checked={on}
        onPress={() => onToggle(row.key, !on)}
        style={({ pressed }) => [
          rowStyle,
          pressed && { backgroundColor: colors.pressed },
        ]}
      >
        {divider}
        <View style={{ flex: 1, minWidth: 0, paddingRight: 8 * scale }}>
          {title}
          {hintText}
        </View>
        <Toggle
          on={on}
          scale={scale}
          colors={colors}
          reduceMotion={reduceMotion}
        />
      </Pressable>
    );
  }

  if (row.kind === 'value') {
    const body = row.stacked ? (
      <View style={{ flex: 1, minWidth: 0 }}>
        {title}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            marginTop: 2 * scale,
          }}
        >
          <Text
            numberOfLines={1}
            maxFontSizeMultiplier={1.3}
            style={{
              flex: 1,
              fontFamily: SEMIBOLD,
              fontSize: 12 * scale,
              lineHeight: 18 * scale,
              color: colors.accent,
              includeFontPadding: false,
            }}
          >
            {value}
          </Text>
          {row.chevron ? (
            <Chevron scale={scale} color={colors.accent} />
          ) : null}
        </View>
      </View>
    ) : (
      <>
        <View style={{ flex: 1, minWidth: 0, paddingRight: 8 * scale }}>
          {title}
          {hintText}
        </View>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 3 * scale,
            flexShrink: 0,
          }}
        >
          <Text
            numberOfLines={1}
            maxFontSizeMultiplier={1.3}
            style={{
              fontFamily: SEMIBOLD,
              fontSize: 12 * scale,
              lineHeight: 18 * scale,
              color: colors.accent,
              includeFontPadding: false,
            }}
          >
            {value}
          </Text>
          {row.chevron ? (
            <Chevron scale={scale} color={colors.accent} />
          ) : null}
        </View>
      </>
    );

    if (!interactive) {
      return (
        <View style={rowStyle}>
          {divider}
          {body}
        </View>
      );
    }

    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${row.label}, ${value}`}
        accessibilityHint={
          row.id === 'theme'
            ? 'Switches the app theme'
            : 'Switches to the next language'
        }
        onPress={() => onPress(row)}
        style={({ pressed }) => [
          rowStyle,
          pressed && { backgroundColor: colors.pressed },
        ]}
      >
        {divider}
        {body}
      </Pressable>
    );
  }

  if (row.kind === 'action') {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={row.label}
        onPress={() => onPress(row)}
        style={({ pressed }) => [
          rowStyle,
          pressed && { backgroundColor: colors.pressed },
        ]}
      >
        {divider}
        <Text
          numberOfLines={1}
          maxFontSizeMultiplier={1.3}
          style={{
            flex: 1,
            fontFamily: SEMIBOLD,
            fontSize: 14 * scale,
            lineHeight: 20 * scale,
            color: colors.danger,
            includeFontPadding: false,
          }}
        >
          {row.label}
        </Text>
        {row.id === 'logout' ? (
          <PowerIcon size={14 * scale} color={colors.danger} background={colors.card} />
        ) : (
          <Chevron scale={scale} color={colors.danger} />
        )}
      </Pressable>
    );
  }

  return (
    <View style={rowStyle}>
      {divider}
      <View style={{ flex: 1, minWidth: 0, paddingRight: 8 * scale }}>
        {title}
      </View>
      <Chevron scale={scale} color={colors.accent} />
    </View>
  );
}

function Chevron({ scale, color }: { scale: number; color: string }) {
  return (
    <Text
      accessible={false}
      style={{
        fontFamily: SEMIBOLD,
        fontSize: 14 * scale,
        lineHeight: 18 * scale,
        color,
        includeFontPadding: false,
      }}
    >
      ›
    </Text>
  );
}

function Toggle({
  on,
  scale,
  colors,
  reduceMotion,
}: {
  on: boolean;
  scale: number;
  colors: typeof LIGHT;
  reduceMotion: boolean | null;
}) {
  const position = useRef(new Animated.Value(on ? 1 : 0)).current;

  useEffect(() => {
    if (reduceMotion !== false) {
      position.setValue(on ? 1 : 0);
      return;
    }
    const animation = Animated.timing(position, {
      toValue: on ? 1 : 0,
      duration: 160,
      easing: Easing.out(Easing.quad),
      useNativeDriver: USE_NATIVE_DRIVER,
    });
    animation.start();
    return () => animation.stop();
  }, [on, position, reduceMotion]);

  const width = DESIGN.toggleWidth * scale;
  const height = DESIGN.toggleHeight * scale;
  const knob = DESIGN.toggleKnob * scale;
  const pad = (height - knob) / 2;

  return (
    <View
      style={{
        width,
        height,
        borderRadius: height / 2,
        paddingHorizontal: pad,
        justifyContent: 'center',
        backgroundColor: on ? colors.accent : colors.toggleOff,
      }}
    >
      <Animated.View
        style={{
          width: knob,
          height: knob,
          borderRadius: knob / 2,
          backgroundColor: colors.knob,
          boxShadow: '0px 1px 2px rgba(16, 24, 20, 0.18)',
          transform: [
            {
              translateX: position.interpolate({
                inputRange: [0, 1],
                outputRange: [0, width - knob - pad * 2],
              }),
            },
          ],
        }}
      />
    </View>
  );
}

// A power glyph drawn from views, so it needs no extra icon asset.
function PowerIcon({
  size,
  color,
  background,
}: {
  size: number;
  color: string;
  background: string;
}) {
  const stroke = Math.max(1.5, size * 0.15);
  return (
    <View style={{ width: size, height: size }}>
      <View
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          right: 0,
          bottom: 0,
          borderRadius: size / 2,
          borderWidth: stroke,
          borderColor: color,
        }}
      />
      <View
        style={{
          position: 'absolute',
          left: size / 2 - stroke,
          top: -stroke / 2,
          width: stroke * 2,
          height: stroke * 1.6,
          backgroundColor: background,
        }}
      />
      <View
        style={{
          position: 'absolute',
          left: size / 2 - stroke / 2,
          top: 0,
          width: stroke,
          height: size * 0.58,
          backgroundColor: color,
        }}
      />
    </View>
  );
}

function ConfirmDialog({
  action,
  scale,
  colors,
  onCancel,
  onConfirm,
}: {
  action: 'logout' | 'delete';
  scale: number;
  colors: typeof LIGHT;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const logout = action === 'logout';
  return (
    <View style={[StyleSheet.absoluteFill, styles.dialogOverlay]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Dismiss"
        onPress={onCancel}
        style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]}
      />
      <View
        accessibilityViewIsModal
        style={[
          styles.dialog,
          {
            borderRadius: 20 * scale,
            borderColor: colors.divider,
            backgroundColor: colors.card,
          },
        ]}
      >
        <Text
          accessibilityRole="header"
          maxFontSizeMultiplier={1.3}
          style={{
            fontFamily: BOLD,
            fontSize: 19 * scale,
            lineHeight: 27 * scale,
            color: colors.ink,
            textAlign: 'center',
            includeFontPadding: false,
          }}
        >
          {logout ? 'Log out of KindBite?' : 'Delete this account?'}
        </Text>
        <Text
          maxFontSizeMultiplier={1.3}
          style={{
            fontFamily: REGULAR,
            fontSize: 13 * scale,
            lineHeight: 20 * scale,
            color: colors.soft,
            textAlign: 'center',
            includeFontPadding: false,
          }}
        >
          {logout
            ? 'You can sign back in anytime to keep sharing kindness.'
            : 'This removes the profile, pet and rescue history in this preview.'}
        </Text>
        <View style={{ flexDirection: 'row', gap: 12 * scale }}>
          <Pressable
            accessibilityRole="button"
            onPress={onCancel}
            style={({ pressed }) => [
              styles.dialogAction,
              {
                minHeight: 48 * scale,
                borderRadius: 12 * scale,
                borderColor: colors.divider,
                backgroundColor: colors.page,
              },
              pressed && styles.pressedControl,
            ]}
          >
            <Text
              style={{
                fontFamily: SEMIBOLD,
                fontSize: 15 * scale,
                color: colors.ink,
                includeFontPadding: false,
              }}
            >
              Cancel
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={onConfirm}
            style={({ pressed }) => [
              styles.dialogAction,
              {
                minHeight: 48 * scale,
                borderRadius: 12 * scale,
                backgroundColor: logout ? colors.accent : colors.danger,
              },
              pressed && styles.pressedControl,
            ]}
          >
            <Text
              style={{
                fontFamily: SEMIBOLD,
                fontSize: 15 * scale,
                color: logout ? colors.avatarInk : colors.card,
                includeFontPadding: false,
              }}
            >
              {logout ? 'Yes, Log Out' : 'Delete Account'}
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scroll: { flex: 1 },
  back: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  pressedControl: { opacity: 0.72 },
  saved: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  edit: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
  },
  card: {
    borderWidth: 0,
    overflow: 'hidden',
  },
  darkBorder: { borderWidth: StyleSheet.hairlineWidth },
  dialogOverlay: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  dialog: {
    width: '100%',
    maxWidth: 340,
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 20,
    borderWidth: 1,
  },
  dialogAction: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
});
