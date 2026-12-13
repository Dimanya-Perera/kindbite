import { ScreenBackdrop } from '@/ui/ScreenBackdrop';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useId, useState } from 'react';
import {
  Image,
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

// Design units from 06 - Forgot Password (440 x 956).
const DESIGN = {
  tileTop: 52,
  tileSize: 88,
  tileRadius: 28,
  iconWidth: 32,
  iconHeight: 40,
  headingTop: 20,
  subtitleTop: 22,
  subtitleMaxWidth: 380,
  labelTop: 34,
  labelToInput: 9,
  inputHeight: 62,
  inputRadius: 20,
  inputPadding: 15,
  iconGap: 11,
  buttonTop: 92,
  footerGap: 6,
  footerSize: 13,
  footerLineHeight: 18,
  footerBottom: 32,
  footerSafeInset: 8,
} as const;

function isValidResetIdentifier(value: string) {
  const identifier = value.trim();
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier);
  const phone = identifier.replace(/[\s()-]/g, '');
  const isSriLankanMobile = /^(?:0?7\d{8}|\+947\d{8})$/.test(phone);

  return isEmail || isSriLankanMobile;
}

export function ForgotPasswordScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const scale = useAuthScale();
  const labelId = useId();
  const params = useLocalSearchParams<{ identifier?: string }>();

  const [identifier, setIdentifier] = useState(
    typeof params.identifier === 'string' ? params.identifier : '',
  );
  const [focused, setFocused] = useState<string | null>(null);

  const topInset = insets.top > 0 ? insets.top : AUTH.statusBarHeight * scale;
  const bottomInset = Math.max(
    DESIGN.footerBottom * scale,
    insets.bottom + DESIGN.footerSafeInset * scale,
  );
  const canSend = isValidResetIdentifier(identifier);

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/login');
  };

  const goLogin = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/login');
  };

  const sendResetCode = () => {
    if (!canSend) return;
    router.push({
      pathname: '/reset-code',
      params: { identifier: identifier.trim() },
    });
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
          source={require('./assets/lock-reset.png')}
          iconWidth={DESIGN.iconWidth}
          iconHeight={DESIGN.iconHeight}
          size={DESIGN.tileSize}
          radius={DESIGN.tileRadius}
          scale={scale}
          style={{ marginTop: DESIGN.tileTop * scale }}
        />

        <AuthHeading scale={scale} style={{ marginTop: DESIGN.headingTop * scale }}>
          Reset Password
        </AuthHeading>

        <AuthSubtitle
          scale={scale}
          maxWidth={DESIGN.subtitleMaxWidth}
          style={{ marginTop: DESIGN.subtitleTop * scale }}
        >
          Enter your registered email address or mobile number. We will send you a 6-digit
          verification code to reset your password.
        </AuthSubtitle>

        <Text
          nativeID={labelId}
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
          Email or Mobile Number
        </Text>

        <View
          style={[
            styles.field,
            {
              marginTop: DESIGN.labelToInput * scale,
              height: DESIGN.inputHeight * scale,
              borderRadius: DESIGN.inputRadius * scale,
              paddingHorizontal: DESIGN.inputPadding * scale,
              borderColor: focused === 'identifier' ? authColors.brand : authColors.fieldBorder,
            },
          ]}
        >
          <Image
            accessible={false}
            source={require('./assets/envelope.png')}
            style={{ width: 21 * scale, height: 16 * scale }}
          />
          <TextInput
            accessibilityLabelledBy={labelId}
            maxFontSizeMultiplier={1.3}
            value={identifier}
            onChangeText={setIdentifier}
            placeholder="nimal@example.com or 077 123 4567"
            placeholderTextColor={authColors.fieldPlaceholder}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="username"
            textContentType="username"
            returnKeyType="send"
            onSubmitEditing={sendResetCode}
            underlineColorAndroid="transparent"
            {...focusProps('identifier')}
            style={[
              styles.input,
              {
                marginLeft: DESIGN.iconGap * scale,
                fontSize: 14 * scale,
              },
              Platform.OS === 'web' && authWeb.inputNoRing,
            ]}
          />
        </View>

        <AuthActionButton
          label="Send Reset Code"
          onPress={sendResetCode}
          disabled={!canSend}
          scale={scale}
          style={{ marginTop: DESIGN.buttonTop * scale }}
        />

        <View style={styles.spacer} />

        <View style={[styles.footer, { gap: DESIGN.footerGap * scale }]}>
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
            Remembered your password?
          </Text>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel="Back to log in"
            hitSlop={{ top: 13, bottom: 13, left: 6, right: 6 }}
            onPress={goLogin}
            style={({ pressed }) => [
              Platform.OS === 'web' && authWeb.target,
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
              Back to Log In
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: authColors.background },
  scroll: { flex: 1 },
  label: {
    fontFamily: fontKey('Playpen Sans', 500),
    color: authColors.label,
    includeFontPadding: false,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: authColors.surface,
    borderWidth: 1,
    borderColor: authColors.fieldBorder,
  },
  input: {
    flex: 1,
    height: '100%',
    padding: 0,
    fontFamily: fontKey('Playpen Sans', 400),
    color: authColors.heading,
  },
  spacer: { flexGrow: 1, minHeight: 24 },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
  },
  footerText: {
    fontFamily: fontKey('Playpen Sans', 400),
    color: authColors.body,
    includeFontPadding: false,
  },
  footerLink: {
    fontFamily: fontKey('Playpen Sans', 600),
    color: authColors.brand,
    includeFontPadding: false,
  },
  pressed: { opacity: 0.7 },
});
