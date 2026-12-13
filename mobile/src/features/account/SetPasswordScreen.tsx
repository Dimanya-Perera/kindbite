import { ScreenBackdrop } from '@/ui/ScreenBackdrop';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useId, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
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

// Design units from 08 - Set New Password (440 x 956).
const DESIGN = {
  tileTop: 44,
  tileSize: 80,
  tileRadius: 24,
  iconWidth: 22,
  iconHeight: 26,
  headingTop: 20,
  headingSize: 29,
  subtitleTop: 10,
  subtitleLineHeight: 24,
  subtitleMaxWidth: 384,
  labelTop: 32,
  labelToInput: 11,
  inputHeight: 58,
  inputRadius: 12,
  inputPadding: 18,
  actionRightPadding: 6,
  actionPadding: 12,
  fieldGap: 11,
  meterTop: 12,
  meterHeight: 6,
  meterRadius: 3,
  meterGap: 6,
  meterLabelTop: 9,
  helperTop: 11,
  secondLabelTop: 70,
  buttonTop: 74,
  buttonRadius: 16,
  footerSafeInset: 8,
  bottomPadding: 120,
} as const;

const REQUIREMENTS = [
  { key: 'length', label: '8+ characters', test: (value: string) => value.length >= 8 },
  { key: 'upper', label: 'uppercase', test: (value: string) => /[A-Z]/.test(value) },
  { key: 'lower', label: 'lowercase', test: (value: string) => /[a-z]/.test(value) },
  { key: 'number', label: 'a number', test: (value: string) => /[0-9]/.test(value) },
  { key: 'symbol', label: 'a symbol', test: (value: string) => /[^A-Za-z0-9]/.test(value) },
] as const;

const colors = {
  fieldBorder: '#DCE4DB',
  placeholder: '#192E24',
  label: '#192E24',
  meterTrack: '#DDE3DC',
  meterFill: authColors.brand,
  meterWeak: '#D9584F',
  meterFair: '#E08B3D',
  meterGood: '#93A82F',
  helper: authColors.body,
  action: authColors.brand,
} as const;

export function SetPasswordScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ identifier?: string }>();
  const insets = useSafeAreaInsets();
  const scale = useAuthScale();
  const passwordLabelId = useId();
  const confirmLabelId = useId();

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [focused, setFocused] = useState<string | null>(null);

  const topInset = insets.top > 0 ? insets.top : AUTH.statusBarHeight * scale;
  const bottomInset = Math.max(
    DESIGN.bottomPadding * scale,
    insets.bottom + DESIGN.footerSafeInset * scale,
  );

  const metCount = REQUIREMENTS.filter(requirement => requirement.test(password)).length;
  const canSave = metCount === REQUIREMENTS.length && password.length > 0 && password === confirm;

  // Filled segments step through the strength scale: light red while the
  // password is weak, orange once the third requirement lands, then lime and
  // forest as it reaches strong.
  const strengthTone =
    metCount >= REQUIREMENTS.length
      ? colors.meterFill
      : metCount === 4
        ? colors.meterGood
        : metCount === 3
          ? colors.meterFair
          : metCount > 0
            ? colors.meterWeak
            : colors.meterTrack;
  const strengthLabel =
    metCount === 0
      ? 'No requirements met'
      : metCount <= 2
        ? 'Weak'
        : metCount === 3
          ? 'Fair'
          : metCount === 4
            ? 'Good'
            : 'Strong';

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/forgot-password');
  };

  const save = () => {
    if (!canSave) return;
    const identifier =
      typeof params.identifier === 'string' ? params.identifier.trim() : '';
    // Return to the existing login screen and drop the reset steps from history.
    if (identifier) {
      router.dismissTo({ pathname: '/login', params: { identifier } });
    } else {
      router.dismissTo('/login');
    }
  };

  const focusProps = (key: string) => ({
    onFocus: () => setFocused(key),
    onBlur: () => setFocused(current => (current === key ? null : current)),
  });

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
          source={require('./assets/lock-set.png')}
          iconWidth={DESIGN.iconWidth}
          iconHeight={DESIGN.iconHeight}
          size={DESIGN.tileSize}
          radius={DESIGN.tileRadius}
          scale={scale}
          style={{ marginTop: DESIGN.tileTop * scale }}
        />

        <AuthHeading
          scale={scale}
          style={{
            marginTop: DESIGN.headingTop * scale,
            fontSize: DESIGN.headingSize * scale,
            lineHeight: AUTH.headingLineHeight * scale,
          }}
        >
          Set New Password
        </AuthHeading>

        <AuthSubtitle
          scale={scale}
          maxWidth={DESIGN.subtitleMaxWidth}
          style={{
            marginTop: DESIGN.subtitleTop * scale,
            lineHeight: DESIGN.subtitleLineHeight * scale,
          }}
        >
          {'Create a strong password with at least 8 characters\nto secure your account.'}
        </AuthSubtitle>

        <Text
          nativeID={passwordLabelId}
          maxFontSizeMultiplier={1.3}
          style={[
            styles.label,
            {
              marginTop: DESIGN.labelTop * scale,
              fontSize: AUTH.labelSize * scale,
              lineHeight: AUTH.labelLineHeight * scale,
            },
          ]}
        >
          New Password
        </Text>

        <View
          style={[
            styles.field,
            {
              marginTop: DESIGN.labelToInput * scale,
              height: DESIGN.inputHeight * scale,
              borderRadius: DESIGN.inputRadius * scale,
              paddingLeft: DESIGN.inputPadding * scale,
              paddingRight: DESIGN.actionRightPadding * scale,
              borderColor:
                focused === 'password' || focused === 'show-password'
                  ? authColors.brand
                  : authColors.fieldBorder,
            },
          ]}
        >
          <TextInput
            accessibilityLabelledBy={passwordLabelId}
            maxFontSizeMultiplier={1.3}
            value={password}
            onChangeText={setPassword}
            placeholder="Enter new password"
            placeholderTextColor={colors.placeholder}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="next"
            underlineColorAndroid="transparent"
            {...focusProps('password')}
            style={[
              styles.input,
              { fontSize: 15 * scale },
              Platform.OS === 'web' && authWeb.inputNoRing,
            ]}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${showPassword ? 'Hide' : 'Show'} new password`}
            accessibilityState={{ expanded: showPassword }}
            hitSlop={{ top: 7, bottom: 7 }}
            onPress={() => setShowPassword(current => !current)}
            {...focusProps('show-password')}
            style={({ pressed }) => [
              styles.showTarget,
              Platform.OS === 'web' && authWeb.target,
              Platform.OS === 'web' && authWeb.inputNoRing,
              pressed && styles.pressed,
            ]}
          >
            <Text
              maxFontSizeMultiplier={1.3}
              style={[styles.showLabel, { fontSize: 14 * scale, lineHeight: 19 * scale }]}
            >
              {showPassword ? 'Hide' : 'Show'}
            </Text>
          </Pressable>
        </View>

        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel="Password strength"
          accessibilityValue={{ min: 0, max: REQUIREMENTS.length, now: metCount, text: strengthLabel }}
          aria-valuemin={0}
          aria-valuemax={REQUIREMENTS.length}
          aria-valuenow={metCount}
          aria-valuetext={`${strengthLabel}: ${metCount} of ${REQUIREMENTS.length} requirements met`}
          style={[styles.meter, { marginTop: DESIGN.meterTop * scale, gap: DESIGN.meterGap * scale }]}
        >
          {REQUIREMENTS.map((requirement, index) => (
            <View
              key={requirement.key}
              style={[
                styles.meterBar,
                {
                  height: DESIGN.meterHeight * scale,
                  borderRadius: DESIGN.meterRadius * scale,
                  backgroundColor: index < metCount ? strengthTone : colors.meterTrack,
                },
              ]}
            />
          ))}
        </View>

        <Text
          maxFontSizeMultiplier={1.3}
          style={[
            styles.meterLabel,
            { marginTop: DESIGN.meterLabelTop * scale, fontSize: 12 * scale, lineHeight: 16 * scale },
          ]}
        >
          {`${metCount} of ${REQUIREMENTS.length} requirements met`}
        </Text>

        <Text
          maxFontSizeMultiplier={1.3}
          style={[
            styles.helper,
            { marginTop: DESIGN.helperTop * scale, fontSize: 12 * scale, lineHeight: 18 * scale },
          ]}
        >
          {'Use 8+ characters, uppercase, lowercase,\na number and a symbol.'}
        </Text>

        <Text
          nativeID={confirmLabelId}
          maxFontSizeMultiplier={1.3}
          style={[
            styles.label,
            {
              marginTop: DESIGN.secondLabelTop * scale,
              fontSize: AUTH.labelSize * scale,
              lineHeight: AUTH.labelLineHeight * scale,
            },
          ]}
        >
          Confirm Password
        </Text>

        <View
          style={[
            styles.field,
            {
              marginTop: DESIGN.labelToInput * scale,
              height: DESIGN.inputHeight * scale,
              borderRadius: DESIGN.inputRadius * scale,
              paddingLeft: DESIGN.inputPadding * scale,
              paddingRight: DESIGN.actionRightPadding * scale,
              borderColor:
                focused === 'confirm' || focused === 'show-confirm'
                  ? authColors.brand
                  : authColors.fieldBorder,
            },
          ]}
        >
          <TextInput
            accessibilityLabelledBy={confirmLabelId}
            maxFontSizeMultiplier={1.3}
            value={confirm}
            onChangeText={setConfirm}
            placeholder="Re-enter new password"
            placeholderTextColor={colors.placeholder}
            secureTextEntry={!showConfirm}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="done"
            onSubmitEditing={save}
            underlineColorAndroid="transparent"
            {...focusProps('confirm')}
            style={[
              styles.input,
              { fontSize: 15 * scale },
              Platform.OS === 'web' && authWeb.inputNoRing,
            ]}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${showConfirm ? 'Hide' : 'Show'} confirm password`}
            accessibilityState={{ expanded: showConfirm }}
            hitSlop={{ top: 7, bottom: 7 }}
            onPress={() => setShowConfirm(current => !current)}
            {...focusProps('show-confirm')}
            style={({ pressed }) => [
              styles.showTarget,
              Platform.OS === 'web' && authWeb.target,
              Platform.OS === 'web' && authWeb.inputNoRing,
              pressed && styles.pressed,
            ]}
          >
            <Text
              maxFontSizeMultiplier={1.3}
              style={[styles.showLabel, { fontSize: 14 * scale, lineHeight: 19 * scale }]}
            >
              {showConfirm ? 'Hide' : 'Show'}
            </Text>
          </Pressable>
        </View>

        <AuthActionButton
          label="Save"
          onPress={save}
          disabled={!canSave}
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
  label: {
    fontFamily: fontKey('Playpen Sans', 500),
    color: colors.label,
    includeFontPadding: false,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: authColors.surface,
    borderWidth: 1,
    borderColor: colors.fieldBorder,
  },
  input: {
    flex: 1,
    height: '100%',
    padding: 0,
    fontFamily: fontKey('Playpen Sans', 400),
    color: authColors.heading,
  },
  showTarget: {
    height: 44,
    justifyContent: 'center',
    paddingHorizontal: DESIGN.actionPadding,
  },
  showLabel: {
    fontFamily: fontKey('Playpen Sans', 600),
    color: colors.action,
    includeFontPadding: false,
  },
  meter: { flexDirection: 'row', alignItems: 'center' },
  meterBar: { flex: 1 },
  meterLabel: {
    fontFamily: fontKey('Playpen Sans', 400),
    color: colors.helper,
    textAlign: 'right',
    includeFontPadding: false,
  },
  helper: {
    fontFamily: fontKey('Playpen Sans', 400),
    color: colors.helper,
    includeFontPadding: false,
  },
  pressed: { opacity: 0.7 },
});
