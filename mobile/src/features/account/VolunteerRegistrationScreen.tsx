import { ScreenBackdrop } from '@/ui/ScreenBackdrop';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as DocumentPicker from 'expo-document-picker';
import { useRef, useState } from 'react';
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
import { AuthBackButton, authWeb, useAuthScale } from './AuthFlow';
import {
  getRegistrationDraft,
  getVolunteerRegistrationDraft,
  clearRegistrationDraft,
  saveVolunteerRegistrationDraft,
  type PreferredShift,
  type VehicleType,
  type VolunteerRegistrationDraft,
} from './registrationDraft';

const colors = {
  background: '#FBF9F6',
  heading: '#192E24',
  body: '#526257',
  label: '#192E24',
  muted: '#667085',
  border: '#D8E1D5',
  field: '#FFFFFF',
  brand: '#1B5E3A',
  selected: '#F1F7F2',
  progressInactive: '#DCE3DB',
  buttonDisabled: '#A3C2B1',
  buttonDisabledLabel: '#173D30',
  buttonLabel: '#FFFFFF',
  danger: '#B42318',
};

const VEHICLES: Array<{ id: VehicleType; title: string; subtitle: string; symbol: string }> = [
  { id: 'motorbike', title: 'Motorbike', subtitle: 'Scooter', symbol: 'MB' },
  { id: 'bicycle', title: 'Bicycle', subtitle: 'E-Bike', symbol: 'BE' },
  { id: 'car', title: 'Car', subtitle: 'Sedan', symbol: 'CS' },
  { id: 'van', title: 'Van', subtitle: 'Mini Van', symbol: 'VN' },
];

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function isMotorized(vehicle: VehicleType | null) {
  return vehicle === 'motorbike' || vehicle === 'car' || vehicle === 'van';
}

export function VolunteerDetailsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const scale = useAuthScale();
  const saved = getVolunteerRegistrationDraft();
  const account = getRegistrationDraft();
  const [vehicle, setVehicle] = useState<VehicleType | null>(saved.vehicle);
  const [radius, setRadius] = useState(saved.operatingRadius);
  const [days, setDays] = useState<string[]>(saved.availableDays);
  const [shift, setShift] = useState<PreferredShift | null>(saved.preferredShift);
  const [customStart, setCustomStart] = useState(saved.customShiftStart);
  const [customEnd, setCustomEnd] = useState(saved.customShiftEnd);
  const [focused, setFocused] = useState<string | null>(null);

  const topInset = Math.max(insets.top, 58 * scale);
  const bottomInset = Math.max(24 * scale, insets.bottom + 10 * scale);
  const customValid = shift !== 'custom' || (customStart.trim() && customEnd.trim());
  const canContinue =
    vehicle !== null &&
    days.length > 0 &&
    shift !== null &&
    Boolean(customValid);

  const persist = () =>
    saveVolunteerRegistrationDraft({
      ...saved,
      vehicle,
      operatingRadius: radius,
      availableDays: days,
      preferredShift: shift,
      customShiftStart: customStart,
      customShiftEnd: customEnd,
    });

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/email-auth');
  };

  const continueToSafety = () => {
    if (!canContinue) return;
    persist();
    router.push('/account/volunteer-safety');
  };

  const focusProps = (key: string) => ({
    onFocus: () => setFocused(key),
    onBlur: () => setFocused(current => (current === key ? null : current)),
  });

  if (account?.role !== 'volunteer') return null;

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
            <Text style={[styles.stepLabel, { fontSize: 12 * scale }]}>Step 3 of 4</Text>
          </View>
        </View>

        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel="Registration progress"
          accessibilityValue={{ min: 1, max: 4, now: 3, text: 'Step 3 of 4' }}
          style={[styles.progressRow, { marginTop: 14 * scale }]}
        >
          {[0, 1, 2, 3].map(step => (
            <View
              key={step}
              style={[
                styles.progressSegment,
                { backgroundColor: step < 3 ? colors.brand : colors.progressInactive },
              ]}
            />
          ))}
        </View>

        <Text
          accessibilityRole="header"
          maxFontSizeMultiplier={1.3}
          style={[styles.heading, { marginTop: 36 * scale, fontSize: 35 * scale }]}
        >
          Volunteer Details
        </Text>
        <Text
          maxFontSizeMultiplier={1.3}
          style={[styles.subtitle, { marginTop: 7 * scale, fontSize: 15 * scale }]}
        >
          Set up your transport and rescue availability
        </Text>

        <Text style={[styles.sectionLabel, { marginTop: 26 * scale }]}>Vehicle Type</Text>
        <View style={[styles.vehicleRow, { marginTop: 10 * scale }]}>
          {VEHICLES.map(option => {
            const selected = vehicle === option.id;
            return (
              <Pressable
                key={option.id}
                accessibilityRole="radio"
                accessibilityLabel={`${option.title} ${option.subtitle}`}
                accessibilityState={{ checked: selected }}
                onPress={() => setVehicle(option.id)}
                onFocus={() => setFocused(option.id)}
                onBlur={() => setFocused(current => (current === option.id ? null : current))}
                style={({ pressed }) => [
                  styles.vehicleCard,
                  {
                    width: 102 * scale,
                    height: 112 * scale,
                    borderColor:
                      selected || focused === option.id
                        ? colors.brand
                        : colors.border,
                    backgroundColor: selected ? '#F6FAF6' : colors.field,
                  },
                  Platform.OS === 'web' && authWeb.target,
                  pressed && styles.pressed,
                ]}
              >
                <View style={[styles.vehicleRadio, selected && styles.vehicleRadioSelected]} />
                <View style={styles.vehicleSymbol}>
                  <Text style={styles.vehicleSymbolText}>{option.symbol}</Text>
                </View>
                <Text style={[styles.vehicleTitle, { fontSize: 14 * scale }]}>
                  {option.title}{'\n'}{option.subtitle}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.sectionLabel, { marginTop: 24 * scale }]}>Operating Radius</Text>
        <View style={[styles.radiusCard, { marginTop: 10 * scale }]}>
          <View style={styles.radiusHeader}>
            <Text style={styles.radiusLocation}>Colombo 3</Text>
            <Text style={[styles.radiusValue, { color: colors.brand }]}>{radius} km</Text>
          </View>
          <View style={styles.sliderTrack}>
            <View style={[styles.sliderFill, { width: `${Math.min(100, radius * 5)}%` }]} />
            <View
              accessibilityRole="adjustable"
              accessibilityLabel="Operating radius"
              accessibilityValue={{ text: `${radius} km` }}
              style={[styles.sliderThumb, { left: `${Math.min(94, radius * 5)}%` }]}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Decrease operating radius"
                hitSlop={8}
                onPress={() => setRadius(current => Math.max(1, current - 1))}
                style={styles.sliderHiddenButton}
              />
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Increase operating radius"
              onPress={() => setRadius(current => Math.min(20, current + 1))}
              style={StyleSheet.absoluteFill}
            />
          </View>
        </View>

        <Text style={[styles.sectionLabel, { marginTop: 24 * scale }]}>Available Days</Text>
        <View style={[styles.daysRow, { marginTop: 10 * scale }]}>
          {DAYS.map(day => {
            const selected = days.includes(day);
            return (
              <Pressable
                key={day}
                accessibilityRole="checkbox"
                accessibilityLabel={day}
                accessibilityState={{ checked: selected }}
                onPress={() =>
                  setDays(current =>
                    selected ? current.filter(value => value !== day) : [...current, day],
                  )
                }
                style={({ pressed }) => [
                  styles.dayChip,
                  {
                    width: 48 * scale,
                    height: 48 * scale,
                    borderRadius: 24 * scale,
                    backgroundColor: selected ? colors.brand : colors.field,
                    borderColor: selected ? colors.brand : colors.border,
                  },
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  maxFontSizeMultiplier={1.3}
                  style={[
                    styles.dayText,
                    { color: selected ? '#FFFFFF' : colors.label, fontSize: 13 * scale },
                  ]}
                >
                  {day}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.sectionLabel, { marginTop: 24 * scale }]}>Preferred Shifts</Text>
        <View style={[styles.shiftRow, { marginTop: 10 * scale }]}>
          {([
            ['evening', 'Evening (5 PM – 9 PM)'],
            ['late-night', 'Late Night (9 PM – Midnight)'],
          ] as const).map(([id, label]) => (
            <Pressable
              key={id}
              accessibilityRole="radio"
              accessibilityLabel={label}
              accessibilityState={{ checked: shift === id }}
              onPress={() => setShift(id)}
              style={[
                styles.shiftChip,
                shift === id && styles.shiftChipSelected,
              ]}
            >
              {shift === id ? <Text style={styles.checkMark}>✓</Text> : null}
              <Text
                maxFontSizeMultiplier={1.3}
                style={[
                  styles.shiftText,
                  shift === id && { color: colors.brand },
                ]}
              >
                {label}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={[styles.customRow, { marginTop: 10 * scale }]}>
          <Pressable
            accessibilityRole="radio"
            accessibilityLabel="Custom shift"
            accessibilityState={{ checked: shift === 'custom' }}
            onPress={() => setShift('custom')}
            style={[styles.customButton, shift === 'custom' && styles.shiftChipSelected]}
          >
            {shift === 'custom' ? <Text style={styles.checkMark}>✓</Text> : null}
            <Text style={[styles.shiftText, shift === 'custom' && { color: colors.brand }]}>
              Custom
            </Text>
          </Pressable>
          <Text style={[styles.customHint, { fontSize: 12 * scale }]}>
            You can change these times later.
          </Text>
        </View>

        {shift === 'custom' ? (
          <View style={styles.customInputs}>
            <TextInput
              accessibilityLabel="Custom shift start time"
              placeholder="Start time"
              placeholderTextColor={colors.muted}
              value={customStart}
              onChangeText={setCustomStart}
              underlineColorAndroid="transparent"
              style={styles.timeInput}
              {...focusProps('customStart')}
            />
            <TextInput
              accessibilityLabel="Custom shift end time"
              placeholder="End time"
              placeholderTextColor={colors.muted}
              value={customEnd}
              onChangeText={setCustomEnd}
              underlineColorAndroid="transparent"
              style={styles.timeInput}
              {...focusProps('customEnd')}
            />
          </View>
        ) : null}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Continue"
          accessibilityState={{ disabled: !canContinue }}
          disabled={!canContinue}
          onPress={continueToSafety}
          style={({ pressed }) => [
            styles.continueButton,
            {
              backgroundColor: canContinue ? colors.brand : colors.buttonDisabled,
              marginTop: 44 * scale,
            },
            Platform.OS === 'web' && authWeb.target,
            pressed && canContinue && styles.pressed,
          ]}
        >
          <Text
            maxFontSizeMultiplier={1.3}
            style={[
              styles.continueLabel,
              {
                color: canContinue ? colors.buttonLabel : colors.buttonDisabledLabel,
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

export function VolunteerSafetyScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const scale = useAuthScale();
  const saved = getVolunteerRegistrationDraft();
  const account = getRegistrationDraft();
  const nicInput = useRef<TextInputInstance | null>(null);
  const emergencyInput = useRef<TextInputInstance | null>(null);
  const [nic, setNic] = useState(saved.nicOrPassport);
  const [emergencyMobile, setEmergencyMobile] = useState(saved.emergencyMobile);
  const [relation, setRelation] = useState(saved.emergencyRelation);
  const [frontName, setFrontName] = useState(saved.licenseFrontName);
  const [backName, setBackName] = useState(saved.licenseBackName);
  const [safePledge, setSafePledge] = useState(saved.pledgeSafeDelivery);
  const [vehiclePledge, setVehiclePledge] = useState(saved.pledgeResponsibleVehicle);
  const [focused, setFocused] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const topInset = Math.max(insets.top, 58 * scale);
  const bottomInset = Math.max(24 * scale, insets.bottom + 10 * scale);
  const motorized = isMotorized(saved.vehicle);
  const identityValid = nic.trim().length >= 6;
  const mobileValid = /^(?:0?7\d{8}|\+947\d{8})$/.test(emergencyMobile.replace(/[^\d+]/g, ''));
  const licensesValid = !motorized || (frontName !== null && backName !== null);
  const canComplete =
    identityValid &&
    mobileValid &&
    relation.trim().length > 0 &&
    licensesValid &&
    safePledge &&
    (motorized ? vehiclePledge : true);

  const persist = () =>
    saveVolunteerRegistrationDraft({
      ...saved,
      nicOrPassport: nic.trim(),
      emergencyMobile: emergencyMobile.trim(),
      emergencyRelation: relation,
      licenseFrontName: frontName,
      licenseBackName: backName,
      pledgeSafeDelivery: safePledge,
      pledgeResponsibleVehicle: vehiclePledge,
    });

  const goBack = () => {
    persist();
    if (router.canGoBack()) router.back();
    else router.replace('/account/volunteer-details');
  };

  const complete = () => {
    if (!canComplete) return;
    persist();
    clearRegistrationDraft();
    router.dismissTo({ pathname: '/home/[role]', params: { role: 'volunteer' } });
  };

  const pickLicense = async (side: 'front' | 'back') => {
    setUploadError(null);
    const result = await DocumentPicker.getDocumentAsync({
      type: ['application/pdf', 'image/jpeg', 'image/png'],
      copyToCacheDirectory: true,
      multiple: false,
    });
    if (result.canceled) return;
    const asset = result.assets[0];
    if (asset.size && asset.size > 5 * 1024 * 1024) {
      setUploadError('Choose a PDF, JPG, or PNG file smaller than 5 MB.');
      return;
    }
    if (side === 'front') setFrontName(asset.name);
    else setBackName(asset.name);
  };

  if (account?.role !== 'volunteer') return null;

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
            <Text style={[styles.stepLabel, { fontSize: 12 * scale }]}>Step 4 of 4</Text>
          </View>
        </View>

        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel="Registration progress"
          accessibilityValue={{ min: 1, max: 4, now: 4, text: 'Step 4 of 4' }}
          style={[styles.progressRow, { marginTop: 14 * scale }]}
        >
          {[0, 1, 2, 3].map(step => (
            <View
              key={step}
              style={[styles.progressSegment, { backgroundColor: colors.brand }]}
            />
          ))}
        </View>

        <Text
          accessibilityRole="header"
          maxFontSizeMultiplier={1.3}
          style={[styles.heading, { marginTop: 36 * scale, fontSize: 35 * scale }]}
        >
          Verification & Safety
        </Text>
        <Text
          maxFontSizeMultiplier={1.3}
          style={[styles.subtitle, { marginTop: 7 * scale, fontSize: 15 * scale }]}
        >
          Complete identity check for trusted rescue runs.
        </Text>

        <Text style={[styles.sectionLabel, { marginTop: 24 * scale }]}>
          National Identity (NIC) / Passport Number
        </Text>
        <TextInput
          ref={nicInput}
          accessibilityLabel="National Identity or Passport Number"
          value={nic}
          onChangeText={setNic}
          onSubmitEditing={() => emergencyInput.current?.focus()}
          underlineColorAndroid="transparent"
          placeholder="e.g., 19951234567 or 951234567V"
          placeholderTextColor={colors.muted}
          autoCapitalize="characters"
          style={[styles.textInput, { marginTop: 8 * scale }]}
        />

        {motorized ? (
          <>
            <Text style={[styles.sectionLabel, { marginTop: 22 * scale }]}>
              Driver&apos;s License Upload (Required)
            </Text>
            {([
              ['front', 'Upload License Front', frontName],
              ['back', 'Upload License Back', backName],
            ] as const).map(([side, label, name]) => (
              <Pressable
                key={side}
                accessibilityRole="button"
                accessibilityLabel={name ? `${label}: ${name}` : label}
                onPress={() => void pickLicense(side)}
                onFocus={() => setFocused(`license-${side}`)}
                onBlur={() => setFocused(current => (current === `license-${side}` ? null : current))}
                style={({ pressed }) => [
                  styles.uploadCard,
                  {
                    marginTop: 8 * scale,
                    borderColor:
                      focused === `license-${side}` ? colors.brand : '#AAB6AC',
                  },
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.uploadIcon}>
                  <Text style={styles.uploadIconText}>+</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.uploadTitle}>{name ?? label}</Text>
                  <Text style={styles.uploadHint}>PDF, JPG, or PNG · Max 5MB</Text>
                </View>
              </Pressable>
            ))}
            {uploadError ? (
              <Text accessibilityRole="alert" style={[styles.errorText, { marginTop: 6 * scale }]}>
                {uploadError}
              </Text>
            ) : null}
          </>
        ) : null}

        <Text style={[styles.sectionLabel, { marginTop: 22 * scale }]}>Emergency Contact</Text>
        <View style={[styles.emergencyRow, { marginTop: 8 * scale }]}>
          <View style={styles.countryCode}>
            <Text style={styles.countryFlag}>LK</Text>
            <Text style={styles.countryText}>+94</Text>
          </View>
          <TextInput
            ref={emergencyInput}
            accessibilityLabel="Emergency contact mobile number"
            value={emergencyMobile}
            onChangeText={setEmergencyMobile}
            placeholder="Emergency Contact Mobile (e.g., 77 12...)"
            placeholderTextColor={colors.muted}
            keyboardType="phone-pad"
            underlineColorAndroid="transparent"
            style={styles.emergencyInput}
          />
        </View>

        <View style={[styles.relationPicker, { marginTop: 12 * scale }]}>
          {(['Spouse / Partner', 'Parent', 'Relative'] as const).map(option => (
            <Pressable
              key={option}
              accessibilityRole="radio"
              accessibilityLabel={`Relation: ${option}`}
              accessibilityState={{ checked: relation === option }}
              onPress={() => setRelation(option)}
              style={[
                styles.relationOption,
                relation === option && styles.relationOptionSelected,
              ]}
            >
              <Text style={[styles.relationText, relation === option && { color: colors.brand }]}>
                {option}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={[styles.pledgeCard, { marginTop: 16 * scale }]}>
          <Text style={styles.pledgeTitle}>Volunteer Safety Pledge</Text>
          <Pressable
            accessibilityRole="checkbox"
            accessibilityLabel="I agree to handle food donations safely and deliver within 45 minutes"
            accessibilityState={{ checked: safePledge }}
            onPress={() => setSafePledge(value => !value)}
            style={styles.pledgeRow}
          >
            <View style={[styles.checkbox, safePledge && styles.checkboxSelected]}>
              {safePledge ? <Text style={styles.checkboxText}>✓</Text> : null}
            </View>
            <Text style={styles.pledgeText}>
              I agree to handle food donations safely and deliver within 45 mins.
            </Text>
          </Pressable>
          {motorized ? (
            <Pressable
              accessibilityRole="checkbox"
              accessibilityLabel="I confirm I have a valid license and operate vehicles responsibly"
              accessibilityState={{ checked: vehiclePledge }}
              onPress={() => setVehiclePledge(value => !value)}
              style={[styles.pledgeRow, { marginTop: 12 * scale }]}
            >
              <View style={[styles.checkbox, vehiclePledge && styles.checkboxSelected]}>
                {vehiclePledge ? <Text style={styles.checkboxText}>✓</Text> : null}
              </View>
              <Text style={styles.pledgeText}>
                I confirm I have a valid license &amp; operate vehicles responsibly.
              </Text>
            </Pressable>
          ) : null}
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Complete Registration"
          accessibilityState={{ disabled: !canComplete }}
          disabled={!canComplete}
          onPress={complete}
          style={({ pressed }) => [
            styles.continueButton,
            {
              backgroundColor: canComplete ? colors.brand : colors.buttonDisabled,
              marginTop: 34 * scale,
            },
            pressed && canComplete && styles.pressed,
          ]}
        >
          <Text
            maxFontSizeMultiplier={1.3}
            style={[
              styles.continueLabel,
              { color: canComplete ? colors.buttonLabel : colors.buttonDisabledLabel },
            ]}
          >
            Complete Registration
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  scroll: { flex: 1 },
  topBar: { height: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  stepBadge: { minHeight: 32, borderRadius: 18, backgroundColor: '#E8F1EC', alignItems: 'center', justifyContent: 'center' },
  stepLabel: { fontFamily: fontKey('Playpen Sans', 600), color: colors.brand, includeFontPadding: false },
  progressRow: { height: 6, flexDirection: 'row', gap: 6 },
  progressSegment: { flex: 1, height: 6, borderRadius: 3 },
  heading: { fontFamily: fontKey('Playpen Sans', 700), lineHeight: 44, color: colors.heading, includeFontPadding: false },
  subtitle: { fontFamily: fontKey('Playpen Sans', 400), lineHeight: 22, color: colors.body, includeFontPadding: false },
  sectionLabel: { fontFamily: fontKey('Playpen Sans', 700), fontSize: 15, lineHeight: 20, color: colors.label, includeFontPadding: false },
  vehicleRow: { flexDirection: 'row', gap: 10 },
  vehicleCard: { position: 'relative', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderRadius: 16, paddingHorizontal: 6 },
  vehicleRadio: { position: 'absolute', top: 8, right: 8, width: 16, height: 16, borderRadius: 8, borderWidth: 1.5, borderColor: '#B7C3B9', backgroundColor: '#FFFFFF' },
  vehicleRadioSelected: { borderColor: colors.brand, backgroundColor: colors.brand },
  vehicleSymbol: { width: 50, height: 32, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#8FA19A', borderRadius: 10, marginBottom: 4 },
  vehicleSymbolText: { fontFamily: fontKey('Playpen Sans', 700), fontSize: 11, color: colors.label },
  vehicleTitle: { fontFamily: fontKey('Playpen Sans', 700), lineHeight: 17, color: colors.label, textAlign: 'center', includeFontPadding: false },
  radiusCard: { height: 74, borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.field, paddingHorizontal: 16, paddingVertical: 11 },
  radiusHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  radiusLocation: { fontFamily: fontKey('Playpen Sans', 600), fontSize: 14, color: colors.label },
  radiusValue: { fontFamily: fontKey('Playpen Sans', 700), fontSize: 13 },
  sliderTrack: { height: 16, marginTop: 10, borderRadius: 8, backgroundColor: '#F0F1EE', justifyContent: 'center' },
  sliderFill: { position: 'absolute', left: 0, height: 5, borderRadius: 3, backgroundColor: colors.brand },
  sliderThumb: { position: 'absolute', width: 16, height: 16, marginLeft: -8, borderRadius: 8, borderWidth: 2, borderColor: colors.brand, backgroundColor: '#FFFFFF' },
  sliderHiddenButton: { width: 44, height: 44, marginTop: -14, marginLeft: -14 },
  daysRow: { flexDirection: 'row', justifyContent: 'space-between' },
  dayChip: { alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  dayText: { fontFamily: fontKey('Playpen Sans', 600), includeFontPadding: false },
  shiftRow: { flexDirection: 'row', gap: 8 },
  shiftChip: { flex: 1, minHeight: 48, borderRadius: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.field, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', paddingHorizontal: 8 },
  shiftChipSelected: { borderWidth: 2, borderColor: colors.brand, backgroundColor: '#F5F8F3' },
  shiftText: { fontFamily: fontKey('Playpen Sans', 600), fontSize: 12, color: colors.label, textAlign: 'center' },
  checkMark: { marginRight: 6, color: colors.brand, fontSize: 16, fontFamily: fontKey('Playpen Sans', 700) },
  customRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  customButton: { minHeight: 44, minWidth: 86, borderRadius: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.field, alignItems: 'center', justifyContent: 'center', flexDirection: 'row' },
  customHint: { flex: 1, fontFamily: fontKey('Playpen Sans', 400), color: colors.body },
  customInputs: { flexDirection: 'row', gap: 10, marginTop: 10 },
  timeInput: { flex: 1, height: 48, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.field, paddingHorizontal: 12, fontFamily: fontKey('Playpen Sans', 400) },
  continueButton: { height: 58, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  continueLabel: { fontFamily: fontKey('Playpen Sans', 700), fontSize: 16, includeFontPadding: false },
  pressed: { opacity: 0.75 },
  textInput: { height: 52, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.field, paddingHorizontal: 14, fontFamily: fontKey('Playpen Sans', 400), color: colors.label, fontSize: 14 },
  uploadCard: { minHeight: 68, borderRadius: 12, borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#AAB6AC', backgroundColor: '#FFFFFF', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 10 },
  uploadIcon: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#EEF4F0', alignItems: 'center', justifyContent: 'center' },
  uploadIconText: { fontFamily: fontKey('Playpen Sans', 700), color: colors.brand, fontSize: 20 },
  uploadTitle: { fontFamily: fontKey('Playpen Sans', 600), color: colors.brand, fontSize: 13 },
  uploadHint: { marginTop: 2, fontFamily: fontKey('Playpen Sans', 400), color: colors.body, fontSize: 11 },
  errorText: { fontFamily: fontKey('Playpen Sans', 400), color: colors.danger, fontSize: 12 },
  emergencyRow: { height: 52, flexDirection: 'row', gap: 8 },
  countryCode: { width: 88, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.field, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 },
  countryFlag: { fontFamily: fontKey('Playpen Sans', 700), fontSize: 10, color: colors.brand },
  countryText: { fontFamily: fontKey('Playpen Sans', 600), fontSize: 13, color: colors.label },
  emergencyInput: { flex: 1, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.field, paddingHorizontal: 12, fontFamily: fontKey('Playpen Sans', 400), fontSize: 13, color: colors.label },
  relationPicker: { minHeight: 44, flexDirection: 'row', gap: 8 },
  relationOption: { flex: 1, minHeight: 44, borderRadius: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.field, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  relationOptionSelected: { borderWidth: 2, borderColor: colors.brand, backgroundColor: '#F5F8F3' },
  relationText: { fontFamily: fontKey('Playpen Sans', 600), fontSize: 11, color: colors.label, textAlign: 'center' },
  pledgeCard: { borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: '#F8F8F5', padding: 14 },
  pledgeTitle: { fontFamily: fontKey('Playpen Sans', 700), fontSize: 14, color: colors.label, marginBottom: 10 },
  pledgeRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  checkbox: { width: 20, height: 20, borderRadius: 5, borderWidth: 1.5, borderColor: '#829788', backgroundColor: colors.field, alignItems: 'center', justifyContent: 'center' },
  checkboxSelected: { borderColor: colors.brand, backgroundColor: colors.brand },
  checkboxText: { color: '#FFFFFF', fontSize: 13, fontFamily: fontKey('Playpen Sans', 700) },
  pledgeText: { flex: 1, fontFamily: fontKey('Playpen Sans', 400), fontSize: 13, lineHeight: 19, color: colors.label },
});
