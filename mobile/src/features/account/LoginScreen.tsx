import { ScreenBackdrop } from '@/ui/ScreenBackdrop';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useId, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
  type TextStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fontKey, palette } from '@/ui/theme';
import { useReduceMotion } from './AuthFlow';
import { clearRegistrationDraft } from './registrationDraft';

// Design units from the 440 x 956 login frames (04A email, 04B phone).
const DESIGN = {
  width: 440,
  statusBarHeight: 44,
  heroTop: 12,
  heroWidth: 392,
  heroHeight: 208,
  heroRadius: 24,
  sideMargin: 28,
  headingSize: 35,
  headingLineHeight: 44,
  headingTop: 33,
  subtitleSize: 16,
  subtitleLineHeight: 24,
  subtitleTop: 8,
  segmentTop: 18,
  segmentHeight: 52,
  segmentRadius: 26,
  segmentPadding: 4,
  segmentLabelSize: 15,
  labelSize: 14,
  labelLineHeight: 18,
  labelTop: 18,
  phoneLabelTop: 23,
  labelToInput: 7,
  inputRadius: 14,
  inputTallHeight: 58,
  inputHeight: 48,
  inputTextSize: 16,
  inputTextLineHeight: 22,
  inputPadding: 20,
  passwordTop: 35,
  phonePasswordTop: 30,
  showTargetWidth: 52,
  showSize: 14,
  forgotTop: 47,
  forgotSize: 14,
  forgotLineHeight: 18,
  buttonTop: 10,
  buttonHeight: 58,
  buttonRadius: 12,
  buttonLabelSize: 16,
  dividerTop: 14,
  dividerHeight: 16,
  dividerSize: 12,
  dividerLineHeight: 16,
  socialTop: 11,
  socialHeight: 52,
  socialRadius: 12,
  socialGap: 16,
  socialLabelSize: 14,
  socialIconGap: 12,
  footerTop: 23,
  footerSize: 14,
  footerLineHeight: 18,
  bottomPadding: 24,
  countryWidth: 91,
  countryGap: 12,
} as const;

const colors = {
  background: '#FBF9F6',
  heading: '#173F29',
  subtitle: '#687267',
  label: '#263F2E',
  placeholder: '#758072',
  inputText: '#173F29',
  inputBorder: '#D8E1D5',
  segmentTrack: '#EDF2E9',
  segmentActive: palette.forest,
  segmentActiveLabel: '#FFFFFF',
  segmentLabel: '#586752',
  button: palette.forest,
  buttonLabel: '#FFFFFF',
  link: palette.forest,
  divider: '#EEF0E9',
  dividerLabel: '#697565',
  footer: '#647067',
  socialLabel: '#173F29',
  card: '#FFFFFF',
  focused: palette.forest,
} as const;

type Mode = 'email' | 'phone';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

export function LoginScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ identifier?: string }>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const scale = Math.min(Math.max(width / DESIGN.width, 0.8), 1.15);
  const scaleRef = useRef(scale);
  scaleRef.current = scale;

  const reduceMotion = useReduceMotion();

  const [mode, setMode] = useState<Mode>('email');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  // The approved frames show a filled password field, so the demo starts with
  // eight masked characters.
  const [password, setPassword] = useState('password');
  const [showPassword, setShowPassword] = useState(false);
  const [focused, setFocused] = useState<string | null>(null);
  const [trackWidth, setTrackWidth] = useState(0);

  const emailLabelId = useId();
  const phoneLabelId = useId();
  const countryLabelId = useId();
  const passwordLabelId = useId();

  const resetIdentifier =
    typeof params.identifier === 'string' ? params.identifier.trim() : '';

  useEffect(() => {
    if (!resetIdentifier) return;
    if (resetIdentifier.includes('@')) {
      setEmail(resetIdentifier);
      setMode('email');
    } else {
      setPhone(resetIdentifier);
      setMode('phone');
    }
  }, [resetIdentifier]);

  // 0 = email, 1 = phone. The thumb slides between the two segment halves and
  // the labels fade between their active and idle colours in step with it.
  const thumb = useRef(new Animated.Value(0)).current;
  const fieldFade = useRef(new Animated.Value(1)).current;
  const fieldRise = useRef(new Animated.Value(0)).current;
  const firstMode = useRef(true);

  useEffect(() => {
    const target = mode === 'phone' ? 1 : 0;
    if (reduceMotion) {
      thumb.setValue(target);
      return;
    }
    const animation = Animated.timing(thumb, {
      toValue: target,
      duration: 260,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });
    animation.start();
    return () => animation.stop();
  }, [mode, reduceMotion, thumb]);

  useEffect(() => {
    if (firstMode.current) {
      firstMode.current = false;
      return;
    }
    const currentScale = scaleRef.current;
    if (reduceMotion) {
      fieldFade.setValue(1);
      fieldRise.setValue(0);
      return;
    }
    fieldFade.setValue(0);
    fieldRise.setValue(8 * currentScale);
    const animation = Animated.parallel([
      Animated.timing(fieldFade, {
        toValue: 1,
        duration: 220,
        easing: Easing.out(Easing.quad),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(fieldRise, {
        toValue: 0,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [mode, reduceMotion, fieldFade, fieldRise]);

  const topInset = insets.top > 0 ? insets.top : DESIGN.statusBarHeight * scale;
  const labelTop = (mode === 'phone' ? DESIGN.phoneLabelTop : DESIGN.labelTop) * scale;
  const passwordTop = (mode === 'phone' ? DESIGN.phonePasswordTop : DESIGN.passwordTop) * scale;

  const segmentPad = DESIGN.segmentPadding * scale;
  const segmentInnerHeight = Math.max(DESIGN.segmentHeight * scale - segmentPad * 2, 44);
  const segmentThumbWidth = Math.max((trackWidth - segmentPad * 2) / 2, 0);
  const segmentThumbRadius = (DESIGN.segmentRadius - DESIGN.segmentPadding - 1) * scale;

  const logIn = () => {
    // Drop any half-finished registration so it cannot prefill a later sign-up.
    clearRegistrationDraft();
    router.replace('/home');
  };
  const openProvider = (provider: 'google' | 'apple') =>
    router.push(`/sign-in?provider=${provider}`);

  const focusProps = (key: string) => ({
    onFocus: () => setFocused(key),
    onBlur: () => setFocused(current => (current === key ? null : current)),
  });

  const fieldLabelStyle = [
    styles.label,
    { fontSize: DESIGN.labelSize * scale, lineHeight: DESIGN.labelLineHeight * scale },
  ];
  const inputTextStyle = [
    styles.inputText,
    {
      fontSize: DESIGN.inputTextSize * scale,
      lineHeight: DESIGN.inputTextLineHeight * scale,
    },
    // The shell paints the focus ring, so the browser default ring on the
    // input itself would double up.
    Platform.OS === 'web' ? styles.webInputNoRing : undefined,
  ];

  const inputShell = (height: number, isFocused: boolean) => [
    styles.inputShell,
    {
      height: height * scale,
      borderRadius: DESIGN.inputRadius * scale,
      borderColor: isFocused ? colors.focused : colors.inputBorder,
      paddingHorizontal: DESIGN.inputPadding * scale,
    },
  ];

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenBackdrop lightSurface />
      <StatusBar style="dark" />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{
          paddingTop: topInset + DESIGN.heroTop * scale,
          paddingHorizontal: DESIGN.sideMargin * scale,
          paddingBottom: DESIGN.bottomPadding * scale,
        }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      >
        <Image
          accessible={false}
          source={require('./assets/login-hero.png')}
          resizeMode="cover"
          style={{
            width: DESIGN.heroWidth * scale,
            height: DESIGN.heroHeight * scale,
            borderRadius: DESIGN.heroRadius * scale,
          }}
        />

        <Text
          accessibilityRole="header"
          maxFontSizeMultiplier={1.3}
          style={[
            styles.heading,
            {
              marginTop: DESIGN.headingTop * scale,
              fontSize: DESIGN.headingSize * scale,
              lineHeight: DESIGN.headingLineHeight * scale,
            },
          ]}
        >
          Welcome Back
        </Text>
        <Text
          maxFontSizeMultiplier={1.3}
          style={[
            styles.subtitle,
            {
              marginTop: DESIGN.subtitleTop * scale,
              fontSize: DESIGN.subtitleSize * scale,
              lineHeight: DESIGN.subtitleLineHeight * scale,
            },
          ]}
        >
          Sign in to continue sharing and rescuing meals
        </Text>

        <View
          accessibilityRole="tablist"
          accessibilityLabel="Sign in with"
          onLayout={event => setTrackWidth(event.nativeEvent.layout.width)}
          style={[
            styles.segment,
            {
              marginTop: DESIGN.segmentTop * scale,
              height: DESIGN.segmentHeight * scale,
              borderRadius: DESIGN.segmentRadius * scale,
              padding: segmentPad,
            },
          ]}
        >
          {trackWidth > 0 ? (
            <Animated.View
              accessible={false}
              pointerEvents="none"
              style={[
                styles.segmentThumb,
                {
                  left: segmentPad,
                  top: segmentPad,
                  width: segmentThumbWidth,
                  height: segmentInnerHeight,
                  borderRadius: segmentThumbRadius,
                  transform: [
                    {
                      translateX: thumb.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, segmentThumbWidth],
                      }),
                    },
                  ],
                },
              ]}
            />
          ) : null}
          {(['email', 'phone'] as const).map(option => {
            const active = mode === option;
            const label = option === 'email' ? 'Email' : 'Phone';
            const labelColor = thumb.interpolate({
              inputRange: [0, 1],
              outputRange:
                option === 'email'
                  ? [colors.segmentActiveLabel, colors.segmentLabel]
                  : [colors.segmentLabel, colors.segmentActiveLabel],
            });
            return (
              <Pressable
                key={option}
                accessibilityRole="tab"
                accessibilityLabel={label}
                accessibilityState={{ selected: active }}
                aria-selected={active}
                onPress={() => setMode(option)}
                style={({ pressed }) => [
                  styles.segmentButton,
                  Platform.OS === 'web' && styles.webTarget,
                  pressed && styles.pressed,
                ]}
              >
                <Animated.Text
                  maxFontSizeMultiplier={1.3}
                  style={[
                    styles.segmentLabel,
                    {
                      fontSize: DESIGN.segmentLabelSize * scale,
                      lineHeight: DESIGN.segmentLabelSize * scale * 1.3,
                      color: labelColor,
                    },
                  ]}
                >
                  {label}
                </Animated.Text>
              </Pressable>
            );
          })}
        </View>

        <Animated.View style={{ opacity: fieldFade, transform: [{ translateY: fieldRise }] }}>
          {mode === 'email' ? (
            <View style={{ marginTop: labelTop, gap: DESIGN.labelToInput * scale }}>
            <Text
              nativeID={emailLabelId}
              maxFontSizeMultiplier={1.3}
              style={fieldLabelStyle}
            >
              Email address
            </Text>
            <View style={inputShell(DESIGN.inputTallHeight, focused === 'email')}>
              <TextInput
                accessibilityLabel="Email address"
                accessibilityLabelledBy={emailLabelId}
                autoCapitalize="none"
                autoComplete="email"
                autoCorrect={false}
                inputMode="email"
                keyboardType="email-address"
                maxFontSizeMultiplier={1.3}
                onChangeText={setEmail}
                placeholder="mail@example.com"
                placeholderTextColor={colors.placeholder}
                style={inputTextStyle}
                textContentType="emailAddress"
                value={email}
                {...focusProps('email')}
              />
            </View>
          </View>
        ) : (
          <View style={{ marginTop: labelTop, flexDirection: 'row', gap: DESIGN.countryGap * scale }}>
            <View
              accessible
              accessibilityRole="text"
              accessibilityLabel="Country, Sri Lanka, +94"
              style={{ width: DESIGN.countryWidth * scale, gap: DESIGN.labelToInput * scale }}
            >
              <Text
                nativeID={countryLabelId}
                maxFontSizeMultiplier={1.3}
                style={fieldLabelStyle}
              >
                Country
              </Text>
              <View
                style={[
                  styles.inputShell,
                  styles.country,
                  {
                    height: DESIGN.inputTallHeight * scale,
                    borderRadius: DESIGN.inputRadius * scale,
                    borderColor: colors.inputBorder,
                    paddingHorizontal: 12 * scale,
                    gap: 5 * scale,
                  },
                ]}
              >
                <Image
                  accessible={false}
                  source={require('./assets/flag-lk.png')}
                  style={{ width: 15 * scale, height: 11 * scale }}
                />
                <Text
                  maxFontSizeMultiplier={1.3}
                  numberOfLines={1}
                  style={[
                    styles.countryCode,
                    { fontSize: DESIGN.labelSize * scale, lineHeight: DESIGN.labelSize * scale * 1.3 },
                  ]}
                >
                  +94
                </Text>
                <Image
                  accessible={false}
                  source={require('./assets/chevron-down.png')}
                  style={{ width: 10 * scale, height: 11 * scale, marginLeft: 'auto' }}
                />
              </View>
            </View>

            <View style={{ flex: 1, gap: DESIGN.labelToInput * scale }}>
              <Text
                nativeID={phoneLabelId}
                maxFontSizeMultiplier={1.3}
                style={fieldLabelStyle}
              >
                Phone number
              </Text>
              <View style={inputShell(DESIGN.inputTallHeight, focused === 'phone')}>
                <TextInput
                  accessibilityLabel="Phone number"
                  accessibilityLabelledBy={phoneLabelId}
                  autoComplete="tel"
                  inputMode="tel"
                  keyboardType="phone-pad"
                  maxFontSizeMultiplier={1.3}
                  onChangeText={setPhone}
                  placeholder="77 123 4567"
                  placeholderTextColor={colors.placeholder}
                  style={inputTextStyle}
                  textContentType="telephoneNumber"
                  value={phone}
                  {...focusProps('phone')}
                />
              </View>
            </View>
          </View>
          )}
        </Animated.View>

        <View style={{ marginTop: passwordTop, gap: DESIGN.labelToInput * scale }}>
          <Text
            nativeID={passwordLabelId}
            maxFontSizeMultiplier={1.3}
            style={fieldLabelStyle}
          >
            Password
          </Text>
          <View style={inputShell(DESIGN.inputHeight, focused === 'password')}>
            <TextInput
              accessibilityLabel="Password"
              accessibilityLabelledBy={passwordLabelId}
              autoCapitalize="none"
              autoComplete="current-password"
              autoCorrect={false}
              maxFontSizeMultiplier={1.3}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              style={[inputTextStyle, { paddingRight: (DESIGN.showTargetWidth + 6) * scale }]}
              textContentType="password"
              value={password}
              {...focusProps('password')}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
              accessibilityState={{ expanded: showPassword }}
              onPress={() => setShowPassword(current => !current)}
              style={({ pressed }) => [
                styles.show,
                {
                  width: DESIGN.showTargetWidth * scale,
                  height: Math.max(DESIGN.inputHeight * scale, 44),
                  right: 6 * scale,
                },
                Platform.OS === 'web' && styles.webTarget,
                pressed && styles.pressed,
              ]}
            >
              <Text
                maxFontSizeMultiplier={1.3}
                style={[
                  styles.showLabel,
                  { fontSize: DESIGN.showSize * scale, lineHeight: DESIGN.showSize * scale * 1.4 },
                ]}
              >
                {showPassword ? 'Hide' : 'Show'}
              </Text>
            </Pressable>
          </View>
        </View>

        <View style={[styles.forgotRow, { marginTop: DESIGN.forgotTop * scale }]}>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel="Forgot password"
            hitSlop={{ top: 13, bottom: 13, left: 8, right: 8 }}
            onPress={() => router.push({
              pathname: '/forgot-password',
              params: { identifier: (mode === 'email' ? email : phone).trim() },
            })}
            style={({ pressed }) => [
              Platform.OS === 'web' && styles.webTarget,
              pressed && styles.pressed,
            ]}
          >
            <Text
              maxFontSizeMultiplier={1.3}
              style={[
                styles.forgot,
                { fontSize: DESIGN.forgotSize * scale, lineHeight: DESIGN.forgotLineHeight * scale },
              ]}
            >
              Forgot Password?
            </Text>
          </Pressable>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Log in"
          onPress={logIn}
          style={({ pressed }) => [
            styles.button,
            {
              marginTop: DESIGN.buttonTop * scale,
              height: DESIGN.buttonHeight * scale,
              borderRadius: DESIGN.buttonRadius * scale,
            },
            Platform.OS === 'web' && styles.webTarget,
            pressed && styles.pressed,
          ]}
        >
          <Text
            maxFontSizeMultiplier={1.3}
            style={[
              styles.buttonLabel,
              { fontSize: DESIGN.buttonLabelSize * scale, lineHeight: DESIGN.buttonLabelSize * scale * 1.4 },
            ]}
          >
            Log In
          </Text>
        </Pressable>

        <View
          style={[
            styles.dividerRow,
            { marginTop: DESIGN.dividerTop * scale, height: DESIGN.dividerHeight * scale },
          ]}
        >
          <View style={styles.dividerLine} />
          <Text
            maxFontSizeMultiplier={1.3}
            style={[
              styles.dividerLabel,
              { fontSize: DESIGN.dividerSize * scale, lineHeight: DESIGN.dividerLineHeight * scale },
            ]}
          >
            Or continue with
          </Text>
          <View style={styles.dividerLine} />
        </View>

        <View style={{ marginTop: DESIGN.socialTop * scale, flexDirection: 'row', gap: DESIGN.socialGap * scale }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Continue with Google"
            onPress={() => openProvider('google')}
            {...focusProps('google')}
            style={({ pressed }) => [
              styles.socialButton,
              {
                height: DESIGN.socialHeight * scale,
                borderRadius: DESIGN.socialRadius * scale,
                gap: DESIGN.socialIconGap * scale,
                borderColor: focused === 'google' ? colors.focused : colors.inputBorder,
              },
              Platform.OS === 'web' && styles.webTarget,
              pressed && styles.pressed,
            ]}
          >
            <Image
              accessible={false}
              source={require('./assets/google-social.png')}
              style={{ width: 19 * scale, height: 19 * scale }}
            />
            <Text
              maxFontSizeMultiplier={1.3}
              style={[
                styles.socialLabel,
                { fontSize: DESIGN.socialLabelSize * scale, lineHeight: DESIGN.socialLabelSize * scale * 1.35 },
              ]}
            >
              Google
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Continue with Apple"
            onPress={() => openProvider('apple')}
            {...focusProps('apple')}
            style={({ pressed }) => [
              styles.socialButton,
              {
                height: DESIGN.socialHeight * scale,
                borderRadius: DESIGN.socialRadius * scale,
                gap: DESIGN.socialIconGap * scale,
                borderColor: focused === 'apple' ? colors.focused : colors.inputBorder,
              },
              Platform.OS === 'web' && styles.webTarget,
              pressed && styles.pressed,
            ]}
          >
            <Image
              accessible={false}
              source={require('./assets/apple-social.png')}
              style={{ width: 20 * scale, height: 22 * scale }}
            />
            <Text
              maxFontSizeMultiplier={1.3}
              style={[
                styles.socialLabel,
                { fontSize: DESIGN.socialLabelSize * scale, lineHeight: DESIGN.socialLabelSize * scale * 1.35 },
              ]}
            >
              Apple
            </Text>
          </Pressable>
        </View>

        <View
          style={[
            styles.footer,
            {
              marginTop: DESIGN.footerTop * scale,
              gap: 4 * scale,
            },
          ]}
        >
          <Text
            maxFontSizeMultiplier={1.3}
            style={[
              styles.footerText,
              { fontSize: DESIGN.footerSize * scale, lineHeight: DESIGN.footerLineHeight * scale },
            ]}
          >
            Don&apos;t have an account?
          </Text>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel="Create account"
            hitSlop={{ top: 13, bottom: 13, left: 4, right: 4 }}
            onPress={() => router.push('/account')}
            style={({ pressed }) => [
              Platform.OS === 'web' && styles.webTarget,
              pressed && styles.pressed,
            ]}
          >
            <Text
              maxFontSizeMultiplier={1.3}
              style={[
                styles.footerLink,
                { fontSize: DESIGN.footerSize * scale, lineHeight: DESIGN.footerLineHeight * scale },
              ]}
            >
              Create Account
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scroll: { flex: 1 },
  heading: {
    fontFamily: fontKey('Playpen Sans', 700),
    color: colors.heading,
    includeFontPadding: false,
  },
  subtitle: {
    fontFamily: fontKey('Playpen Sans', 400),
    color: colors.subtitle,
    includeFontPadding: false,
  },
  segment: {
    flexDirection: 'row',
    position: 'relative',
    backgroundColor: colors.segmentTrack,
  },
  segmentThumb: {
    position: 'absolute',
    backgroundColor: colors.segmentActive,
  },
  segmentButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  segmentLabel: {
    fontFamily: fontKey('Playpen Sans', 600),
    includeFontPadding: false,
  },
  label: {
    fontFamily: fontKey('Playpen Sans', 400),
    color: colors.label,
    includeFontPadding: false,
  },
  inputShell: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderWidth: 1,
  },
  inputText: {
    flex: 1,
    fontFamily: fontKey('Playpen Sans', 400),
    color: colors.inputText,
    includeFontPadding: false,
    padding: 0,
    ...(Platform.OS === 'android' ? { textAlignVertical: 'center' as const } : null),
    ...(Platform.OS === 'web' ? { outlineWidth: 0 } : null),
  },
  webInputNoRing: {
    outlineStyle: 'solid',
    outlineWidth: 0,
  },
  country: {
    justifyContent: 'space-between',
  },
  countryCode: {
    fontFamily: fontKey('Playpen Sans', 500),
    color: colors.inputText,
    includeFontPadding: false,
  },
  show: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  showLabel: {
    fontFamily: fontKey('Playpen Sans', 600),
    color: colors.link,
    includeFontPadding: false,
  },
  forgotRow: {
    alignItems: 'flex-end',
  },
  forgot: {
    fontFamily: fontKey('Playpen Sans', 500),
    color: colors.link,
    includeFontPadding: false,
  },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.button,
    shadowColor: colors.button,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 4,
  },
  buttonLabel: {
    fontFamily: fontKey('Playpen Sans', 600),
    color: colors.buttonLabel,
    includeFontPadding: false,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  dividerLine: {
    flex: 1,
    height: 2,
    backgroundColor: colors.divider,
  },
  dividerLabel: {
    fontFamily: fontKey('Playpen Sans', 400),
    color: colors.dividerLabel,
    includeFontPadding: false,
  },
  socialButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.inputBorder,
  },
  socialLabel: {
    fontFamily: fontKey('Playpen Sans', 600),
    color: colors.socialLabel,
    includeFontPadding: false,
  },
  footer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerText: {
    fontFamily: fontKey('Playpen Sans', 400),
    color: colors.footer,
    includeFontPadding: false,
  },
  footerLink: {
    fontFamily: fontKey('Playpen Sans', 600),
    color: colors.link,
    includeFontPadding: false,
  },
  webTarget: { cursor: 'pointer' },
  pressed: { opacity: 0.65 },
});
