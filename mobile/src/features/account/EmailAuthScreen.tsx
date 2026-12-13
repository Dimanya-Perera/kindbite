import { ScreenBackdrop } from '@/ui/ScreenBackdrop';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fontKey } from '@/ui/theme';
import {
  AUTH,
  AuthActionButton,
  AuthBackButton,
  AuthHeading,
  AuthIconTile,
  AuthSubtitle,
  authColors,
  authWeb,
  useAuthScale,
} from './AuthFlow';
import { getRegistrationDraft } from './registrationDraft';

// Design units from 11 - Email Auth (440 x 956).
const DESIGN = {
  tileTop: 52,
  tileSize: 88,
  tileRadius: 28,
  iconWidth: 34,
  iconHeight: 40,
  headingTop: 10,
  subtitleTop: 12,
  subtitleMaxWidth: 380,
  linkTop: 12,
  otpTop: 12,
  boxWidth: 58,
  boxHeight: 68,
  boxRadius: 16,
  boxBorder: '#A8C3AA',
  boxFocusFill: '#EDF5EA',
  digitSize: 24,
  errorTop: 8,
  resendTop: 34,
  resendSize: 14,
  resendLineHeight: 18,
  resendMuted: '#5A6860',
  buttonTop: 11,
  buttonRadius: 16,
  bottomPadding: 32,
  footerSafeInset: 8,
} as const;

const CODE_LENGTH = 6;
const RESEND_SECONDS = 30;
const FALLBACK_EMAIL = 'supan.perera@gmail.com';
const PREVIEW_VALID_CODE = '123456';

export function EmailAuthScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const scale = useAuthScale();
  const params = useLocalSearchParams<{ email?: string }>();
  const registration = getRegistrationDraft();
  const email =
    typeof params.email === 'string' && params.email.trim().length > 0
      ? params.email.trim()
      : registration?.email ?? FALLBACK_EMAIL;

  const [digits, setDigits] = useState<string[]>(Array.from({ length: CODE_LENGTH }, () => ''));
  const [focused, setFocused] = useState<string | null>(null);
  const [seconds, setSeconds] = useState(RESEND_SECONDS);
  const [error, setError] = useState<string | null>(null);
  const inputs = useRef<Array<TextInputInstance | null>>([]);

  const topInset = insets.top > 0 ? insets.top : AUTH.statusBarHeight * scale;
  const bottomInset = Math.max(
    DESIGN.bottomPadding * scale,
    insets.bottom + DESIGN.footerSafeInset * scale,
  );

  const code = digits.join('');
  const canVerify = code.length === CODE_LENGTH;

  useEffect(() => {
    const timer = setInterval(() => setSeconds(current => (current > 0 ? current - 1 : 0)), 1000);
    return () => clearInterval(timer);
  }, []);

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else if (registration) {
      router.replace({ pathname: '/account/details', params: { role: registration.role } });
    } else router.replace('/account');
  };

  const focusBox = (index: number) => {
    if (index < 0 || index >= CODE_LENGTH) return;
    inputs.current[index]?.focus();
  };

  const setDigitAt = (index: number, value: string) => {
    setDigits(current => {
      const next = [...current];
      next[index] = value;
      return next;
    });
  };

  const changeDigit = (index: number, value: string) => {
    setError(null);
    const cleaned = value.replace(/\D/g, '');
    if (cleaned.length === 0) {
      setDigitAt(index, '');
      return;
    }

    if (cleaned.length > 1) {
      const spread = cleaned.slice(0, CODE_LENGTH - index).split('');
      setDigits(current => {
        const next = [...current];
        next.fill('', index);
        spread.forEach((digit, offset) => {
          next[index + offset] = digit;
        });
        return next;
      });
      focusBox(Math.min(index + spread.length, CODE_LENGTH - 1));
      return;
    }

    setDigitAt(index, cleaned);
    focusBox(index + 1);
  };

  const keyPress = (index: number, key: string) => {
    if (key !== 'Backspace' || digits[index] !== '' || index === 0) return;
    setDigitAt(index - 1, '');
    focusBox(index - 1);
  };

  const verify = () => {
    if (!canVerify) return;
    if (code !== PREVIEW_VALID_CODE) {
      setError('That code is not valid. Check the code and try again.');
      focusBox(0);
      return;
    }

    if (registration?.role === 'donor') {
      router.push('/account/donor-profile');
    } else if (registration?.role === 'volunteer') {
      router.push('/account/volunteer-details');
    } else if (registration?.role === 'recipient') {
      router.push('/account/recipient-details');
    } else {
      router.replace('/home');
    }
  };

  const changeEmail = () => {
    if (router.canGoBack()) router.back();
    else if (registration) {
      router.replace({ pathname: '/account/details', params: { role: registration.role } });
    } else router.replace('/account');
  };

  const resend = () => {
    if (seconds > 0) return;
    setSeconds(RESEND_SECONDS);
    setError(null);
    setDigits(Array.from({ length: CODE_LENGTH }, () => ''));
    focusBox(0);
  };

  return (
    <View style={styles.screen}>
      <ScreenBackdrop lightSurface />
      <StatusBar style="dark" />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: topInset + AUTH.backTop * scale,
          paddingHorizontal: AUTH.sideMargin * scale,
          paddingBottom: bottomInset,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <AuthBackButton onPress={goBack} scale={scale} />

        <AuthIconTile
          source={require('./assets/shield-check.png')}
          iconWidth={DESIGN.iconWidth}
          iconHeight={DESIGN.iconHeight}
          size={DESIGN.tileSize}
          radius={DESIGN.tileRadius}
          scale={scale}
          style={{ marginTop: DESIGN.tileTop * scale }}
        />

        <AuthHeading scale={scale} style={{ marginTop: DESIGN.headingTop * scale }}>
          Verify Your Account
        </AuthHeading>

        <AuthSubtitle
          scale={scale}
          maxWidth={DESIGN.subtitleMaxWidth}
          style={{ marginTop: DESIGN.subtitleTop * scale }}
        >
          {`Enter the 6-digit code sent to\n${email}`}
        </AuthSubtitle>

        <Pressable
          accessibilityRole="link"
          accessibilityLabel="Change email address"
          hitSlop={{ top: 14, bottom: 14, left: 8, right: 8 }}
          onPress={changeEmail}
          style={({ pressed }) => [
            styles.change,
            { marginTop: DESIGN.linkTop * scale },
            Platform.OS === 'web' && authWeb.target,
            pressed && styles.pressed,
          ]}
        >
          <Text
            maxFontSizeMultiplier={1.3}
            style={[styles.changeLabel, { fontSize: 14 * scale, lineHeight: 18 * scale }]}
          >
            Change email address
          </Text>
        </Pressable>

        <View style={[styles.codeRow, { marginTop: DESIGN.otpTop * scale }]}>
          {digits.map((digit, index) => {
            const active = focused === `digit-${index}`;
            return (
              <TextInput
                key={index}
                ref={element => {
                  inputs.current[index] = element;
                }}
                accessibilityLabel={`Digit ${index + 1} of ${CODE_LENGTH}`}
                accessibilityValue={digit ? { text: digit } : undefined}
                accessibilityHint={error ? 'The entered code is not valid' : undefined}
                autoFocus={index === 0 && Platform.OS !== 'web'}
                maxFontSizeMultiplier={1.3}
                selectTextOnFocus
                value={digit}
                onChangeText={value => changeDigit(index, value)}
                onKeyPress={event => keyPress(index, event.nativeEvent.key)}
                onFocus={() => setFocused(`digit-${index}`)}
                onBlur={() => setFocused(current => (current === `digit-${index}` ? null : current))}
                keyboardType="number-pad"
                autoComplete="one-time-code"
                textContentType={index === 0 ? 'oneTimeCode' : 'none'}
                returnKeyType="done"
                onSubmitEditing={verify}
                underlineColorAndroid="transparent"
                style={[
                  styles.codeBox,
                  {
                    width: DESIGN.boxWidth * scale,
                    height: DESIGN.boxHeight * scale,
                    borderRadius: DESIGN.boxRadius * scale,
                    borderWidth: (active ? 2 : 1) * scale,
                    borderColor: active ? authColors.brand : error ? '#B42318' : DESIGN.boxBorder,
                    backgroundColor: active ? DESIGN.boxFocusFill : authColors.surface,
                    fontSize: DESIGN.digitSize * scale,
                  },
                  Platform.OS === 'web' && authWeb.inputNoRing,
                ]}
              />
            );
          })}
        </View>

        {error ? (
          <Text
            accessibilityRole="alert"
            maxFontSizeMultiplier={1.3}
            style={[styles.error, { marginTop: DESIGN.errorTop * scale }]}
          >
            {error}
          </Text>
        ) : null}

        <View
          style={[
            styles.resendRow,
            { marginTop: error ? DESIGN.resendTop * 0.5 * scale : DESIGN.resendTop * scale },
          ]}
        >
          {seconds > 0 ? (
            <Text
              accessibilityLabel={`Resend code in 00:${String(seconds).padStart(2, '0')}`}
              maxFontSizeMultiplier={1.3}
              style={[
                styles.resend,
                {
                  fontSize: DESIGN.resendSize * scale,
                  lineHeight: DESIGN.resendLineHeight * scale,
                },
              ]}
            >
              Resend code in{' '}
              <Text style={styles.resendTime}>
                00:{String(seconds).padStart(2, '0')}
              </Text>
            </Text>
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Resend code"
              hitSlop={{ top: 13, bottom: 13, left: 8, right: 8 }}
              onPress={resend}
              style={({ pressed }) => pressed && styles.pressed}
            >
              <Text
                maxFontSizeMultiplier={1.3}
                style={[
                  styles.resendAction,
                  {
                    fontSize: DESIGN.resendSize * scale,
                    lineHeight: DESIGN.resendLineHeight * scale,
                  },
                ]}
              >
                Resend code
              </Text>
            </Pressable>
          )}
        </View>

        <AuthActionButton
          label="Verify & Continue"
          onPress={verify}
          disabled={!canVerify}
          scale={scale}
          radius={DESIGN.buttonRadius}
          style={{ marginTop: DESIGN.buttonTop * scale }}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: authColors.background },
  scroll: { flex: 1 },
  change: { alignSelf: 'center' },
  changeLabel: {
    fontFamily: fontKey('Playpen Sans', 600),
    color: authColors.brand,
    textAlign: 'center',
    includeFontPadding: false,
  },
  codeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  codeBox: {
    padding: 0,
    textAlign: 'center',
    fontFamily: fontKey('Playpen Sans', 600),
    color: authColors.heading,
    includeFontPadding: false,
  },
  error: {
    alignSelf: 'center',
    maxWidth: 360,
    fontFamily: fontKey('Playpen Sans', 400),
    fontSize: 13,
    lineHeight: 18,
    color: '#B42318',
    textAlign: 'center',
  },
  resendRow: { alignItems: 'center' },
  resend: {
    fontFamily: fontKey('Playpen Sans', 400),
    color: DESIGN.resendMuted,
    textAlign: 'center',
    includeFontPadding: false,
  },
  resendTime: {
    fontFamily: fontKey('Playpen Sans', 400),
    color: '#1B5E3A',
  },
  resendAction: {
    fontFamily: fontKey('Playpen Sans', 600),
    color: authColors.brand,
    textAlign: 'center',
    includeFontPadding: false,
  },
  pressed: { opacity: 0.7 },
});
