import { ScreenBackdrop } from '@/ui/ScreenBackdrop';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fontKey, palette } from '@/ui/theme';
import {
  clearRegistrationDraft,
  getRegistrationDraft,
  saveRegistrationDraft,
} from './registrationDraft';

// Design units from the 440 x 956 account chooser frames (05A Google, 05B Apple).
const DESIGN = {
  width: 440,
  statusBarHeight: 44,
  backTop: 8,
  backLeft: 20,
  backSize: 44,
  backRadius: 22,
  logoTop: 24,
  leafWidth: 72,
  leafHeight: 46,
  markGap: 12,
  googleWidth: 34,
  appleWidth: 39,
  markHeight: 46,
  headingTop: 22,
  headingSize: 24,
  headingLineHeight: 32,
  subtitleTop: 10,
  subtitleSize: 13,
  subtitleLineHeight: 18,
  cardTop: 18,
  cardHeight: 95,
  cardGap: 12,
  cardRadius: 16,
  cardPadding: 17,
  cardPaddingLeft: 16,
  avatarSize: 40,
  avatarGap: 12,
  nameSize: 14,
  nameLineHeight: 18,
  nameGap: 4,
  emailSize: 12,
  emailLineHeight: 15,
  initialsSize: 12,
  radioSize: 22,
  radioDot: 10,
  linkTop: 22,
  linkSize: 13,
  linkLineHeight: 18,
  buttonTop: 16,
  buttonHeight: 52,
  buttonRadius: 12,
  buttonLabelSize: 15,
  bottomMargin: 40,
  bottomSafeInset: 7,
  sideMargin: 24,
} as const;

const colors = {
  background: '#FBF9F6',
  ink: '#111827',
  body: '#374151',
  muted: '#6B7280',
  outline: '#D1D5DB',
  surface: '#FFFFFF',
  link: '#1B5E3A',
  button: palette.forest,
  buttonLabel: '#FFFFFF',
  googleDisabled: '#8BAB98',
  appleDisabled: '#86888E',
  avatarOlive: '#6B7A11',
  avatarOrange: '#EE8C4A',
  initials: '#FFFFFF',
} as const;

type Provider = 'google' | 'apple';

interface Account {
  name: string;
  initials: string;
  email: string;
  avatar: string;
}

const PROVIDERS = {
  google: {
    name: 'Google',
    subtitleAccount: 'Google Account',
    another: '+ Use another Google account',
    disabled: colors.googleDisabled,
    mark: require('./assets/google-mark.png') as number,
    markWidth: DESIGN.googleWidth,
    accounts: [
      { name: 'Supan Perera', initials: 'DJ', email: 'supan.perera@gmail.com', avatar: colors.avatarOlive },
      { name: 'Nimal Silva', initials: 'NN', email: 'nimal.silva@gmail.com', avatar: colors.avatarOrange },
    ],
  },
  apple: {
    name: 'Apple',
    subtitleAccount: 'Apple Account',
    another: '+ Add another iCloud email',
    disabled: colors.appleDisabled,
    mark: require('./assets/apple-mark.png') as number,
    markWidth: DESIGN.appleWidth,
    accounts: [
      { name: 'Supan Perera', initials: 'DJ', email: 'supan.perera@icloud.com', avatar: colors.avatarOlive },
      { name: 'Nimal Silva', initials: 'NN', email: 'nimal.silva@icloud.com', avatar: colors.avatarOrange },
    ],
  },
} as const;

export function SocialSignInScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const scale = Math.min(Math.max(width / DESIGN.width, 0.8), 1.15);

  const params = useLocalSearchParams<{ provider?: string; intent?: string }>();
  const provider: Provider = params.provider === 'apple' ? 'apple' : 'google';
  const isRegistration = params.intent === 'registration';
  const config = PROVIDERS[provider];

  const [selected, setSelected] = useState<number | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const [addingAnother, setAddingAnother] = useState(false);
  const [customEmail, setCustomEmail] = useState('');
  const customEmailIsValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customEmail.trim());
  const accounts = customEmailIsValid
    ? [
        ...config.accounts,
        {
          name: 'Other account',
          initials: '',
          email: customEmail.trim(),
          avatar: colors.avatarOlive,
        },
      ]
    : config.accounts;

  const topInset = insets.top > 0 ? insets.top : DESIGN.statusBarHeight * scale;
  const bottomInset = Math.max(
    DESIGN.bottomMargin * scale,
    insets.bottom + DESIGN.bottomSafeInset * scale,
  );

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/login');
  };

  const continueToApp = () => {
    if (selected === null) return;
    if (isRegistration) {
      const registration = getRegistrationDraft();
      if (!registration) {
        router.replace('/account');
        return;
      }
      const account = accounts[selected];
      if (!account) return;
      saveRegistrationDraft({
        ...registration,
        email: account.email,
        password: '',
      });
      router.push('/email-auth');
      return;
    }
    clearRegistrationDraft();
    router.replace('/home');
  };

  const focusProps = (key: string) => ({
    onFocus: () => setFocused(key),
    onBlur: () => setFocused(current => (current === key ? null : current)),
  });

  const ready = selected !== null && accounts[selected] !== undefined;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenBackdrop lightSurface />
      <StatusBar style="dark" />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: topInset + DESIGN.backTop * scale,
          paddingHorizontal: DESIGN.sideMargin * scale,
          paddingBottom: bottomInset,
        }}
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={goBack}
          {...focusProps('back')}
          style={({ pressed }) => [
            styles.back,
            {
              marginLeft: (DESIGN.backLeft - DESIGN.sideMargin) * scale,
              width: DESIGN.backSize * scale,
              height: DESIGN.backSize * scale,
              borderRadius: DESIGN.backRadius * scale,
              borderColor: focused === 'back' ? colors.button : colors.outline,
            },
            Platform.OS === 'web' && styles.webTarget,
            pressed && styles.pressed,
          ]}
        >
          <Image
            accessible={false}
            source={require('./assets/back-arrow.png')}
            style={{ width: 13 * scale, height: 12 * scale }}
          />
        </Pressable>

        <View
          accessible
          accessibilityRole="text"
          accessibilityLabel={`KindBite with ${config.name}`}
          style={[
            styles.logoRow,
            { marginTop: DESIGN.logoTop * scale, gap: DESIGN.markGap * scale, height: DESIGN.markHeight * scale },
          ]}
        >
          <Image
            accessible={false}
            source={require('./assets/brand-leaf.png')}
            style={{ width: DESIGN.leafWidth * scale, height: DESIGN.leafHeight * scale }}
          />
          <Image
            accessible={false}
            source={config.mark}
            style={{ width: config.markWidth * scale, height: DESIGN.markHeight * scale }}
          />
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
          Choose an account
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
          {`Do you want to Login/sign in to KindBite with your\n${config.subtitleAccount}?`}
        </Text>

        <View
          accessibilityRole="radiogroup"
          accessibilityLabel="Accounts"
          style={{ marginTop: DESIGN.cardTop * scale, gap: DESIGN.cardGap * scale }}
        >
          {accounts.map((account, index) => {
            const active = selected === index;
            return (
              <Pressable
                key={account.email}
                accessibilityRole="radio"
                accessibilityLabel={`${account.name}, ${account.email}`}
                accessibilityState={{ checked: active }}
                aria-checked={active}
                onPress={() => setSelected(index)}
                {...focusProps(`account-${index}`)}
                style={({ pressed }) => [
                  styles.card,
                  {
                    height: DESIGN.cardHeight * scale,
                    borderRadius: DESIGN.cardRadius * scale,
                    paddingLeft: DESIGN.cardPaddingLeft * scale,
                    paddingRight: DESIGN.cardPadding * scale,
                    gap: DESIGN.avatarGap * scale,
                    borderColor: focused === `account-${index}` ? colors.button : colors.outline,
                  },
                  Platform.OS === 'web' && styles.webTarget,
                  pressed && styles.cardPressed,
                ]}
              >
                {account.initials ? (
                  <View
                    aria-hidden
                    style={[
                      styles.avatar,
                      {
                        width: DESIGN.avatarSize * scale,
                        height: DESIGN.avatarSize * scale,
                        borderRadius: (DESIGN.avatarSize / 2) * scale,
                        backgroundColor: account.avatar,
                      },
                    ]}
                  >
                    <Text
                      maxFontSizeMultiplier={1.3}
                      style={[styles.initials, { fontSize: DESIGN.initialsSize * scale }]}
                    >
                      {account.initials}
                    </Text>
                  </View>
                ) : null}

                <View style={styles.cardText}>
                  <Text
                    maxFontSizeMultiplier={1.3}
                    style={[
                      styles.name,
                      { fontSize: DESIGN.nameSize * scale, lineHeight: DESIGN.nameLineHeight * scale },
                    ]}
                  >
                    {account.name}
                  </Text>
                  <Text
                    maxFontSizeMultiplier={1.3}
                    style={[
                      styles.email,
                      {
                        marginTop: DESIGN.nameGap * scale,
                        fontSize: DESIGN.emailSize * scale,
                        lineHeight: DESIGN.emailLineHeight * scale,
                      },
                    ]}
                  >
                    {account.email}
                  </Text>
                </View>

                <View
                  aria-hidden
                  style={[
                    styles.radio,
                    {
                      width: DESIGN.radioSize * scale,
                      height: DESIGN.radioSize * scale,
                      borderRadius: (DESIGN.radioSize / 2) * scale,
                      borderWidth: (active ? 2 : 1) * scale,
                      borderColor: active ? colors.button : colors.outline,
                    },
                  ]}
                >
                  {active ? (
                    <View
                      style={{
                        width: DESIGN.radioDot * scale,
                        height: DESIGN.radioDot * scale,
                        borderRadius: (DESIGN.radioDot / 2) * scale,
                        backgroundColor: colors.button,
                      }}
                    />
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </View>

        <Pressable
          accessibilityRole="link"
          accessibilityLabel={config.another.replace('+ ', '')}
          hitSlop={{ top: 14, bottom: 14, left: 4, right: 4 }}
          onPress={() => {
            setAddingAnother(true);
            setCustomEmail('');
            setSelected(null);
          }}
          style={({ pressed }) => [
            styles.another,
            { marginTop: DESIGN.linkTop * scale },
            Platform.OS === 'web' && styles.webTarget,
            pressed && styles.pressed,
          ]}
        >
          <Text
            maxFontSizeMultiplier={1.3}
            style={[
              styles.anotherLabel,
              { fontSize: DESIGN.linkSize * scale, lineHeight: DESIGN.linkLineHeight * scale },
            ]}
          >
            {config.another}
          </Text>
        </Pressable>

        {addingAnother ? (
          <TextInput
            accessibilityLabel={`Other ${config.name} account email`}
            autoCapitalize="none"
            autoComplete="email"
            autoCorrect={false}
            inputMode="email"
            keyboardType="email-address"
            onBlur={() => setFocused(null)}
            onChangeText={value => {
              setCustomEmail(value);
              setSelected(null);
            }}
            onFocus={() => setFocused('custom-email')}
            placeholder="Enter account email"
            placeholderTextColor={colors.muted}
            style={[
              styles.customEmail,
              {
                marginTop: 12 * scale,
                height: 48 * scale,
                borderRadius: 12 * scale,
                paddingHorizontal: 12 * scale,
                fontSize: 14 * scale,
                borderColor:
                  focused === 'custom-email' ? colors.button : colors.outline,
              },
              Platform.OS === 'web' && styles.webInputNoRing,
            ]}
            value={customEmail}
          />
        ) : null}

        <View style={styles.spacer} />

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Continue"
          accessibilityState={{ disabled: !ready }}
          disabled={!ready}
          onPress={continueToApp}
          style={({ pressed }) => [
            styles.button,
            {
              marginTop: DESIGN.buttonTop * scale,
              height: DESIGN.buttonHeight * scale,
              borderRadius: DESIGN.buttonRadius * scale,
              backgroundColor: ready ? colors.button : config.disabled,
            },
            Platform.OS === 'web' && styles.webTarget,
            ready && styles.buttonReady,
            pressed && ready && styles.pressed,
          ]}
        >
          <Text
            maxFontSizeMultiplier={1.3}
            style={[
              styles.buttonLabel,
              {
                fontSize: DESIGN.buttonLabelSize * scale,
                lineHeight: DESIGN.buttonLabelSize * scale * 1.35,
              },
            ]}
          >
            Continue
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scroll: { flex: 1 },
  back: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.outline,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heading: {
    fontFamily: fontKey('Playpen Sans', 700),
    color: colors.ink,
    textAlign: 'center',
    includeFontPadding: false,
  },
  subtitle: {
    fontFamily: fontKey('Playpen Sans', 400),
    color: colors.body,
    textAlign: 'center',
    includeFontPadding: false,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.outline,
  },
  cardPressed: { backgroundColor: '#F7F8F4' },
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    fontFamily: fontKey('Inter', 500),
    color: colors.initials,
    includeFontPadding: false,
  },
  cardText: { flex: 1 },
  name: {
    fontFamily: fontKey('Playpen Sans', 600),
    color: colors.ink,
    includeFontPadding: false,
  },
  email: {
    fontFamily: fontKey('Playpen Sans', 400),
    color: colors.muted,
    includeFontPadding: false,
  },
  radio: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  another: {
    alignSelf: 'flex-start',
  },
  anotherLabel: {
    fontFamily: fontKey('Playpen Sans', 400),
    color: colors.link,
    includeFontPadding: false,
  },
  customEmail: {
    borderWidth: 1,
    backgroundColor: colors.surface,
    color: colors.ink,
    fontFamily: fontKey('Playpen Sans', 400),
    includeFontPadding: false,
  },
  spacer: { flexGrow: 1, minHeight: 16 },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonReady: {
    shadowColor: colors.button,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 12,
    elevation: 4,
  },
  buttonLabel: {
    fontFamily: fontKey('Playpen Sans', 600),
    color: colors.buttonLabel,
    includeFontPadding: false,
  },
  webTarget: { cursor: 'pointer' },
  pressed: { opacity: 0.7 },
  webInputNoRing: {
    outlineStyle: 'solid',
    outlineWidth: 0,
  },
});
