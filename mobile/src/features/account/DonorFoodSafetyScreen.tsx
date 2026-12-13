import { ScreenBackdrop } from '@/ui/ScreenBackdrop';
import * as DocumentPicker from 'expo-document-picker';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useId, useState } from 'react';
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
import { AuthBackButton, useAuthScale } from './AuthFlow';
import {
  clearRegistrationDraft,
  getRegistrationDraft,
  saveDonorFoodSafetyDraft,
  type DonorFoodSafetyDraft,
} from './registrationDraft';

const DESIGN = {
  sideMargin: 28,
  topInset: 58,
  topBarHeight: 44,
  progressTop: 14,
  progressHeight: 6,
  progressGap: 6,
  headingTop: 22,
  headingSize: 28,
  headingLineHeight: 36,
  subtitleTop: 2,
  subtitleSize: 15,
  subtitleLineHeight: 21,
  sectionGap: 18,
  labelSize: 14,
  labelLineHeight: 19,
  uploadHeight: 72,
  instructionsHeight: 78,
  pledgePadding: 16,
  pledgeGap: 10,
  noteHeight: 60,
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
  pledge: '#EAF3EC',
  note: '#F3F5F3',
  muted: '#607067',
  inactive: '#DCE3DB',
  buttonDisabled: '#A3C2B1',
  buttonLabel: '#FFFFFF',
  error: '#B42318',
} as const;

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ACCEPTED_MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
const ACCEPTED_EXTENSIONS = ['pdf', 'jpg', 'jpeg', 'png'];
const MIME_BY_EXTENSION: Record<string, string> = {
  pdf: 'application/pdf',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
};

const EMPTY_FOOD_SAFETY: DonorFoodSafetyDraft = {
  pickupInstructions: '',
  confirmsSafeFood: false,
  confirmsAllergens: false,
};

function isAcceptedFile(name: string, mimeType?: string | null) {
  const extension = name.split('.').pop()?.toLowerCase() ?? '';
  const normalizedMimeType = mimeType?.toLowerCase();
  const extensionIsAllowed = ACCEPTED_EXTENSIONS.includes(extension);
  const mimeTypeIsAllowed =
    !normalizedMimeType ||
    normalizedMimeType === 'application/octet-stream' ||
    ACCEPTED_MIME_TYPES.includes(normalizedMimeType);
  return extensionIsAllowed && mimeTypeIsAllowed;
}

function formatFileSize(size: number) {
  return size >= 1024 * 1024
    ? `${(size / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(size / 1024))} KB`;
}

export function DonorFoodSafetyScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const scale = useAuthScale();
  const instructionsId = useId();
  const [registration] = useState(() => getRegistrationDraft());
  const [foodSafety, setFoodSafety] = useState<DonorFoodSafetyDraft>(
    registration?.role === 'donor'
      ? registration.donorFoodSafety ?? EMPTY_FOOD_SAFETY
      : EMPTY_FOOD_SAFETY,
  );
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);

  const hasDonorDraft = registration?.role === 'donor';
  const topInset = Math.max(insets.top, DESIGN.topInset * scale);
  const bottomInset = Math.max(
    DESIGN.bottomInset * scale,
    insets.bottom + 10 * scale,
  );
  const canComplete =
    hasDonorDraft &&
    foodSafety.confirmsSafeFood &&
    foodSafety.confirmsAllergens;

  useEffect(() => {
    if (!hasDonorDraft) router.replace('/account');
  }, [hasDonorDraft, router]);

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/account/donor-profile');
  };

  const updateFoodSafety = (updates: Partial<DonorFoodSafetyDraft>) => {
    const next = { ...foodSafety, ...updates };
    setFoodSafety(next);
    saveDonorFoodSafetyDraft(next);
  };

  const chooseLicense = async () => {
    setUploadError(null);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ACCEPTED_MIME_TYPES,
        copyToCacheDirectory: true,
        multiple: false,
        base64: false,
      });
      if (result.canceled) return;

      const asset = result.assets[0];
      if (!isAcceptedFile(asset.name, asset.mimeType)) {
        setUploadError('Choose a PDF, JPG, or PNG file.');
        return;
      }
      if (typeof asset.size !== 'number') {
        setUploadError('We couldn’t verify the file size. Please choose another file.');
        return;
      }
      if (asset.size === 0) {
        setUploadError('The selected file is empty. Please choose another file.');
        return;
      }
      if (asset.size > MAX_FILE_SIZE) {
        setUploadError('The file must be 5 MB or smaller.');
        return;
      }

      const extension = asset.name.split('.').pop()?.toLowerCase() ?? '';
      updateFoodSafety({
        license: {
          name: asset.name,
          mimeType: asset.mimeType ?? MIME_BY_EXTENSION[extension],
          size: asset.size,
          uri: asset.uri,
        },
      });
    } catch (error) {
      console.error('Could not open donor license picker.', error);
      setUploadError('Could not open your files. Please try again.');
    }
  };

  const removeLicense = () => {
    const { license: _license, ...withoutLicense } = foodSafety;
    setFoodSafety(withoutLicense);
    saveDonorFoodSafetyDraft(withoutLicense);
    setUploadError(null);
  };

  const completeRegistration = () => {
    if (!canComplete) return;
    saveDonorFoodSafetyDraft(foodSafety);
    clearRegistrationDraft();
    router.dismissTo({ pathname: '/home/[role]', params: { role: 'donor' } });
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
        <View
          style={[
            styles.topBar,
            { height: Math.max(DESIGN.topBarHeight * scale, 44) },
          ]}
        >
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
              Step 4 of 4
            </Text>
          </View>
        </View>

        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel="Registration progress"
          accessibilityValue={{ min: 1, max: 4, now: 4, text: 'Step 4 of 4' }}
          aria-valuemin={1}
          aria-valuemax={4}
          aria-valuenow={4}
          aria-valuetext="Step 4 of 4"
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
                  backgroundColor: step < 4 ? colors.brand : colors.inactive,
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
          Food Safety &amp; Verification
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
          Help us keep community meal sharing safe
        </Text>

        <View style={{ marginTop: DESIGN.sectionGap * scale }}>
          <View style={styles.uploadHeader}>
            <Text
              style={[
                styles.label,
                {
                  fontSize: DESIGN.labelSize * scale,
                  lineHeight: DESIGN.labelLineHeight * scale,
                  flex: 1,
                },
              ]}
            >
              Business Registration / Food License
            </Text>
            <Text
              style={[
                styles.optional,
                { fontSize: 12 * scale, marginLeft: 8 * scale },
              ]}
            >
              Optional
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              foodSafety.license
                ? 'Replace License or ID'
                : 'Upload License or ID'
            }
            accessibilityHint="Optional. Choose a PDF, JPG, or PNG file up to 5 megabytes."
            onPress={chooseLicense}
            onFocus={() => setFocused('upload')}
            onBlur={() => setFocused(null)}
            style={({ pressed }) => [
              styles.uploadButton,
              {
                minHeight: DESIGN.uploadHeight * scale,
                marginTop: 8 * scale,
                borderRadius: 12 * scale,
                borderColor: focused === 'upload' ? colors.brand : '#9DBCAA',
                backgroundColor: '#F7FAF7',
              },
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.uploadTitle, { fontSize: 14 * scale }]}>
              {foodSafety.license ? 'Replace License or ID' : 'Upload License or ID'}
            </Text>
            <Text style={[styles.uploadCaption, { fontSize: 11 * scale }]}>
              PDF, JPG, PNG · Max 5 MB
            </Text>
          </Pressable>

          {foodSafety.license ? (
            <View
              style={[
                styles.fileRow,
                { marginTop: 8 * scale, borderRadius: 10 * scale },
              ]}
            >
              <View style={styles.fileCopy}>
                <Text
                  numberOfLines={1}
                  style={[styles.fileName, { fontSize: 12 * scale }]}
                >
                  {foodSafety.license.name}
                </Text>
                <Text style={[styles.fileSize, { fontSize: 11 * scale }]}>
                  {formatFileSize(foodSafety.license.size)}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Remove selected file"
                hitSlop={4}
                onPress={removeLicense}
                style={({ pressed }) => [
                  styles.removeFile,
                  {
                    width: Math.max(44 * scale, 44),
                    height: Math.max(44 * scale, 44),
                  },
                  pressed && styles.pressed,
                ]}
              >
                <Text style={[styles.removeFileText, { fontSize: 20 * scale }]}>
                  ×
                </Text>
              </Pressable>
            </View>
          ) : null}
          {uploadError ? (
            <Text
              accessibilityLiveRegion="polite"
              style={[styles.error, { fontSize: 12 * scale, marginTop: 5 * scale }]}
            >
              {uploadError}
            </Text>
          ) : null}
        </View>

        <View style={{ marginTop: DESIGN.sectionGap * scale }}>
          <Text
            nativeID={instructionsId}
            style={[styles.label, { fontSize: DESIGN.labelSize * scale }]}
          >
            Special Pickup Instructions
          </Text>
          <TextInput
            accessibilityLabel="Special pickup instructions"
            accessibilityLabelledBy={instructionsId}
            maxFontSizeMultiplier={1.3}
            multiline
            onChangeText={value =>
              updateFoodSafety({ pickupInstructions: value })
            }
            onFocus={() => setFocused('instructions')}
            onBlur={() => setFocused(null)}
            placeholder="e.g., Ring the bell at the side entrance or ask for the shift manager."
            placeholderTextColor={colors.body}
            style={[
              styles.instructions,
              {
                minHeight: DESIGN.instructionsHeight * scale,
                marginTop: 8 * scale,
                borderRadius: 11 * scale,
                padding: 13 * scale,
                fontSize: 13 * scale,
                borderColor:
                  focused === 'instructions' ? colors.brand : colors.border,
              },
            ]}
            textAlignVertical="top"
            value={foodSafety.pickupInstructions}
          />
        </View>

        <View
          style={[
            styles.pledgeCard,
            {
              marginTop: DESIGN.sectionGap * scale,
              padding: DESIGN.pledgePadding * scale,
              borderRadius: 14 * scale,
              gap: DESIGN.pledgeGap * scale,
            },
          ]}
        >
          <Text
            accessibilityRole="header"
            style={[styles.pledgeHeading, { fontSize: 15 * scale }]}
          >
            Food Safety Pledge
          </Text>
          <Pressable
            accessibilityRole="checkbox"
            accessibilityLabel="I confirm all donated food is fresh, uncontaminated, properly packaged, and safe for consumption."
            accessibilityState={{ checked: foodSafety.confirmsSafeFood }}
            aria-checked={foodSafety.confirmsSafeFood}
            onPress={() =>
              updateFoodSafety({
                confirmsSafeFood: !foodSafety.confirmsSafeFood,
              })
            }
            style={({ pressed }) => [
              styles.pledgeRow,
              { minHeight: 44 },
              pressed && styles.pressed,
            ]}
          >
            <View
              accessible={false}
              style={[
                styles.checkbox,
                { width: 19 * scale, height: 19 * scale },
                foodSafety.confirmsSafeFood && styles.checkboxChecked,
              ]}
            >
              {foodSafety.confirmsSafeFood ? (
                <Text style={[styles.checkboxMark, { fontSize: 13 * scale }]}>
                  ✓
                </Text>
              ) : null}
            </View>
            <Text
              maxFontSizeMultiplier={1.2}
              style={[styles.pledgeText, { fontSize: 12 * scale, lineHeight: 18 * scale }]}
            >
              I confirm all donated food is fresh, uncontaminated, properly
              packaged, and safe for consumption.
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="checkbox"
            accessibilityLabel="I agree to accurately list allergen details when donating."
            accessibilityState={{ checked: foodSafety.confirmsAllergens }}
            aria-checked={foodSafety.confirmsAllergens}
            onPress={() =>
              updateFoodSafety({
                confirmsAllergens: !foodSafety.confirmsAllergens,
              })
            }
            style={({ pressed }) => [
              styles.pledgeRow,
              { minHeight: 44 },
              pressed && styles.pressed,
            ]}
          >
            <View
              accessible={false}
              style={[
                styles.checkbox,
                { width: 19 * scale, height: 19 * scale },
                foodSafety.confirmsAllergens && styles.checkboxChecked,
              ]}
            >
              {foodSafety.confirmsAllergens ? (
                <Text style={[styles.checkboxMark, { fontSize: 13 * scale }]}>
                  ✓
                </Text>
              ) : null}
            </View>
            <Text
              maxFontSizeMultiplier={1.2}
              style={[styles.pledgeText, { fontSize: 12 * scale, lineHeight: 18 * scale }]}
            >
              I agree to accurately list allergen details when donating.
            </Text>
          </Pressable>
        </View>

        <View
          accessibilityRole="text"
          style={[
            styles.volunteerNote,
            {
              minHeight: DESIGN.noteHeight * scale,
              marginTop: DESIGN.sectionGap * scale,
              borderRadius: 12 * scale,
              paddingHorizontal: 13 * scale,
              paddingVertical: 10 * scale,
            },
          ]}
        >
          <Text
            maxFontSizeMultiplier={1.2}
            style={[styles.noteText, { fontSize: 12 * scale, lineHeight: 17 * scale }]}
          >
            Volunteers will transport your surplus within{' '}
            <Text style={styles.noteEmphasis}>30 minutes</Text> of pickup.
          </Text>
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
          accessibilityLabel="Complete Registration"
          accessibilityState={{ disabled: !canComplete }}
          disabled={!canComplete}
          onPress={completeRegistration}
          style={({ pressed }) => [
            styles.primaryButton,
            {
              minHeight: DESIGN.buttonHeight * scale,
              borderRadius: DESIGN.buttonRadius * scale,
              backgroundColor: canComplete
                ? colors.brand
                : colors.buttonDisabled,
            },
            Platform.OS === 'web' && styles.webTarget,
            pressed && canComplete && styles.pressed,
          ]}
        >
          <Text
            style={[
              styles.buttonText,
              {
                fontSize: 15 * scale,
                color: canComplete ? colors.buttonLabel : colors.heading,
              },
            ]}
          >
            Complete Registration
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
  uploadHeader: {
    minHeight: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    fontFamily: fontKey('Playpen Sans', 600),
    color: colors.heading,
    includeFontPadding: false,
  },
  optional: {
    color: colors.body,
    fontFamily: fontKey('Playpen Sans', 400),
    includeFontPadding: false,
  },
  uploadButton: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  uploadTitle: {
    color: colors.label,
    fontFamily: fontKey('Playpen Sans', 600),
    includeFontPadding: false,
  },
  uploadCaption: {
    marginTop: 2,
    color: colors.body,
    fontFamily: fontKey('Playpen Sans', 400),
    includeFontPadding: false,
  },
  fileRow: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 12,
    backgroundColor: colors.selected,
  },
  fileCopy: { flex: 1, minWidth: 0 },
  fileName: {
    color: colors.heading,
    fontFamily: fontKey('Playpen Sans', 500),
  },
  fileSize: {
    marginTop: 1,
    color: colors.body,
    fontFamily: fontKey('Playpen Sans', 400),
  },
  removeFile: { alignItems: 'center', justifyContent: 'center' },
  removeFileText: { color: colors.body },
  error: {
    color: colors.error,
    fontFamily: fontKey('Playpen Sans', 400),
  },
  instructions: {
    borderWidth: 1,
    backgroundColor: colors.card,
    color: colors.heading,
    fontFamily: fontKey('Playpen Sans', 400),
    lineHeight: 18,
    includeFontPadding: false,
  },
  pledgeCard: { backgroundColor: colors.pledge },
  pledgeHeading: {
    color: colors.heading,
    fontFamily: fontKey('Playpen Sans', 700),
    includeFontPadding: false,
  },
  pledgeRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 9 },
  checkbox: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
    borderWidth: 1,
    borderColor: colors.label,
    borderRadius: 4,
    backgroundColor: colors.card,
  },
  checkboxChecked: {
    borderColor: colors.brand,
    backgroundColor: colors.brand,
  },
  checkboxMark: {
    color: colors.card,
    fontFamily: fontKey('Playpen Sans', 700),
    lineHeight: 16,
  },
  pledgeText: {
    flex: 1,
    color: colors.heading,
    fontFamily: fontKey('Playpen Sans', 400),
    includeFontPadding: false,
  },
  volunteerNote: {
    justifyContent: 'center',
    backgroundColor: colors.note,
  },
  noteText: {
    color: colors.body,
    fontFamily: fontKey('Playpen Sans', 400),
    includeFontPadding: false,
  },
  noteEmphasis: {
    color: colors.heading,
    fontFamily: fontKey('Playpen Sans', 600),
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
  primaryButton: { alignItems: 'center', justifyContent: 'center' },
  buttonText: {
    color: colors.buttonLabel,
    fontFamily: fontKey('Playpen Sans', 600),
    includeFontPadding: false,
  },
  webTarget: { cursor: 'pointer' },
  pressed: { opacity: 0.72 },
});
