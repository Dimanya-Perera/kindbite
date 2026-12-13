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
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fontKey } from '@/ui/theme';
import { AuthBackButton, useAuthScale } from './AuthFlow';
import { clearRegistrationDraft } from './registrationDraft';

const DESIGN = {
  width: 440,
  sideMargin: 28,
  topInset: 58,
  topBarHeight: 44,
  progressTop: 14,
  progressHeight: 6,
  progressGap: 6,
  headingTop: 36,
  headingSize: 37,
  headingLineHeight: 44,
  subtitleTop: 8,
  subtitleSize: 16,
  subtitleLineHeight: 24,
  roleLabelTop: 24,
  roleLabelSize: 14,
  roleLabelLineHeight: 18,
  cardsTop: 10,
  cardHeight: 108,
  cardGap: 12,
  cardRadius: 22,
  cardPadding: 14,
  iconSize: 56,
  iconGap: 16,
  roleTitleSize: 20,
  roleTitleLineHeight: 25,
  roleSubtitleSize: 16,
  roleSubtitleLineHeight: 20,
  roleDescriptionSize: 14,
  roleDescriptionLineHeight: 19,
  radioSize: 24,
  buttonHeight: 58,
  buttonRadius: 18,
  buttonLabelSize: 17,
  footerTop: 16,
  footerSize: 14,
  footerLineHeight: 20,
  bottomInset: 24,
  minSpacer: 24,
} as const;

const colors = {
  background: '#FBF9F6',
  heading: '#192E24',
  body: '#526257',
  label: '#1D5F40',
  card: '#FFFFFF',
  cardBorder: '#D8E1D5',
  selectedBorder: '#21633D',
  selectedSurface: '#F5F8F3',
  radio: '#819387',
  progressInactive: '#DCE3DB',
  continueDisabled: '#DCE3DB',
  continueDisabledLabel: '#40745F',
  continueEnabled: '#156730',
  continueEnabledLabel: '#FFFFFF',
} as const;

type RegistrationRole = 'donor' | 'volunteer' | 'recipient';

interface RoleOption {
  id: RegistrationRole;
  title: string;
  subtitle: string;
  description: string;
  image: number;
}

const ROLES: readonly RoleOption[] = [
  {
    id: 'donor',
    title: 'Donor',
    subtitle: 'Share surplus food',
    description: 'Give extra food a second life.',
    image: require('./assets/role-donor.png'),
  },
  {
    id: 'volunteer',
    title: 'Volunteer',
    subtitle: 'Help with food rescue runs',
    description: 'Pick up and deliver food donations.',
    image: require('./assets/role-volunteer.png'),
  },
  {
    id: 'recipient',
    title: 'Recipient',
    subtitle: 'Find meals or animal care',
    description: 'Connect with local support.',
    image: require('./assets/role-recipient.png'),
  },
];

function isRegistrationRole(value: string | undefined): value is RegistrationRole {
  return value === 'donor' || value === 'volunteer' || value === 'recipient';
}

export function AccountScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ role?: string }>();
  const insets = useSafeAreaInsets();
  const scale = useAuthScale();
  const roleFromRoute = typeof params.role === 'string' ? params.role : undefined;
  const [selectedRole, setSelectedRole] = useState<RegistrationRole | null>(
    isRegistrationRole(roleFromRoute) ? roleFromRoute : null,
  );
  const [focused, setFocused] = useState<string | null>(null);

  const topInset = Math.max(insets.top, DESIGN.topInset * scale);
  const bottomInset = Math.max(
    DESIGN.bottomInset * scale,
    insets.bottom + 10 * scale,
  );
  const canContinue = selectedRole !== null;

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/login');
  };

  const continueRegistration = () => {
    if (!selectedRole) return;
    router.push({ pathname: '/account/details', params: { role: selectedRole } });
  };

  const openLogin = () => {
    clearRegistrationDraft();
    router.replace('/login');
  };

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
          <AuthBackButton
            onPress={goBack}
            scale={scale}
            style={{ marginLeft: 0 }}
          />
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
              style={[
                styles.stepLabel,
                { fontSize: 12 * scale, lineHeight: 16 * scale },
              ]}
            >
              Step 1 of 4
            </Text>
          </View>
        </View>

        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel="Registration progress"
          accessibilityValue={{ min: 1, max: 4, now: 1, text: 'Step 1 of 4' }}
          aria-valuemin={1}
          aria-valuemax={4}
          aria-valuenow={1}
          aria-valuetext="Step 1 of 4"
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
                  backgroundColor: step === 0 ? colors.label : colors.progressInactive,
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
          {'How would you like\nto join Nexus?'}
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
          Choose one role to get started.
        </Text>

        <Text
          maxFontSizeMultiplier={1.3}
          style={[
            styles.roleLabel,
            {
              marginTop: DESIGN.roleLabelTop * scale,
              fontSize: DESIGN.roleLabelSize * scale,
              lineHeight: DESIGN.roleLabelLineHeight * scale,
            },
          ]}
        >
          I'm joining as a...
        </Text>

        <View
          accessibilityRole="radiogroup"
          accessibilityLabel="Choose one role"
          style={[
            styles.roleList,
            {
              marginTop: DESIGN.cardsTop * scale,
              gap: DESIGN.cardGap * scale,
            },
          ]}
        >
          {ROLES.map(role => {
            const selected = selectedRole === role.id;
            return (
              <Pressable
                key={role.id}
                accessibilityRole="radio"
                accessibilityLabel={`${role.title}. ${role.subtitle}. ${role.description}`}
                accessibilityState={{ checked: selected }}
                aria-checked={selected}
                onPress={() => {
                  setSelectedRole(role.id);
                  router.setParams({ role: role.id });
                }}
                onFocus={() => setFocused(role.id)}
                onBlur={() => setFocused(current => current === role.id ? null : current)}
                style={({ pressed }) => [
                  styles.roleCard,
                  {
                    minHeight: DESIGN.cardHeight * scale,
                    borderRadius: DESIGN.cardRadius * scale,
                    paddingHorizontal: DESIGN.cardPadding * scale,
                    gap: DESIGN.iconGap * scale,
                    borderColor:
                      selected || focused === role.id
                        ? colors.selectedBorder
                        : colors.cardBorder,
                    backgroundColor: selected ? colors.selectedSurface : colors.card,
                  },
                  Platform.OS === 'web' && styles.webTarget,
                  pressed && styles.pressed,
                ]}
              >
                <Image
                  source={role.image}
                  accessible={false}
                  style={{
                    width: DESIGN.iconSize * scale,
                    height: DESIGN.iconSize * scale,
                  }}
                />

                <View style={styles.roleCopy}>
                  <Text
                    maxFontSizeMultiplier={1.3}
                    style={[
                      styles.roleTitle,
                      {
                        fontSize: DESIGN.roleTitleSize * scale,
                        lineHeight: DESIGN.roleTitleLineHeight * scale,
                      },
                    ]}
                  >
                    {role.title}
                  </Text>
                  <Text
                    maxFontSizeMultiplier={1.3}
                    style={[
                      styles.roleSubtitle,
                      {
                        fontSize: DESIGN.roleSubtitleSize * scale,
                        lineHeight: DESIGN.roleSubtitleLineHeight * scale,
                      },
                    ]}
                  >
                    {role.subtitle}
                  </Text>
                  <Text
                    maxFontSizeMultiplier={1.3}
                    style={[
                      styles.roleDescription,
                      {
                        fontSize: DESIGN.roleDescriptionSize * scale,
                        lineHeight: DESIGN.roleDescriptionLineHeight * scale,
                      },
                    ]}
                  >
                    {role.description}
                  </Text>
                </View>

                <View
                  accessible={false}
                  style={[
                    styles.radio,
                    {
                      width: DESIGN.radioSize * scale,
                      height: DESIGN.radioSize * scale,
                      borderRadius: (DESIGN.radioSize / 2) * scale,
                      borderColor: selected ? colors.selectedBorder : colors.radio,
                    },
                  ]}
                >
                  {selected ? (
                    <View
                      style={[
                        styles.radioDot,
                        {
                          width: 12 * scale,
                          height: 12 * scale,
                          borderRadius: 6 * scale,
                        },
                      ]}
                    />
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </View>

        <View style={{ flexGrow: 1, minHeight: DESIGN.minSpacer * scale }} />

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Continue"
          accessibilityState={{ disabled: !canContinue }}
          disabled={!canContinue}
          onPress={continueRegistration}
          style={({ pressed }) => [
            styles.continueButton,
            {
              height: DESIGN.buttonHeight * scale,
              borderRadius: DESIGN.buttonRadius * scale,
              backgroundColor: canContinue ? colors.continueEnabled : colors.continueDisabled,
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
                color: canContinue ? colors.continueEnabledLabel : colors.continueDisabledLabel,
                fontSize: DESIGN.buttonLabelSize * scale,
                lineHeight: DESIGN.buttonLabelSize * 1.35 * scale,
              },
            ]}
          >
            Continue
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
            hitSlop={{ top: 10, bottom: 10, left: 4, right: 4 }}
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
    backgroundColor: '#E8EFE8',
  },
  stepLabel: {
    fontFamily: fontKey('Playpen Sans', 600),
    color: colors.label,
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
  roleLabel: {
    fontFamily: fontKey('Playpen Sans', 600),
    color: colors.label,
    includeFontPadding: false,
  },
  roleList: { flexDirection: 'column' },
  roleCard: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  roleCopy: { flex: 1, minWidth: 0 },
  roleTitle: {
    fontFamily: fontKey('Playpen Sans', 700),
    color: colors.heading,
    includeFontPadding: false,
  },
  roleSubtitle: {
    fontFamily: fontKey('Playpen Sans', 600),
    color: colors.heading,
    includeFontPadding: false,
  },
  roleDescription: {
    fontFamily: fontKey('Playpen Sans', 400),
    color: colors.body,
    includeFontPadding: false,
  },
  radio: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    backgroundColor: colors.card,
  },
  radioDot: {
    backgroundColor: colors.selectedBorder,
  },
  continueButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  continueLabel: {
    fontFamily: fontKey('Playpen Sans', 600),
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
    color: colors.label,
    includeFontPadding: false,
  },
  webTarget: { cursor: 'pointer' },
  pressed: { opacity: 0.7 },
});
