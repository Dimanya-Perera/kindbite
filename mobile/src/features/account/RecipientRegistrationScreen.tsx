import { ScreenBackdrop } from '@/ui/ScreenBackdrop';
import * as DocumentPicker from 'expo-document-picker';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import {
  Alert,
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
import { AuthBackButton, authWeb, useAuthScale } from './AuthFlow';
import {
  clearRegistrationDraft,
  getRegistrationDraft,
  saveRecipientDetailsDraft,
  saveRecipientLocationDraft,
  type DietaryPreference,
  type HouseholdSize,
  type RecipientDetailsDraft,
  type RecipientLocationDraft,
  type RecipientSupport,
  type RecipientType,
} from './registrationDraft';

const colors = {
  background: '#FBF9F6',
  heading: '#192E24',
  body: '#526257',
  label: '#192E24',
  brand: '#1B5E3A',
  border: '#D5DED7',
  card: '#FFFFFF',
  selected: '#E8F1EB',
  progressInactive: '#DCE3DB',
  muted: '#667085',
  pledge: '#EAF3EC',
  danger: '#B42318',
  disabled: '#A3C2B1',
};

const RECIPIENT_TYPES: RecipientType[] = [
  'Individual / Family',
  'Community Shelter / NGO',
  'Animal Shelter / Feeder',
  'Senior / Care Facility',
];
const SUPPORT_TYPES: RecipientSupport[] = [
  'Cooked Meals',
  'Fresh Groceries',
  'Pet Food & Supplies',
  'Baby Essentials',
  'Pantry / Dry Goods',
];
const DIETARY_OPTIONS: DietaryPreference[] = [
  'No Restrictions',
  'Vegetarian',
  'Halal',
  'Gluten-Free',
];
const HOUSEHOLD_OPTIONS: HouseholdSize[] = [
  '1 - 2 people',
  '3 - 5 people',
  '6+ people',
  'Custom',
];
const PRIORITY_CATEGORIES = [
  'Low-income / Affected by crisis',
  'Senior / Disability support',
  'Community shelter',
  'Animal care',
];
const ACCEPTED_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
const ACCEPTED_EXTENSIONS = ['pdf', 'jpg', 'jpeg'];

const DEFAULT_DETAILS: RecipientDetailsDraft = {
  recipientType: 'Individual / Family',
  supportTypes: ['Cooked Meals', 'Fresh Groceries'],
  dietaryPreferences: ['No Restrictions'],
  householdSize: '3 - 5 people',
  customHouseholdSize: '',
  canPickUp: true,
  requestDelivery: false,
};

const DEFAULT_LOCATION: RecipientLocationDraft = {
  address: '',
  priorityNeedCategory: '',
  supportDocument: null,
  specialNotes: '',
  confirmsPersonalUse: false,
  confirmsVolunteerAvailability: false,
};

function isAcceptedDocument(name: string, mimeType?: string | null) {
  const extension = name.split('.').pop()?.toLowerCase() ?? '';
  return (
    ACCEPTED_EXTENSIONS.includes(extension) &&
    (!mimeType ||
      mimeType === 'application/octet-stream' ||
      ACCEPTED_TYPES.includes(mimeType.toLowerCase()))
  );
}

function PageFrame({
  step,
  children,
}: {
  step: 3 | 4;
  children: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const scale = useAuthScale();
  const router = useRouter();
  const topInset = Math.max(insets.top, 58 * scale);
  const bottomInset = Math.max(18 * scale, insets.bottom + 10 * scale);

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else if (step === 3) router.replace({ pathname: '/email-auth' });
    else router.replace('/account/recipient-details');
  };

  return (
    <View style={styles.screen}>
      <ScreenBackdrop lightSurface />
      <StatusBar style="dark" />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: 28 * scale,
          paddingTop: topInset,
          paddingBottom: bottomInset,
        }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topBar}>
          <AuthBackButton onPress={goBack} scale={scale} style={{ marginLeft: 0 }} />
          <View style={[styles.stepBadge, { paddingHorizontal: 14 * scale }]}>
            <Text style={[styles.stepBadgeText, { fontSize: 12 * scale }]}>
              Step {step} of 4
            </Text>
          </View>
        </View>
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel="Registration progress"
          accessibilityValue={{
            min: 1,
            max: 4,
            now: step,
            text: `Step ${step} of 4`,
          }}
          style={[styles.progressRow, { marginTop: 14 * scale }]}
        >
          {[0, 1, 2, 3].map(index => (
            <View
              key={index}
              style={[
                styles.progressSegment,
                { backgroundColor: index < step ? colors.brand : colors.progressInactive },
              ]}
            />
          ))}
        </View>
        {children}
      </ScrollView>
    </View>
  );
}

function getRecipientDraft() {
  const registration = getRegistrationDraft();
  return registration?.role === 'recipient' ? registration : null;
}

export function RecipientDetailsScreen() {
  const router = useRouter();
  const scale = useAuthScale();
  const [registration] = useState(getRecipientDraft);
  const [details, setDetails] = useState<RecipientDetailsDraft>(
    () => registration?.recipientDetails ?? DEFAULT_DETAILS,
  );
  const [focused, setFocused] = useState<string | null>(null);
  const [continueError, setContinueError] = useState(false);

  useEffect(() => {
    if (!registration) router.replace('/account');
  }, [registration, router]);

  const updateDetails = (updates: Partial<RecipientDetailsDraft>) => {
    setDetails(current => {
      const next = { ...current, ...updates };
      saveRecipientDetailsDraft(next);
      return next;
    });
  };

  const continueToLocation = () => {
    if (
      !registration ||
      details.supportTypes.length === 0 ||
      (!details.canPickUp && !details.requestDelivery) ||
      (details.householdSize === 'Custom' && Number(details.customHouseholdSize) < 1)
    ) {
      setContinueError(true);
      return;
    }
    setContinueError(false);
    saveRecipientDetailsDraft(details);
    router.push('/account/recipient-location');
  };

  const toggleSupport = (support: RecipientSupport) => {
    const next = details.supportTypes.includes(support)
      ? details.supportTypes.filter(item => item !== support)
      : [...details.supportTypes, support];
    updateDetails({ supportTypes: next });
  };

  const toggleDietary = (preference: DietaryPreference) => {
    if (preference === 'No Restrictions') {
      updateDetails({ dietaryPreferences: ['No Restrictions'] });
      return;
    }
    const selected = details.dietaryPreferences.filter(item => item !== 'No Restrictions');
    const next = selected.includes(preference)
      ? selected.filter(item => item !== preference)
      : [...selected, preference];
    updateDetails({ dietaryPreferences: next });
  };

  if (!registration) return null;

  return (
    <PageFrame step={3}>
      <Text
        accessibilityRole="header"
        maxFontSizeMultiplier={1.3}
        style={[styles.heading, { marginTop: 30 * scale, fontSize: 35 * scale }]}
      >
        Recipient Details
      </Text>
      <Text
        maxFontSizeMultiplier={1.3}
        style={[styles.subtitle, { marginTop: 2 * scale, fontSize: 14 * scale }]}
      >
        Tell us about your needs so we can connect you with meals &amp; care.
      </Text>

      <Text style={[styles.sectionLabel, { marginTop: 16 * scale }]}>Recipient Type</Text>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel="Recipient type"
        style={[styles.optionGrid, { marginTop: 7 * scale, gap: 8 * scale }]}
      >
        {RECIPIENT_TYPES.map((type, index) => {
          const selected = details.recipientType === type;
          return (
            <Pressable
              key={type}
              accessibilityRole="radio"
              accessibilityLabel={type}
              accessibilityState={{ checked: selected }}
              onPress={() => updateDetails({ recipientType: type })}
              onFocus={() => setFocused(`type-${index}`)}
              onBlur={() => setFocused(current => (current === `type-${index}` ? null : current))}
              style={({ pressed }) => [
                styles.typeOption,
                {
                  backgroundColor: selected ? colors.selected : colors.card,
                  borderColor:
                    selected || focused === `type-${index}`
                      ? colors.brand
                      : colors.border,
                },
                selected && styles.selectedOption,
                Platform.OS === 'web' && authWeb.target,
                pressed && styles.pressed,
              ]}
            >
              <Text
                maxFontSizeMultiplier={1.3}
                style={[styles.typeText, selected && { color: colors.brand }]}
              >
                {selected ? '✓  ' : ''}{type}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={[styles.sectionLabel, { marginTop: 15 * scale }]}>
        What support do you need?
      </Text>
      <View
        accessibilityRole="group"
        accessibilityLabel="Support needs"
        style={[styles.chipsWrap, { marginTop: 7 * scale, gap: 6 * scale }]}
      >
        {SUPPORT_TYPES.map(support => {
          const selected = details.supportTypes.includes(support);
          return (
            <Pressable
              key={support}
              accessibilityRole="checkbox"
              accessibilityLabel={support}
              accessibilityState={{ checked: selected }}
              onPress={() => toggleSupport(support)}
              onFocus={() => setFocused(`support-${support}`)}
              onBlur={() => setFocused(current => (current === `support-${support}` ? null : current))}
              style={[
                styles.supportChip,
                {
                  borderColor:
                    selected || focused === `support-${support}`
                      ? colors.brand
                      : colors.border,
                },
                selected && styles.selectedOption,
                selected && { backgroundColor: colors.selected },
              ]}
            >
              <Text style={[styles.chipText, selected && { color: colors.brand }]}>
                {selected ? '✓  ' : ''}{support}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={[styles.sectionLabel, { marginTop: 15 * scale }]}>
        Dietary Preferences
      </Text>
      <View
        accessibilityRole="group"
        accessibilityLabel="Dietary preferences"
        style={[styles.chipsWrap, { marginTop: 7 * scale, gap: 6 * scale }]}
      >
        {DIETARY_OPTIONS.map(preference => {
          const selected = details.dietaryPreferences.includes(preference);
          return (
            <Pressable
              key={preference}
              accessibilityRole="checkbox"
              accessibilityLabel={preference}
              accessibilityState={{ checked: selected }}
              onPress={() => toggleDietary(preference)}
              onFocus={() => setFocused(`diet-${preference}`)}
              onBlur={() => setFocused(current => (current === `diet-${preference}` ? null : current))}
              style={[
                styles.dietChip,
                {
                  borderColor:
                    selected || focused === `diet-${preference}`
                      ? colors.brand
                      : colors.border,
                },
                selected && styles.selectedOption,
                selected && { backgroundColor: colors.selected },
              ]}
            >
              <Text style={[styles.chipText, selected && { color: colors.brand }]}>
                {selected ? '✓  ' : ''}{preference}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={[styles.sectionLabel, { marginTop: 15 * scale }]}>Household Size</Text>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel="Household size"
        style={[styles.chipsWrap, { marginTop: 7 * scale, gap: 6 * scale }]}
      >
        {HOUSEHOLD_OPTIONS.map(size => {
          const selected = details.householdSize === size;
          return (
            <Pressable
              key={size}
              accessibilityRole="radio"
              accessibilityLabel={size}
              accessibilityState={{ checked: selected }}
              onPress={() => updateDetails({ householdSize: size })}
              onFocus={() => setFocused(`household-${size}`)}
              onBlur={() => setFocused(current => (current === `household-${size}` ? null : current))}
              style={[
                styles.householdChip,
                {
                  borderColor:
                    selected || focused === `household-${size}`
                      ? colors.brand
                      : colors.border,
                },
                selected && styles.selectedOption,
                selected && { backgroundColor: colors.selected },
              ]}
            >
              <Text style={[styles.chipText, selected && { color: colors.brand }]}>
                {selected ? '✓  ' : size === 'Custom' ? '+ ' : ''}{size}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {details.householdSize === 'Custom' ? (
        <TextInput
          accessibilityLabel="Custom household size"
          keyboardType="number-pad"
          value={details.customHouseholdSize}
          onChangeText={value => updateDetails({ customHouseholdSize: value.replace(/\D/g, '') })}
          placeholder="Enter number of people"
          placeholderTextColor={colors.muted}
          underlineColorAndroid="transparent"
          style={[styles.input, { marginTop: 8 * scale }]}
        />
      ) : null}

      <View style={[styles.accessCard, { marginTop: 15 * scale }]}>
        <Text style={styles.accessTitle}>Access Preference</Text>
        <AccessToggle
          label="Can pick up from nearby location"
          selected={details.canPickUp}
          onPress={() => updateDetails({ canPickUp: !details.canPickUp })}
          scale={scale}
          focused={focused === 'pickup'}
          onFocus={() => setFocused('pickup')}
          onBlur={() => setFocused(null)}
        />
        <AccessToggle
          label="Request delivery (elderly, disabled, or mobility constraint)"
          selected={details.requestDelivery}
          onPress={() => updateDetails({ requestDelivery: !details.requestDelivery })}
          scale={scale}
          focused={focused === 'delivery'}
          onFocus={() => setFocused('delivery')}
          onBlur={() => setFocused(null)}
        />
      </View>

      {continueError ? (
        <Text
          accessibilityRole="alert"
          style={[styles.errorText, { marginTop: 8 * scale }]}
        >
          Choose at least one support need and access preference. Enter a household count if you choose Custom.
        </Text>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Continue"
        accessibilityState={{ disabled: false }}
        onPress={continueToLocation}
        style={({ pressed }) => [
          styles.primaryButton,
          { marginTop: 17 * scale },
          pressed && styles.pressed,
        ]}
      >
        <Text style={styles.primaryButtonText}>Continue</Text>
      </Pressable>
    </PageFrame>
  );
}

function AccessToggle({
  label,
  selected,
  onPress,
  scale,
  focused,
  onFocus,
  onBlur,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  scale: number;
  focused: boolean;
  onFocus: () => void;
  onBlur: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      onFocus={onFocus}
      onBlur={onBlur}
      style={[
        styles.accessOption,
        {
          minHeight: 44 * scale,
          backgroundColor: selected ? colors.selected : colors.card,
          borderColor: selected || focused ? colors.brand : colors.border,
        },
      ]}
    >
      <Text style={[styles.accessText, { color: selected ? colors.brand : colors.label }]}>
        {label}
      </Text>
      <View style={[styles.switchTrack, selected && styles.switchTrackSelected]}>
        <View style={[styles.switchThumb, selected && styles.switchThumbSelected]} />
      </View>
    </Pressable>
  );
}

export function RecipientLocationScreen() {
  const router = useRouter();
  const scale = useAuthScale();
  const [registration] = useState(getRecipientDraft);
  const [location, setLocation] = useState<RecipientLocationDraft>(
    () => registration?.recipientLocation ?? DEFAULT_LOCATION,
  );
  const [focused, setFocused] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [completeError, setCompleteError] = useState(false);
  const [priorityOpen, setPriorityOpen] = useState(false);
  const canComplete =
    Boolean(registration) &&
    location.address.trim().length > 0 &&
    location.confirmsPersonalUse &&
    location.confirmsVolunteerAvailability;

  useEffect(() => {
    if (!registration) router.replace('/account');
  }, [registration, router]);

  const updateLocation = (updates: Partial<RecipientLocationDraft>) => {
    setLocation(current => {
      const next = { ...current, ...updates };
      saveRecipientLocationDraft(next);
      return next;
    });
  };

  const pickSupportDocument = async () => {
    setUploadError(null);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/jpeg'],
        copyToCacheDirectory: true,
        multiple: false,
        base64: false,
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      if (!isAcceptedDocument(asset.name, asset.mimeType)) {
        setUploadError('Choose a PDF or JPG file.');
        return;
      }
      updateLocation({
        supportDocument: {
          name: asset.name,
          mimeType: asset.mimeType ?? '',
          uri: asset.uri,
        },
      });
    } catch (error) {
      console.error('Could not open recipient support document picker.', error);
      setUploadError('Could not open your files. Please try again.');
    }
  };

  const pinOnMap = () => {
    Alert.alert(
      'Map pin unavailable',
      'You can enter your receiving address here. Map selection will be available when a location picker is added.',
    );
  };

  const goBack = () => {
    saveRecipientLocationDraft(location);
    if (router.canGoBack()) router.back();
    else router.replace('/account/recipient-details');
  };

  const completeRegistration = () => {
    if (!canComplete) {
      setCompleteError(true);
      return;
    }
    setCompleteError(false);
    saveRecipientLocationDraft(location);
    clearRegistrationDraft();
    router.dismissTo({ pathname: '/home/[role]', params: { role: 'recipient' } });
  };

  if (!registration) return null;

  return (
    <PageFrame step={4}>
      <Text
        accessibilityRole="header"
        maxFontSizeMultiplier={1.3}
        style={[styles.heading, { marginTop: 30 * scale, fontSize: 35 * scale }]}
      >
        Location &amp; Verification
      </Text>
      <Text
        maxFontSizeMultiplier={1.3}
        style={[styles.subtitle, { marginTop: 2 * scale, fontSize: 14 * scale }]}
      >
        Set your receiving address and complete your setup.
      </Text>

      <Text style={[styles.sectionLabel, { marginTop: 20 * scale }]}>
        Delivery / Pickup Address
      </Text>
      <View
        style={[
          styles.addressRow,
          {
            marginTop: 7 * scale,
            borderColor: focused === 'address' ? colors.brand : colors.border,
          },
        ]}
      >
        <TextInput
          accessibilityLabel="Delivery or pickup address"
          value={location.address}
          onChangeText={value => updateLocation({ address: value })}
          placeholder="24/1 Temple Road, Colombo 03"
          placeholderTextColor={colors.muted}
          underlineColorAndroid="transparent"
          style={styles.addressInput}
          onFocus={() => setFocused('address')}
          onBlur={() => setFocused(null)}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Pin on Map"
          hitSlop={4}
          onPress={pinOnMap}
          style={styles.pinButton}
        >
          <Text style={styles.pinGlyph}>⌖</Text>
          <Text style={styles.pinText}>Pin on Map</Text>
        </Pressable>
      </View>

      <Text style={[styles.sectionLabel, { marginTop: 20 * scale }]}>
        Community Support Program <Text style={styles.optional}>(Optional)</Text>
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Priority need category, ${location.priorityNeedCategory || 'not selected'}`}
        accessibilityState={{ expanded: priorityOpen }}
        onPress={() => setPriorityOpen(open => !open)}
        style={[styles.priorityOption, { marginTop: 7 * scale }]}
      >
        <Text style={styles.priorityText}>
          {location.priorityNeedCategory || 'Select a priority need category'}
        </Text>
        <Text style={styles.chevron}>{priorityOpen ? '⌃' : '⌄'}</Text>
      </Pressable>
      {priorityOpen ? (
        <View style={styles.priorityOptions}>
          {PRIORITY_CATEGORIES.map(category => {
            const selected = location.priorityNeedCategory === category;
            return (
              <Pressable
                key={category}
                accessibilityRole="radio"
                accessibilityLabel={category}
                accessibilityState={{ checked: selected }}
                onPress={() => {
                  updateLocation({ priorityNeedCategory: category });
                  setPriorityOpen(false);
                }}
                style={[
                  styles.priorityOption,
                  selected && styles.selectedOption,
                  selected && { backgroundColor: colors.selected },
                ]}
              >
                <Text style={[styles.priorityText, selected && { color: colors.brand }]}>
                  {category}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      <Text style={[styles.sectionLabel, { marginTop: 17 * scale }]}>
        Upload Support Card or ID <Text style={styles.optional}>(Optional)</Text>
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          location.supportDocument
            ? `Support card selected: ${location.supportDocument.name}`
            : 'Upload support card or ID, PDF or JPG'
        }
        onPress={() => void pickSupportDocument()}
        onFocus={() => setFocused('upload')}
        onBlur={() => setFocused(null)}
        style={[
          styles.uploadCard,
        {
          marginTop: 7 * scale,
          borderColor: focused === 'upload' ? colors.brand : '#AEC8B5',
        },
        ]}
      >
        <View style={styles.uploadIcon}>
          <Text style={styles.uploadIconText}>↑</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.uploadTitle}>
            {location.supportDocument?.name ?? 'Upload Support Card or ID'}
            {!location.supportDocument ? <Text style={styles.optional}> (Optional)</Text> : null}
          </Text>
          <Text style={styles.uploadHint}>PDF, JPG</Text>
        </View>
      </Pressable>
      {uploadError ? (
        <Text accessibilityRole="alert" style={[styles.errorText, { marginTop: 5 * scale }]}>
          {uploadError}
        </Text>
      ) : null}

      <Text style={[styles.sectionLabel, { marginTop: 17 * scale }]}>
        Special Notes / Instructions
      </Text>
      <TextInput
        accessibilityLabel="Special notes or instructions"
        value={location.specialNotes}
        onChangeText={value => updateLocation({ specialNotes: value })}
        placeholder="e.g., Call upon arrival, leave at front gate, or specific dietary allergies..."
        placeholderTextColor={colors.muted}
        multiline
        textAlignVertical="top"
        maxFontSizeMultiplier={1.3}
        onFocus={() => setFocused('notes')}
        onBlur={() => setFocused(null)}
        style={[
          styles.notesInput,
          {
            marginTop: 7 * scale,
            borderColor: focused === 'notes' ? colors.brand : colors.border,
          },
        ]}
      />

      <View style={[styles.commitmentCard, { marginTop: 17 * scale }]}>
        <Text style={styles.commitmentTitle}>Recipient Commitment</Text>
        <Commitment
          label="I agree to receive food donations solely for personal, family, or shelter consumption."
          selected={location.confirmsPersonalUse}
          onPress={() =>
            updateLocation({ confirmsPersonalUse: !location.confirmsPersonalUse })
          }
          scale={scale}
        />
        <Commitment
          label="I understand delivery depends on volunteer availability."
          selected={location.confirmsVolunteerAvailability}
          onPress={() =>
            updateLocation({
              confirmsVolunteerAvailability: !location.confirmsVolunteerAvailability,
            })
          }
          scale={scale}
        />
      </View>

      {completeError ? (
        <Text
          accessibilityRole="alert"
          style={[styles.errorText, { marginTop: 8 * scale }]}
        >
          Enter your receiving address and confirm both commitments to complete registration.
        </Text>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Complete Registration"
        accessibilityState={{ disabled: false }}
        onPress={completeRegistration}
        style={({ pressed }) => [
          styles.primaryButton,
          styles.completeButton,
          {
            backgroundColor: canComplete ? colors.brand : colors.disabled,
          },
          pressed && styles.pressed,
        ]}
      >
        <Text
          style={[
            styles.primaryButtonText,
            { color: canComplete ? '#FFFFFF' : '#173D30' },
          ]}
        >
          Complete Registration
        </Text>
      </Pressable>
    </PageFrame>
  );
}

function Commitment({
  label,
  selected,
  onPress,
  scale,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  scale: number;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={[styles.commitmentRow, { marginTop: 9 * scale }]}
    >
      <View style={[styles.checkbox, selected && styles.checkboxSelected]}>
        {selected ? <Text style={styles.checkboxCheck}>✓</Text> : null}
      </View>
      <Text style={[styles.commitmentText, { fontSize: 13 * scale, lineHeight: 18 * scale }]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  scroll: { flex: 1 },
  topBar: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepBadge: {
    minHeight: 32,
    borderRadius: 18,
    backgroundColor: '#E8F1EC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBadgeText: {
    fontFamily: fontKey('Playpen Sans', 600),
    color: colors.brand,
    includeFontPadding: false,
  },
  progressRow: { height: 6, flexDirection: 'row', gap: 6 },
  progressSegment: { flex: 1, height: 6, borderRadius: 3 },
  heading: {
    fontFamily: fontKey('Playpen Sans', 700),
    lineHeight: 42,
    color: colors.heading,
    includeFontPadding: false,
  },
  subtitle: {
    fontFamily: fontKey('Playpen Sans', 400),
    lineHeight: 20,
    color: colors.body,
    includeFontPadding: false,
  },
  sectionLabel: {
    fontFamily: fontKey('Playpen Sans', 700),
    fontSize: 14,
    lineHeight: 19,
    color: colors.label,
    includeFontPadding: false,
  },
  optional: {
    fontFamily: fontKey('Playpen Sans', 400),
    color: colors.body,
  },
  optionGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  typeOption: {
    width: '48.8%',
    minHeight: 42,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  selectedOption: { borderWidth: 1.5, borderColor: colors.brand },
  typeText: {
    fontFamily: fontKey('Playpen Sans', 600),
    fontSize: 12,
    color: colors.label,
    textAlign: 'center',
    includeFontPadding: false,
  },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap' },
  supportChip: {
    minHeight: 44,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 11,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  dietChip: {
    minHeight: 44,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  householdChip: {
    minHeight: 44,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 9,
  },
  chipText: {
    fontFamily: fontKey('Playpen Sans', 600),
    fontSize: 11,
    color: colors.label,
    includeFontPadding: false,
  },
  input: {
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    paddingHorizontal: 12,
    fontFamily: fontKey('Playpen Sans', 400),
    color: colors.label,
  },
  accessCard: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#D4E5D8',
    backgroundColor: colors.pledge,
    padding: 14,
    gap: 8,
  },
  accessTitle: {
    fontFamily: fontKey('Playpen Sans', 700),
    color: colors.brand,
    fontSize: 15,
    marginBottom: 1,
  },
  accessOption: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 11,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  accessText: {
    flex: 1,
    fontFamily: fontKey('Playpen Sans', 500),
    fontSize: 12,
    lineHeight: 17,
  },
  switchTrack: {
    width: 40,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#D2D7DC',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  switchTrackSelected: { backgroundColor: colors.brand, alignItems: 'flex-end' },
  switchThumb: { width: 18, height: 18, borderRadius: 9, backgroundColor: '#FFFFFF' },
  switchThumbSelected: { alignSelf: 'flex-end' },
  primaryButton: {
    minHeight: 52,
    borderRadius: 12,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  primaryButtonText: {
    fontFamily: fontKey('Playpen Sans', 700),
    fontSize: 16,
    color: '#FFFFFF',
    includeFontPadding: false,
  },
  completeButton: { marginTop: 'auto' },
  pressed: { opacity: 0.75 },
  addressRow: {
    minHeight: 56,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    backgroundColor: colors.card,
    padding: 7,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  addressInput: {
    flex: 1,
    minHeight: 40,
    paddingHorizontal: 7,
    fontFamily: fontKey('Playpen Sans', 500),
    fontSize: 13,
    color: colors.label,
  },
  pinButton: {
    minHeight: 40,
    borderRadius: 10,
    backgroundColor: colors.selected,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    gap: 4,
  },
  pinGlyph: { fontFamily: fontKey('Playpen Sans', 700), fontSize: 16, color: colors.brand },
  pinText: { fontFamily: fontKey('Playpen Sans', 600), fontSize: 11, color: colors.brand },
  priorityOptions: { gap: 7 },
  priorityOption: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 13,
    backgroundColor: colors.card,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  priorityText: {
    flex: 1,
    fontFamily: fontKey('Playpen Sans', 400),
    fontSize: 12,
    lineHeight: 17,
    color: colors.label,
  },
  chevron: { fontSize: 20, color: colors.body, paddingLeft: 5 },
  uploadCard: {
    minHeight: 68,
    borderRadius: 13,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#AEC8B5',
    backgroundColor: '#FCFEFC',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 10,
  },
  uploadIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.selected,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadIconText: { fontFamily: fontKey('Playpen Sans', 700), color: colors.brand, fontSize: 19 },
  uploadTitle: { fontFamily: fontKey('Playpen Sans', 600), color: colors.brand, fontSize: 12 },
  uploadHint: { fontFamily: fontKey('Playpen Sans', 400), color: colors.body, fontSize: 11 },
  errorText: { fontFamily: fontKey('Playpen Sans', 400), color: colors.danger, fontSize: 12 },
  notesInput: {
    minHeight: 76,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    padding: 12,
    fontFamily: fontKey('Playpen Sans', 400),
    fontSize: 12,
    lineHeight: 18,
    color: colors.label,
  },
  commitmentCard: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#D4E5D8',
    backgroundColor: colors.pledge,
    padding: 14,
  },
  commitmentTitle: {
    fontFamily: fontKey('Playpen Sans', 700),
    fontSize: 14,
    color: colors.brand,
    marginBottom: 1,
  },
  commitmentRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 9 },
  commitmentText: {
    flex: 1,
    fontFamily: fontKey('Playpen Sans', 400),
    color: colors.label,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: '#829788',
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxSelected: { borderColor: colors.brand, backgroundColor: colors.brand },
  checkboxCheck: { color: '#FFFFFF', fontFamily: fontKey('Playpen Sans', 700), fontSize: 13 },
});
