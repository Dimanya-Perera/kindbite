import { ScreenBackdrop } from '@/ui/ScreenBackdrop';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useId, useRef, useState } from 'react';
import {
  Image,
  Keyboard,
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
import { AuthBackButton, authColors, authWeb, useAuthScale } from './AuthFlow';
import {
  clearRegistrationDraft,
  getRegistrationDraft,
  saveRegistrationDraft,
  type RegistrationRole,
} from './registrationDraft';

const DESIGN = {
  sideMargin: 16,
  topInset: 58,
  topBarHeight: 44,
  progressTop: 14,
  progressHeight: 6,
  progressGap: 6,
  headingTop: 22,
  headingSize: 35,
  headingLineHeight: 44,
  subtitleTop: 2,
  subtitleSize: 14,
  subtitleLineHeight: 20,
  labelSize: 14,
  labelLineHeight: 18,
  labelToInput: 7,
  fieldGap: 12,
  phoneGap: 10,
  countryWidth: 91,
  inputHeight: 48,
  inputRadius: 12,
  inputPadding: 14,
  showWidth: 50,
  showHeight: 44,
  showSize: 13,
  buttonTop: 45,
  buttonHeight: 52,
  buttonRadius: 12,
  buttonLabelSize: 16,
  dividerTop: 14,
  dividerHeight: 16,
  dividerGap: 12,
  dividerSize: 12,
  socialTop: 10,
  socialHeight: 48,
  socialGap: 10,
  socialRadius: 24,
  socialSize: 14,
  footerTop: 21,
  footerSize: 14,
  footerLineHeight: 20,
  bottomInset: 24,
} as const;

const colors = {
  background: '#FBF9F6',
  heading: '#111827',
  body: '#374151',
  muted: '#667085',
  label: '#111827',
  border: '#D1D5DB',
  field: '#FFFFFF',
  brand: '#1B5E3A',
  progressInactive: '#DCE3DB',
  badge: '#E8F1EC',
  badgeLabel: '#1B5E3A',
  button: '#1B5E3A',
  buttonDisabled: authColors.mutedAction,
  buttonDisabledLabel: '#173D30',
  buttonLabel: '#FFFFFF',
  googleButton: '#FFFFFF',
  appleButton: '#000000',
  appleLabel: '#FFFFFF',
  divider: '#E0E2E0',
  saved: '#1B5E3A',
} as const;

const COUNTRY_CODE = '+94' as const;

function isRegistrationRole(value: string | undefined): value is RegistrationRole {
  return value === 'donor' || value === 'volunteer' || value === 'recipient';
}

function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

function isValidSriLankanMobile(value: string) {
  const normalized = value.replace(/[^\d+]/g, '');
  return /^(?:0?7\d{8}|\+947\d{8})$/.test(normalized);
}

function isValidPassword(value: string) {
  return (
    value.length >= 8 &&
    /[A-Z]/.test(value) &&
    /[a-z]/.test(value) &&
    /\d/.test(value) &&
    /[^A-Za-z0-9]/.test(value)
  );
}

export function CreateAccountDetailsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ role?: string }>();
  const insets = useSafeAreaInsets();
  const scale = useAuthScale();
  const nameLabelId = useId();
  const emailLabelId = useId();
  const countryLabelId = useId();
  const mobileLabelId = useId();
  const passwordLabelId = useId();
  const confirmLabelId = useId();
  const emailInput = useRef<TextInputInstance | null>(null);
  const mobileInput = useRef<TextInputInstance | null>(null);
  const passwordInput = useRef<TextInputInstance | null>(null);
  const confirmInput = useRef<TextInputInstance | null>(null);

  const routeRole = typeof params.role === 'string' ? params.role : undefined;
  const role = isRegistrationRole(routeRole) ? routeRole : null;
  const draft = getRegistrationDraft();

  const [fullName, setFullName] = useState(draft?.role === role ? draft.fullName : '');
  const [email, setEmail] = useState(draft?.role === role ? draft.email : '');
  const [mobileNumber, setMobileNumber] = useState(draft?.role === role ? draft.mobileNumber : '');
  const [password, setPassword] = useState(draft?.role === role ? draft.password : '');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [focused, setFocused] = useState<string | null>(null);
  const [draftSaved, setDraftSaved] = useState(false);

  const topInset = Math.max(insets.top, DESIGN.topInset * scale);
  const bottomInset = Math.max(
    DESIGN.bottomInset * scale,
    insets.bottom + 10 * scale,
  );

  useEffect(() => {
    if (!role) router.replace('/account');
  }, [role, router]);

  const canContinue =
    role !== null &&
    fullName.trim().length > 0 &&
    isValidEmail(email) &&
    isValidSriLankanMobile(mobileNumber) &&
    isValidPassword(password) &&
    password === confirmPassword;

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else if (role) router.replace({ pathname: '/account', params: { role } });
    else router.replace('/account');
  };

  const continueRegistration = () => {
    if (!canContinue || !role) return;
    const currentDraft = getRegistrationDraft();
    saveRegistrationDraft({
      role,
      fullName: fullName.trim(),
      email: email.trim(),
      countryCode: COUNTRY_CODE,
      mobileNumber: mobileNumber.trim(),
      password,
      ...(currentDraft?.role === role
        ? {
            donorProfile: currentDraft.donorProfile,
            donorFoodSafety: currentDraft.donorFoodSafety,
          }
        : {}),
    });
    setDraftSaved(true);
    router.push('/email-auth');
  };

  const openProvider = (provider: 'google' | 'apple') => {
    router.push({ pathname: '/sign-in', params: { provider, intent: 'registration' } });
  };

  const openLogin = () => {
    clearRegistrationDraft();
    router.replace('/login');
  };

  const focusProps = (key: string) => ({
    onFocus: () => setFocused(key),
    onBlur: () => setFocused(current => (current === key ? null : current)),
  });

  const renderLabel = (label: string, id: string, marginTop = 0) => (
    <Text
      nativeID={id}
      maxFontSizeMultiplier={1.3}
      style={[
        styles.label,
        {
          marginTop: marginTop * scale,
          fontSize: DESIGN.labelSize * scale,
          lineHeight: DESIGN.labelLineHeight * scale,
        },
      ]}
    >
      {label}
    </Text>
  );

  const fieldStyle = (key: string, active = focused === key) => [
    styles.field,
    {
      marginTop: DESIGN.labelToInput * scale,
      height: DESIGN.inputHeight * scale,
      borderRadius: DESIGN.inputRadius * scale,
      paddingHorizontal: DESIGN.inputPadding * scale,
      borderColor: active ? colors.brand : colors.border,
    },
  ];

  const inputStyle = [
    styles.input,
    { fontSize: 14 * scale },
    Platform.OS === 'web' && authWeb.inputNoRing,
  ];

  if (!role) return null;

  return (
    <View style={styles.screen}>
      <ScreenBackdrop lightSurface />
      <StatusBar style="dark" />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: DESIGN.sideMargin * scale,
          paddingTop: topInset,
          paddingBottom: bottomInset,
        }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      >
        <View
          style={{
            height: DESIGN.topBarHeight * scale,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <AuthBackButton onPress={goBack} scale={scale} style={{ marginLeft: 0 }} />
          <View
            style={[
              styles.stepBadge,
              {
                minHeight: 32 * scale,
                paddingHorizontal: 14 * scale,
                borderRadius: 18 * scale,
              },
            ]}
          >
            <Text
              maxFontSizeMultiplier={1.3}
              style={[styles.stepLabel, { fontSize: 12 * scale, lineHeight: 16 * scale }]}
            >
              Step 2 of 4
            </Text>
          </View>
        </View>

        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel="Registration progress"
          accessibilityValue={{ min: 1, max: 4, now: 2, text: 'Step 2 of 4' }}
          aria-valuemin={1}
          aria-valuemax={4}
          aria-valuenow={2}
          aria-valuetext="Step 2 of 4"
          style={[
            styles.progressRow,
            {
              marginTop: DESIGN.progressTop * scale,
              gap: DESIGN.progressGap * scale,
            },
          ]}
        >
          {[0, 1, 2, 3].map(step => (
            <View
              key={step}
              style={[
                styles.progressSegment,
                {
                  height: DESIGN.progressHeight * scale,
                  borderRadius: (DESIGN.progressHeight / 2) * scale,
                  backgroundColor: step < 2 ? colors.brand : colors.progressInactive,
                },
              ]}
            />
          ))}
        </View>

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
          Create Account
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
          Enter your details to register your account.
        </Text>

        {renderLabel('Full Name / Organization', nameLabelId, 12)}
        <View style={fieldStyle('fullName')}>
          <TextInput
            accessibilityLabel="Full Name or Organization"
            accessibilityLabelledBy={nameLabelId}
            autoCapitalize="words"
            autoComplete="name"
            autoCorrect={false}
            maxFontSizeMultiplier={1.3}
            onSubmitEditing={() => emailInput.current?.focus()}
            onChangeText={value => {
              setFullName(value);
              setDraftSaved(false);
            }}
            placeholder="e.g., Selvam Rajan or Colombo 7 Café"
            placeholderTextColor={colors.muted}
            returnKeyType="next"
            underlineColorAndroid="transparent"
            style={inputStyle}
            value={fullName}
            {...focusProps('fullName')}
          />
        </View>

        {renderLabel('Email Address', emailLabelId, DESIGN.fieldGap)}
        <View style={fieldStyle('email')}>
          <TextInput
            accessibilityLabel="Email Address"
            accessibilityLabelledBy={emailLabelId}
            autoCapitalize="none"
            autoComplete="email"
            autoCorrect={false}
            inputMode="email"
            keyboardType="email-address"
            maxFontSizeMultiplier={1.3}
            onSubmitEditing={() => mobileInput.current?.focus()}
            onChangeText={value => {
              setEmail(value);
              setDraftSaved(false);
            }}
            placeholder="nimal@example.com"
            placeholderTextColor={colors.muted}
            returnKeyType="next"
            ref={emailInput}
            style={inputStyle}
            textContentType="emailAddress"
            value={email}
            {...focusProps('email')}
          />
        </View>

        <View
          style={[
            styles.phoneRow,
            { marginTop: DESIGN.fieldGap * scale, gap: DESIGN.phoneGap * scale },
          ]}
        >
          <View style={{ width: DESIGN.countryWidth * scale }}>
            {renderLabel('Country', countryLabelId)}
            <View
              accessible
              accessibilityRole="text"
              accessibilityLabel="Country, Sri Lanka, +94"
              style={[
                styles.countryField,
                {
                  marginTop: DESIGN.labelToInput * scale,
                  height: DESIGN.inputHeight * scale,
                  borderRadius: DESIGN.inputRadius * scale,
                  paddingHorizontal: 10 * scale,
                },
              ]}
            >
              <Image
                accessible={false}
                source={require('./assets/flag-lk.png')}
                style={{ width: 14 * scale, height: 10 * scale }}
              />
              <Text
                maxFontSizeMultiplier={1.3}
                style={[styles.countryCode, { fontSize: 14 * scale }]}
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
          <View style={{ flex: 1, minWidth: 0 }}>
            {renderLabel('Mobile Number', mobileLabelId)}
            <View style={fieldStyle('mobile')}>
              <TextInput
                accessibilityLabel="Mobile Number"
                accessibilityLabelledBy={mobileLabelId}
                autoComplete="tel"
                inputMode="tel"
                keyboardType="phone-pad"
                maxFontSizeMultiplier={1.3}
                onChangeText={value => {
                  setMobileNumber(value);
                  setDraftSaved(false);
                }}
                onSubmitEditing={() => passwordInput.current?.focus()}
                placeholder="77 123 4567"
                placeholderTextColor={colors.muted}
                returnKeyType="next"
                underlineColorAndroid="transparent"
                ref={mobileInput}
                style={inputStyle}
                textContentType="telephoneNumber"
                value={mobileNumber}
                {...focusProps('mobile')}
              />
            </View>
          </View>
        </View>

        {renderLabel('Create Password', passwordLabelId, DESIGN.fieldGap)}
        <View style={fieldStyle('password', focused === 'password' || focused === 'showPassword')}>
          <TextInput
            accessibilityLabel="Create Password"
            accessibilityLabelledBy={passwordLabelId}
            autoCapitalize="none"
            autoComplete="new-password"
            autoCorrect={false}
            maxFontSizeMultiplier={1.3}
            onChangeText={value => {
              setPassword(value);
              setDraftSaved(false);
            }}
            onSubmitEditing={() => confirmInput.current?.focus()}
            placeholder="••••••••"
            placeholderTextColor={colors.muted}
            returnKeyType="next"
            underlineColorAndroid="transparent"
            ref={passwordInput}
            secureTextEntry={!showPassword}
            style={[inputStyle, { paddingRight: DESIGN.showWidth * scale }]}
            textContentType="newPassword"
            value={password}
            {...focusProps('password')}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
            accessibilityState={{ expanded: showPassword }}
            hitSlop={{ top: 4, bottom: 4 }}
            onPress={() => setShowPassword(value => !value)}
            onFocus={() => setFocused('showPassword')}
            onBlur={() => setFocused(current => current === 'showPassword' ? null : current)}
            style={({ pressed }) => [
              styles.showButton,
              {
                width: DESIGN.showWidth * scale,
                height: DESIGN.showHeight * scale,
                right: 4 * scale,
              },
              Platform.OS === 'web' && styles.webTarget,
              pressed && styles.pressed,
            ]}
          >
            <Text
              maxFontSizeMultiplier={1.3}
              style={[styles.showLabel, { fontSize: DESIGN.showSize * scale }]}
            >
              {showPassword ? 'Hide' : 'Show'}
            </Text>
          </Pressable>
        </View>

        {renderLabel('Confirm Password', confirmLabelId, DESIGN.fieldGap)}
        <View
          style={fieldStyle(
            'confirmPassword',
            focused === 'confirmPassword' || focused === 'showConfirmPassword',
          )}
        >
          <TextInput
            accessibilityLabel="Confirm Password"
            accessibilityLabelledBy={confirmLabelId}
            autoCapitalize="none"
            autoComplete="new-password"
            autoCorrect={false}
            maxFontSizeMultiplier={1.3}
            onChangeText={value => {
              setConfirmPassword(value);
              setDraftSaved(false);
            }}
            placeholder="••••••••"
            placeholderTextColor={colors.muted}
            returnKeyType="done"
            onSubmitEditing={() => Keyboard.dismiss()}
            underlineColorAndroid="transparent"
            ref={confirmInput}
            secureTextEntry={!showConfirmPassword}
            style={[inputStyle, { paddingRight: DESIGN.showWidth * scale }]}
            textContentType="newPassword"
            value={confirmPassword}
            {...focusProps('confirmPassword')}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
            accessibilityState={{ expanded: showConfirmPassword }}
            hitSlop={{ top: 4, bottom: 4 }}
            onPress={() => setShowConfirmPassword(value => !value)}
            onFocus={() => setFocused('showConfirmPassword')}
            onBlur={() => setFocused(current => current === 'showConfirmPassword' ? null : current)}
            style={({ pressed }) => [
              styles.showButton,
              {
                width: DESIGN.showWidth * scale,
                height: DESIGN.showHeight * scale,
                right: 4 * scale,
              },
              Platform.OS === 'web' && styles.webTarget,
              pressed && styles.pressed,
            ]}
          >
            <Text
              maxFontSizeMultiplier={1.3}
              style={[styles.showLabel, { fontSize: DESIGN.showSize * scale }]}
            >
              {showConfirmPassword ? 'Hide' : 'Show'}
            </Text>
          </Pressable>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Continue"
          accessibilityState={{ disabled: !canContinue }}
          disabled={!canContinue}
          onPress={continueRegistration}
          style={({ pressed }) => [
            styles.continueButton,
            {
              marginTop: DESIGN.buttonTop * scale,
              height: DESIGN.buttonHeight * scale,
              borderRadius: DESIGN.buttonRadius * scale,
              backgroundColor: canContinue ? colors.button : colors.buttonDisabled,
            },
            Platform.OS === 'web' && styles.webTarget,
            pressed && canContinue && styles.pressed,
          ]}
        >
          <Text
            maxFontSizeMultiplier={1.3}
            style={[
              styles.continueLabel,
              {
                color: canContinue ? colors.buttonLabel : colors.buttonDisabledLabel,
                fontSize: DESIGN.buttonLabelSize * scale,
              },
            ]}
          >
            Continue
          </Text>
        </Pressable>

        {draftSaved ? (
          <Text
            accessibilityLiveRegion="polite"
            maxFontSizeMultiplier={1.3}
            style={[styles.savedMessage, { fontSize: 12 * scale, marginTop: 6 * scale }]}
          >
            Details saved for the next step.
          </Text>
        ) : null}

        <View
          style={[
            styles.dividerRow,
            {
              marginTop: DESIGN.dividerTop * scale,
              height: DESIGN.dividerHeight * scale,
              gap: DESIGN.dividerGap * scale,
            },
          ]}
        >
          <View style={styles.dividerLine} />
          <Text
            maxFontSizeMultiplier={1.3}
            style={[
              styles.dividerLabel,
              { fontSize: DESIGN.dividerSize * scale, lineHeight: DESIGN.dividerHeight * scale },
            ]}
          >
            Or continue with
          </Text>
          <View style={styles.dividerLine} />
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Continue with Google"
          onPress={() => openProvider('google')}
          onFocus={() => setFocused('google')}
          onBlur={() => setFocused(current => (current === 'google' ? null : current))}
          style={({ pressed }) => [
            styles.googleButton,
            {
              marginTop: DESIGN.socialTop * scale,
              height: DESIGN.socialHeight * scale,
              borderRadius: DESIGN.socialRadius * scale,
              borderColor: focused === 'google' ? colors.brand : colors.border,
            },
            Platform.OS === 'web' && styles.webTarget,
            pressed && styles.pressed,
          ]}
        >
          <Image
            accessible={false}
            source={require('./assets/google-social.png')}
            style={{ width: 17 * scale, height: 17 * scale }}
          />
          <Text
            maxFontSizeMultiplier={1.3}
            style={[styles.googleLabel, { fontSize: DESIGN.socialSize * scale }]}
          >
            Continue with Google
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Continue with Apple"
          onPress={() => openProvider('apple')}
          style={({ pressed }) => [
            styles.appleButton,
            {
              marginTop: DESIGN.socialGap * scale,
              height: DESIGN.socialHeight * scale,
              borderRadius: DESIGN.socialRadius * scale,
            },
            Platform.OS === 'web' && styles.webTarget,
            pressed && styles.pressed,
          ]}
        >
          <Text
            maxFontSizeMultiplier={1.3}
            style={[styles.appleLabel, { fontSize: DESIGN.socialSize * scale }]}
          >
            Continue with Apple
          </Text>
        </Pressable>

        <View
          style={[
            styles.footer,
            { marginTop: DESIGN.footerTop * scale, gap: 4 * scale },
          ]}
        >
          <Text
            maxFontSizeMultiplier={1.3}
            style={[
              styles.footerText,
              {
                fontSize: DESIGN.footerSize * scale,
                lineHeight: DESIGN.footerLineHeight * scale,
              },
            ]}
          >
            Already have an account?
          </Text>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel="Log in"
            onPress={openLogin}
            style={({ pressed }) => [
              Platform.OS === 'web' && styles.webTarget,
              pressed && styles.pressed,
            ]}
          >
            <Text
              maxFontSizeMultiplier={1.3}
              style={[
                styles.footerLink,
                {
                  fontSize: DESIGN.footerSize * scale,
                  lineHeight: DESIGN.footerLineHeight * scale,
                },
              ]}
            >
              Log In
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  scroll: { flex: 1 },
  stepBadge: {
    justifyContent: 'center',
    backgroundColor: colors.badge,
  },
  stepLabel: {
    fontFamily: fontKey('Playpen Sans', 600),
    color: colors.badgeLabel,
    includeFontPadding: false,
  },
  progressRow: { flexDirection: 'row' },
  progressSegment: { flex: 1 },
  heading: {
    fontFamily: fontKey('Playpen Sans', 700),
    color: colors.heading,
    includeFontPadding: false,
  },
  subtitle: {
    fontFamily: fontKey('Playpen Sans', 400),
    color: colors.body,
    includeFontPadding: false,
  },
  label: {
    fontFamily: fontKey('Playpen Sans', 500),
    color: colors.label,
    includeFontPadding: false,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
    backgroundColor: colors.field,
    borderWidth: 1,
  },
  input: {
    flex: 1,
    height: '100%',
    padding: 0,
    fontFamily: fontKey('Playpen Sans', 400),
    color: colors.body,
    includeFontPadding: false,
  },
  phoneRow: { flexDirection: 'row', alignItems: 'flex-start' },
  countryField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.field,
  },
  countryCode: {
    fontFamily: fontKey('Playpen Sans', 500),
    color: colors.body,
    includeFontPadding: false,
  },
  showButton: {
    position: 'absolute',
    top: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  showLabel: {
    fontFamily: fontKey('Playpen Sans', 600),
    color: colors.brand,
    includeFontPadding: false,
  },
  continueButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  continueLabel: {
    fontFamily: fontKey('Playpen Sans', 600),
    includeFontPadding: false,
  },
  savedMessage: {
    fontFamily: fontKey('Playpen Sans', 500),
    color: colors.saved,
    textAlign: 'center',
    includeFontPadding: false,
  },
  dividerRow: { flexDirection: 'row', alignItems: 'center' },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.divider },
  dividerLabel: {
    fontFamily: fontKey('Playpen Sans', 400),
    color: colors.muted,
    includeFontPadding: false,
  },
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.googleButton,
  },
  googleLabel: {
    fontFamily: fontKey('Playpen Sans', 500),
    color: colors.heading,
    includeFontPadding: false,
  },
  appleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: colors.appleButton,
  },
  appleLabel: {
    fontFamily: fontKey('Playpen Sans', 400),
    color: colors.appleLabel,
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
    color: colors.body,
    includeFontPadding: false,
  },
  footerLink: {
    fontFamily: fontKey('Playpen Sans', 700),
    color: colors.brand,
    includeFontPadding: false,
  },
  webTarget: { cursor: 'pointer' },
  pressed: { opacity: 0.7 },
});
