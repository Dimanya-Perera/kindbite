import { ScreenBackdrop } from '@/ui/ScreenBackdrop';
import { useRouter } from 'expo-router';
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
import { AuthBackButton, useAuthScale } from './AuthFlow';
import {
  getRegistrationDraft,
  saveDonorProfileDraft,
  type DonationFrequency,
  type DonorCategory,
  type DonorFoodType,
  type DonorProfileDraft,
} from './registrationDraft';

const DESIGN = {
  sideMargin: 28,
  topInset: 58,
  topBarHeight: 44,
  progressTop: 14,
  progressHeight: 6,
  progressGap: 6,
  headingTop: 22,
  headingSize: 36,
  headingLineHeight: 44,
  subtitleTop: 2,
  subtitleSize: 15,
  subtitleLineHeight: 21,
  sectionGap: 18,
  labelSize: 14,
  labelLineHeight: 19,
  categoryHeight: 64,
  categoryGap: 8,
  categoryRadius: 16,
  chipHeight: 40,
  chipGap: 8,
  fieldHeight: 46,
  fieldRadius: 11,
  frequencyHeight: 42,
  buttonHeight: 52,
  buttonRadius: 12,
  bottomInset: 18,
} as const;

const colors = {
  background: '#FBF9F6',
  heading: '#192E24',
  body: '#526257',
  label: '#1D5F40',
  brand: '#1B5E3A',
  card: '#FFFFFF',
  border: '#D5DED7',
  selected: '#E8F1EB',
  muted: '#607067',
  inactive: '#DCE3DB',
  buttonDisabled: '#A3C2B1',
  buttonLabel: '#FFFFFF',
  error: '#B42318',
} as const;

const CATEGORIES: readonly DonorCategory[] = [
  'Restaurant / Cafe',
  'Bakery & Grocery',
  'Event / Catering',
  'Individual / Household',
];

const FOOD_TYPES: readonly DonorFoodType[] = [
  'Cooked Meals',
  'Bakery Goods',
  'Fresh Produce',
  'Packaged Foods',
  'Pet-Safe Scraps',
];

const PICKUP_WINDOWS = [
  '06:00 AM - 08:00 AM',
  '08:00 AM - 10:00 AM',
  '10:00 AM - 12:00 PM',
  '12:00 PM - 02:00 PM',
  '02:00 PM - 04:00 PM',
  '04:00 PM - 06:00 PM',
  '06:00 PM - 08:00 PM',
  '08:00 PM - 10:00 PM',
] as const;

const FREQUENCIES: readonly DonationFrequency[] = ['Daily', 'Weekly', 'On-demand'];

const DEFAULT_PROFILE: DonorProfileDraft = {
  category: 'Restaurant / Cafe',
  foodTypes: ['Cooked Meals', 'Bakery Goods'],
  pickupAddress: '42 Flower Road, Colombo 07',
  pickupWindow: '08:00 PM - 10:00 PM',
  frequency: 'Daily',
};

function CategoryGlyph({ index, scale }: { index: number; scale: number }) {
  const stroke = colors.label;
  const canvas = { width: 16 * scale, height: 16 * scale };
  const line = {
    position: 'absolute' as const,
    backgroundColor: stroke,
    borderRadius: scale,
  };

  if (index === 0) {
    return (
      <View accessible={false} style={[styles.glyphCanvas, canvas]}>
        <View style={[line, { left: 5 * scale, top: 0, width: scale, height: 4 * scale }]} />
        <View style={[line, { left: 10 * scale, top: 0, width: scale, height: 4 * scale }]} />
        <View
          style={{
            position: 'absolute',
            left: 2 * scale,
            top: 5 * scale,
            width: 10 * scale,
            height: 9 * scale,
            borderWidth: scale,
            borderColor: stroke,
            borderBottomLeftRadius: 3 * scale,
            borderBottomRightRadius: 3 * scale,
          }}
        />
        <View
          style={{
            position: 'absolute',
            left: 12 * scale,
            top: 7 * scale,
            width: 3 * scale,
            height: 4 * scale,
            borderWidth: scale,
            borderColor: stroke,
            borderLeftWidth: 0,
            borderTopRightRadius: 3 * scale,
            borderBottomRightRadius: 3 * scale,
          }}
        />
      </View>
    );
  }

  if (index === 1) {
    return (
      <View accessible={false} style={[styles.glyphCanvas, canvas]}>
        <View style={[line, { left: 4 * scale, top: 1 * scale, width: 8 * scale, height: scale }]} />
        <View
          style={{
            position: 'absolute',
            left: 3 * scale,
            top: 6 * scale,
            width: 11 * scale,
            height: 9 * scale,
            borderWidth: scale,
            borderColor: stroke,
            borderTopWidth: 0,
            borderBottomLeftRadius: 3 * scale,
            borderBottomRightRadius: 3 * scale,
          }}
        />
        <View style={[line, { left: 6 * scale, top: 2 * scale, width: scale, height: 4 * scale }]} />
        <View style={[line, { left: 10 * scale, top: 2 * scale, width: scale, height: 4 * scale }]} />
        <View style={[line, { left: 7 * scale, top: 7 * scale, width: scale, height: 6 * scale }]} />
      </View>
    );
  }

  if (index === 2) {
    return (
      <View accessible={false} style={[styles.glyphCanvas, canvas]}>
        <View
          style={{
            position: 'absolute',
            left: 2 * scale,
            top: 3 * scale,
            width: 12 * scale,
            height: 11 * scale,
            borderWidth: scale,
            borderColor: stroke,
            borderRadius: 2 * scale,
          }}
        />
        <View style={[line, { left: 2 * scale, top: 6 * scale, width: 12 * scale, height: scale }]} />
        <View style={[line, { left: 5 * scale, top: 1 * scale, width: scale, height: 4 * scale }]} />
        <View style={[line, { left: 10 * scale, top: 1 * scale, width: scale, height: 4 * scale }]} />
      </View>
    );
  }

  return (
    <View accessible={false} style={[styles.glyphCanvas, canvas]}>
      <View
        style={{
          position: 'absolute',
          left: 6 * scale,
          top: 1 * scale,
          width: 5 * scale,
          height: 5 * scale,
          borderWidth: scale,
          borderColor: stroke,
          borderRadius: 3 * scale,
        }}
      />
      <View
        style={{
          position: 'absolute',
          left: 3 * scale,
          top: 8 * scale,
          width: 11 * scale,
          height: 7 * scale,
          borderWidth: scale,
          borderColor: stroke,
          borderTopLeftRadius: 5 * scale,
          borderTopRightRadius: 5 * scale,
          borderBottomWidth: 0,
        }}
      />
    </View>
  );
}

function isProfileComplete(profile: DonorProfileDraft) {
  return (
    profile.foodTypes.length > 0 &&
    profile.pickupAddress.trim().length > 0 &&
    profile.pickupWindow.length > 0
  );
}

export function DonorProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const scale = useAuthScale();
  const addressInput = useRef<TextInputInstance | null>(null);
  const [registration] = useState(() => getRegistrationDraft());
  const [category, setCategory] = useState<DonorCategory>(
    registration?.role === 'donor'
      ? registration.donorProfile?.category ?? DEFAULT_PROFILE.category
      : DEFAULT_PROFILE.category,
  );
  const [foodTypes, setFoodTypes] = useState<DonorFoodType[]>(
    registration?.role === 'donor'
      ? registration.donorProfile?.foodTypes ?? DEFAULT_PROFILE.foodTypes
      : DEFAULT_PROFILE.foodTypes,
  );
  const [pickupAddress, setPickupAddress] = useState(
    registration?.role === 'donor'
      ? registration.donorProfile?.pickupAddress ?? DEFAULT_PROFILE.pickupAddress
      : DEFAULT_PROFILE.pickupAddress,
  );
  const [pickupWindow, setPickupWindow] = useState(
    registration?.role === 'donor'
      ? registration.donorProfile?.pickupWindow ?? DEFAULT_PROFILE.pickupWindow
      : DEFAULT_PROFILE.pickupWindow,
  );
  const [frequency, setFrequency] = useState<DonationFrequency>(
    registration?.role === 'donor'
      ? registration.donorProfile?.frequency ?? DEFAULT_PROFILE.frequency
      : DEFAULT_PROFILE.frequency,
  );
  const [showPickupWindows, setShowPickupWindows] = useState(false);
  const [showMapHelp, setShowMapHelp] = useState(false);
  const [focused, setFocused] = useState<string | null>(null);

  const hasDonorDraft = registration?.role === 'donor';
  const topInset = Math.max(insets.top, DESIGN.topInset * scale);
  const bottomInset = Math.max(
    DESIGN.bottomInset * scale,
    insets.bottom + 10 * scale,
  );
  const profile: DonorProfileDraft = {
    category,
    foodTypes,
    pickupAddress,
    pickupWindow,
    frequency,
  };
  const canContinue = hasDonorDraft && isProfileComplete(profile);

  useEffect(() => {
    if (!hasDonorDraft) router.replace('/account');
  }, [hasDonorDraft, router]);

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/email-auth');
  };

  const continueRegistration = () => {
    if (!canContinue) return;
    saveDonorProfileDraft(profile);
    router.push('/account/food-safety');
  };

  const toggleFoodType = (foodType: DonorFoodType) => {
    const nextFoodTypes = foodTypes.includes(foodType)
      ? foodTypes.filter(item => item !== foodType)
      : [...foodTypes, foodType];
    setFoodTypes(nextFoodTypes);
    saveDonorProfileDraft({ ...profile, foodTypes: nextFoodTypes });
  };

  if (!hasDonorDraft) return null;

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
          paddingBottom: 16 * scale,
        }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      >
        <View         style={[
          styles.topBar,
          { height: Math.max(DESIGN.topBarHeight * scale, 44) },
        ]}>
          <AuthBackButton
            onPress={goBack}
            scale={scale}
            style={{
              marginLeft: 0,
              width: Math.max(44 * scale, 44),
              height: Math.max(44 * scale, 44),
            }}
          />
          <View style={[styles.stepBadge, { borderRadius: 18 * scale }]}>
            <Text style={[styles.stepLabel, { fontSize: 12 * scale }]}>
              Step 3 of 4
            </Text>
          </View>
        </View>

        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel="Registration progress"
          accessibilityValue={{ min: 1, max: 4, now: 3, text: 'Step 3 of 4' }}
          aria-valuemin={1}
          aria-valuemax={4}
          aria-valuenow={3}
          aria-valuetext="Step 3 of 4"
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
                  backgroundColor: step < 3 ? colors.brand : colors.inactive,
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
          Donor Profile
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
          Tell us about the surplus you&apos;d like to share
        </Text>

        <View style={{ marginTop: DESIGN.sectionGap * scale }}>
          <View style={styles.sectionHeading}>
            <Text
              style={[styles.label, { fontSize: DESIGN.labelSize * scale }]}
            >
              Donor Category
            </Text>
            <Text style={[styles.hint, { fontSize: 12 * scale }]}>Select one</Text>
          </View>
          <View
            accessibilityRole="radiogroup"
            accessibilityLabel="Donor category"
            style={[
              styles.categoryGrid,
              { gap: DESIGN.categoryGap * scale, marginTop: 8 * scale },
            ]}
          >
            {CATEGORIES.map((item, index) => {
              const selected = category === item;
              return (
                <Pressable
                  key={item}
                  accessibilityRole="radio"
                  accessibilityLabel={`${item}, donor category`}
                  accessibilityState={{ checked: selected }}
                  aria-checked={selected}
                  onPress={() => {
                    setCategory(item);
                    saveDonorProfileDraft({ ...profile, category: item });
                  }}
                  onFocus={() => setFocused(`category-${index}`)}
                  onBlur={() =>
                    setFocused(current =>
                      current === `category-${index}` ? null : current,
                    )
                  }
                  style={({ pressed }) => [
                    styles.categoryCard,
                    {
                      minHeight: DESIGN.categoryHeight * scale,
                      borderRadius: DESIGN.categoryRadius * scale,
                      borderColor:
                        selected || focused === `category-${index}`
                          ? colors.brand
                          : colors.border,
                      backgroundColor: selected ? colors.selected : colors.card,
                      paddingHorizontal: 10 * scale,
                      paddingVertical: 8 * scale,
                    },
                    pressed && styles.pressed,
                  ]}
                >
                  <CategoryGlyph index={index} scale={scale} />
                  <Text
                    maxFontSizeMultiplier={1.2}
                    style={[
                      styles.categoryText,
                      {
                        fontSize: 12 * scale,
                        color: selected ? colors.label : colors.heading,
                      },
                    ]}
                  >
                    {item}
                  </Text>
                  <View
                    accessible={false}
                    style={[
                      styles.radio,
                      {
                        width: 16 * scale,
                        height: 16 * scale,
                        borderRadius: 8 * scale,
                        top: 9 * scale,
                        right: 9 * scale,
                        borderColor: selected ? colors.brand : colors.muted,
                        backgroundColor: selected ? colors.brand : colors.card,
                      },
                    ]}
                  >
                    {selected ? <View style={styles.radioDot} /> : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={{ marginTop: DESIGN.sectionGap * scale }}>
          <Text
            style={[styles.label, { fontSize: DESIGN.labelSize * scale }]}
          >
            What kind of food do you usually have?
          </Text>
          <View
            accessibilityRole="group"
            accessibilityLabel="Food types"
            style={[
              styles.chipRow,
              { gap: DESIGN.chipGap * scale, marginTop: 8 * scale },
            ]}
          >
            {FOOD_TYPES.map(foodType => {
              const selected = foodTypes.includes(foodType);
              return (
                <Pressable
                  key={foodType}
                  accessibilityRole="checkbox"
                  accessibilityLabel={`${foodType}, food type`}
                  accessibilityState={{ checked: selected }}
                  aria-checked={selected}
                  onPress={() => toggleFoodType(foodType)}
                  style={({ pressed }) => [
                    styles.foodChip,
                    {
                      minHeight: Math.max(DESIGN.chipHeight * scale, 44),
                      borderRadius: 22 * scale,
                      paddingHorizontal: 11 * scale,
                      borderColor: selected ? colors.brand : colors.border,
                      backgroundColor: selected ? colors.selected : colors.card,
                    },
                    pressed && styles.pressed,
                  ]}
                >
                  {selected ? (
                    <Text
                      accessible={false}
                      style={[styles.checkMark, { fontSize: 13 * scale }]}
                    >
                      ✓
                    </Text>
                  ) : null}
                  <Text
                    maxFontSizeMultiplier={1.2}
                    style={[
                      styles.foodChipText,
                      {
                        fontSize: 12 * scale,
                        color: selected ? colors.label : colors.heading,
                      },
                    ]}
                  >
                    {foodType}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {foodTypes.length === 0 ? (
            <Text
              accessibilityLiveRegion="polite"
              style={[styles.validation, { fontSize: 12 * scale }]}
            >
              Choose at least one food type.
            </Text>
          ) : null}
        </View>

        <View style={{ marginTop: DESIGN.sectionGap * scale }}>
          <View style={styles.sectionHeading}>
            <Text style={[styles.label, { fontSize: DESIGN.labelSize * scale }]}>
              Pickup Address
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Pin on Map"
              accessibilityHint="Map pinning is not available in this preview. Focuses the address field so you can enter the pickup address."
              onPress={() => {
                setShowMapHelp(true);
                addressInput.current?.focus();
              }}
              style={({ pressed }) => [
                styles.mapAction,
                { minHeight: Math.max(44 * scale, 44) },
                pressed && styles.pressed,
              ]}
            >
              <Text style={[styles.mapActionText, { fontSize: 12 * scale }]}>
                Pin on Map
              </Text>
            </Pressable>
          </View>
          <TextInput
            accessibilityLabel="Pickup address"
            autoCapitalize="words"
            autoCorrect={false}
            maxFontSizeMultiplier={1.2}
            onChangeText={value => {
              setPickupAddress(value);
              saveDonorProfileDraft({ ...profile, pickupAddress: value });
            }}
            onFocus={() => setFocused('address')}
            onBlur={() => setFocused(null)}
            placeholder="Enter pickup address"
            placeholderTextColor={colors.muted}
            ref={addressInput}
            returnKeyType="done"
            style={[
              styles.addressInput,
              {
                marginTop: 4 * scale,
                minHeight: Math.max(DESIGN.fieldHeight * scale, 44),
                borderRadius: DESIGN.fieldRadius * scale,
                paddingHorizontal: 14 * scale,
                fontSize: 14 * scale,
                borderColor:
                  focused === 'address' ? colors.brand : colors.border,
              },
            ]}
            value={pickupAddress}
          />
          {showMapHelp ? (
            <Text
              accessibilityLiveRegion="polite"
              style={[styles.mapHelp, { fontSize: 12 * scale }]}
            >
              Map pinning isn&apos;t available in this preview. Enter the pickup
              address above.
            </Text>
          ) : null}
        </View>

        <View style={{ marginTop: DESIGN.sectionGap * scale }}>
          <Text style={[styles.label, { fontSize: DESIGN.labelSize * scale }]}>
            Preferred Pickup Window
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Preferred pickup window, ${pickupWindow}`}
            accessibilityState={{ expanded: showPickupWindows }}
            aria-expanded={showPickupWindows}
            onPress={() => setShowPickupWindows(current => !current)}
            style={({ pressed }) => [
              styles.windowButton,
              {
                marginTop: 8 * scale,
                minHeight: DESIGN.fieldHeight * scale,
                borderRadius: DESIGN.fieldRadius * scale,
                paddingHorizontal: 14 * scale,
                borderColor: showPickupWindows ? colors.brand : colors.border,
              },
              pressed && styles.pressed,
            ]}
          >
            <Text
              accessible={false}
              style={[styles.clock, { fontSize: 17 * scale }]}
            >
              ◷
            </Text>
            <Text
              style={[
                styles.windowText,
                { fontSize: 14 * scale, flex: 1 },
              ]}
            >
              {pickupWindow}
            </Text>
            <Text
              accessible={false}
              style={[styles.chevron, { fontSize: 18 * scale }]}
            >
              {showPickupWindows ? '⌃' : '⌄'}
            </Text>
          </Pressable>
          {showPickupWindows ? (
            <View style={[styles.windowOptions, { marginTop: 4 * scale }]}>
              {PICKUP_WINDOWS.map(window => {
                const selected = pickupWindow === window;
                return (
                  <Pressable
                    key={window}
                    accessibilityRole="radio"
                    accessibilityLabel={window}
                    accessibilityState={{ checked: selected }}
                    onPress={() => {
                      setPickupWindow(window);
                      saveDonorProfileDraft({ ...profile, pickupWindow: window });
                      setShowPickupWindows(false);
                    }}
                    style={({ pressed }) => [
                      styles.windowOption,
                      {
                        minHeight: Math.max(42 * scale, 44),
                        paddingHorizontal: 14 * scale,
                        backgroundColor: selected ? colors.selected : colors.card,
                      },
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={[styles.windowText, { fontSize: 13 * scale }]}>
                      {window}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}
        </View>

        <View style={{ marginTop: DESIGN.sectionGap * scale }}>
          <Text style={[styles.label, { fontSize: DESIGN.labelSize * scale }]}>
            Typical Donation Frequency
          </Text>
          <View
            accessibilityRole="radiogroup"
            accessibilityLabel="Typical donation frequency"
            style={[
              styles.frequencyRow,
              {
                minHeight: Math.max(DESIGN.frequencyHeight * scale, 44),
                marginTop: 8 * scale,
                borderRadius: 13 * scale,
                padding: 3 * scale,
              },
            ]}
          >
            {FREQUENCIES.map(item => {
              const selected = frequency === item;
              return (
                <Pressable
                  key={item}
                  accessibilityRole="radio"
                  accessibilityLabel={item}
                  accessibilityState={{ checked: selected }}
                  aria-checked={selected}
                  onPress={() => {
                    setFrequency(item);
                    saveDonorProfileDraft({ ...profile, frequency: item });
                  }}
                  style={({ pressed }) => [
                    styles.frequencyItem,
                    selected && styles.frequencySelected,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text
                    maxFontSizeMultiplier={1.2}
                    style={[
                      styles.frequencyText,
                      {
                        fontSize: 12 * scale,
                        color: selected ? colors.label : colors.muted,
                      },
                    ]}
                  >
                    {item}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </ScrollView>

      <View
        style={[
          styles.footer,
          {
            paddingHorizontal: DESIGN.sideMargin * scale,
            paddingTop: 12 * scale,
            paddingBottom: bottomInset,
          },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Continue"
          accessibilityState={{ disabled: !canContinue }}
          disabled={!canContinue}
          onPress={continueRegistration}
          style={({ pressed }) => [
            styles.primaryButton,
            {
              minHeight: DESIGN.buttonHeight * scale,
              borderRadius: DESIGN.buttonRadius * scale,
              backgroundColor: canContinue ? colors.brand : colors.buttonDisabled,
            },
            Platform.OS === 'web' && styles.webTarget,
            pressed && canContinue && styles.pressed,
          ]}
        >
          <Text
            style={[
              styles.buttonText,
              {
                fontSize: 15 * scale,
                color: canContinue ? colors.buttonLabel : colors.heading,
              },
            ]}
          >
            Continue
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  scroll: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepBadge: {
    minHeight: 32,
    justifyContent: 'center',
    paddingHorizontal: 12,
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
  sectionHeading: {
    minHeight: 28,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    fontFamily: fontKey('Playpen Sans', 600),
    color: colors.heading,
    includeFontPadding: false,
  },
  hint: {
    fontFamily: fontKey('Playpen Sans', 400),
    color: colors.body,
    includeFontPadding: false,
  },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  categoryCard: {
    width: '48.8%',
    flexGrow: 1,
    flexBasis: '47%',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    borderWidth: 1,
  },
  glyphCanvas: { position: 'relative' },
  categoryText: {
    fontFamily: fontKey('Playpen Sans', 500),
    lineHeight: 17,
    includeFontPadding: false,
  },
  radio: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  radioDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.card,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  foodChip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    borderWidth: 1,
  },
  checkMark: { color: colors.brand, fontFamily: fontKey('Playpen Sans', 600) },
  foodChipText: {
    fontFamily: fontKey('Playpen Sans', 400),
    includeFontPadding: false,
  },
  validation: {
    marginTop: 5,
    color: colors.error,
    fontFamily: fontKey('Playpen Sans', 400),
  },
  mapAction: { justifyContent: 'center', paddingHorizontal: 4 },
  mapActionText: {
    color: colors.label,
    fontFamily: fontKey('Playpen Sans', 600),
    includeFontPadding: false,
  },
  addressInput: {
    borderWidth: 1,
    backgroundColor: colors.card,
    color: colors.heading,
    fontFamily: fontKey('Playpen Sans', 400),
    includeFontPadding: false,
  },
  mapHelp: {
    marginTop: 5,
    color: colors.body,
    fontFamily: fontKey('Playpen Sans', 400),
    lineHeight: 17,
  },
  windowButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    backgroundColor: colors.card,
  },
  clock: { color: colors.body },
  windowText: {
    color: colors.heading,
    fontFamily: fontKey('Playpen Sans', 400),
    includeFontPadding: false,
  },
  chevron: { color: colors.body, marginTop: -4 },
  windowOptions: {
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.card,
  },
  windowOption: { justifyContent: 'center' },
  frequencyRow: {
    flexDirection: 'row',
    backgroundColor: '#E8EDE9',
  },
  frequencyItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  frequencySelected: { backgroundColor: colors.card },
  frequencyText: {
    fontFamily: fontKey('Playpen Sans', 500),
    includeFontPadding: false,
  },
  footer: { backgroundColor: colors.background },
  primaryButton: { alignItems: 'center', justifyContent: 'center' },
  buttonText: {
    fontFamily: fontKey('Playpen Sans', 600),
    includeFontPadding: false,
  },
  webTarget: { cursor: 'pointer' },
  pressed: { opacity: 0.72 },
});
