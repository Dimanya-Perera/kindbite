import { uuid } from 'expo';
import * as Picker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { BackButton } from '@/ui/BackButton';
import { AppText, Button, Field, Screen } from '@/ui';
import { themedStyles, useTheme } from '@/ui/ThemeProvider';
import { publishDonation } from './donations';

export function SurplusFormScreen({ type }: { type: 'packaged' | 'prepared' }) {
  const router = useRouter();
  const s = useStyles();
  const { colors } = useTheme();
  const prepared = type === 'prepared';
  const [photoUri, setPhotoUri] = useState<string>();
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [location, setLocation] = useState('');
  const [expiryOrPreparation, setExpiryOrPreparation] = useState('');
  const [description, setDescription] = useState('');
  const [storageNotes, setStorageNotes] = useState('');
  const [goodFor, setGoodFor] = useState('3 hours');
  const [voicePreview, setVoicePreview] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function choosePhoto() {
    try {
      const result = await Picker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.55,
        base64: true,
      });
      if (!result.canceled) {
        const asset = result.assets[0];
        setPhotoUri(asset.base64 ? 'data:image/jpeg;base64,' + asset.base64 : asset.uri);
        setError('');
      }
    } catch {
      setError('Could not open your photos. Please try again.');
    }
  }

  function useVoice() {
    setVoicePreview(prepared
      ? 'Fifteen portions of rice and vegetable curry.'
      : 'Twelve unopened cans of chickpeas.');
    setError('');
  }

  async function confirmListing() {
    if (saving) return;
    if (![name, quantity, location, expiryOrPreparation].every(value => value.trim())
        || (prepared && !goodFor.trim())) {
      setError('Please complete the food name, quantity, pickup location, and time fields.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await publishDonation({
        id: uuid.v4(),
        name: name.trim(),
        quantity: quantity.trim(),
        kind: prepared ? 'Prepared meals' : 'Packaged food',
        location: location.trim(),
        until: prepared ? `Good for ${goodFor.trim()}` : expiryOrPreparation.trim(),
        photo: photoUri,
        date: new Date().toLocaleDateString(),
      });
      router.replace({
        pathname: '/completion',
        params: { role: 'donor', donation: 'confirmed', name: name.trim(), quantity: quantity.trim(), type },
      });
    } catch {
      setError('Could not save the listing. Try again.');
      setSaving(false);
    }
  }

  return (
    <Screen>
      <BackButton onPress={() => router.canGoBack() ? router.back() : router.replace('/surplus')} />
      <AppText role="pageHeading" tone="brand" accessibilityRole="header">
        {prepared ? 'Prepared Food' : 'Packaged Food'}
      </AppText>
      <AppText tone="muted">
        {prepared ? 'Add the meal details and a clear photo.' : 'List packaged food'}
      </AppText>
      {!prepared && <AppText role="subheading">List packaged food</AppText>}
      {prepared && <AppText role="subheading">List prepared food</AppText>}

      <View style={s.uploadRow}>
        <View style={s.uploadLabel}>
          <View style={s.cameraIcon}>
            <AppText tone="brand" role="subheading">▣</AppText>
          </View>
          <View style={s.uploadCopy}>
            <AppText role="secondaryBody" tone="brand">Food photo</AppText>
            <AppText role="caption" tone="muted">
              {prepared ? 'Show the meal and its packaging.' : 'Show the label and expiry date.'}
            </AppText>
          </View>
        </View>
        {photoUri ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Change food photo" onPress={choosePhoto}>
            <Image source={{ uri: photoUri }} resizeMode="cover" style={s.photoThumb} accessibilityLabel="Selected food photo" />
          </Pressable>
        ) : (
          <Button variant="outlined" onPress={choosePhoto}>Upload</Button>
        )}
      </View>

      <AppText role="subheading">Food details</AppText>
      <View style={s.row}>
        <View style={s.fieldHalf}>
          <Field
            label="Food name"
            value={name}
            onChangeText={setName}
            placeholder={prepared ? 'Rice & veggie curry' : 'Canned chickpeas'}
          />
        </View>
        <View style={s.fieldHalf}>
          <Field
            label={prepared ? 'Number of portions' : 'Quantity'}
            value={quantity}
            onChangeText={setQuantity}
            placeholder={prepared ? '15 portions' : '12 cans'}
          />
        </View>
      </View>
      <View style={s.row}>
        {prepared ? (
          <>
            <View style={s.fieldHalf}>
              <Field label="Preparation time" value={expiryOrPreparation} onChangeText={setExpiryOrPreparation} placeholder="8:30 PM" />
            </View>
            <View style={s.fieldHalf}>
              <Field label="Good for" value={goodFor} onChangeText={setGoodFor} placeholder="3 hours" />
            </View>
          </>
        ) : (
          <>
            <View style={s.fieldHalf}>
              <Field label="Expiry date" value={expiryOrPreparation} onChangeText={setExpiryOrPreparation} placeholder="15 Mar 2027" />
            </View>
            <View style={s.fieldHalf}>
              <Field label="Food description" value={description} onChangeText={setDescription} placeholder="Unopened 400 g cans." />
            </View>
          </>
        )}
      </View>
      {prepared ? (
        <View style={s.row}>
          <View style={s.fieldHalf}>
            <Field label="Food description" value={description} onChangeText={setDescription} placeholder="Mild vegetable curry" />
          </View>
          <View style={s.fieldHalf}>
            <Field label="Ingredients" value={storageNotes} onChangeText={setStorageNotes} placeholder="Rice, peas, carrots" />
          </View>
        </View>
      ) : (
        <Field
          label="Storage notes (optional)"
          value={storageNotes}
          onChangeText={setStorageNotes}
          placeholder="Keep cool and dry."
        />
      )}
      <Field label="Pickup location" value={location} onChangeText={setLocation} />

      <View style={s.voiceHeading}>
        <AppText role="subheading">♩ Voice input</AppText>
        <Button variant="outlined" onPress={useVoice}>Record voice</Button>
      </View>
      <View style={s.transcript}>
        <AppText role="caption" tone="muted">Transcription preview (editable)</AppText>
        <TextInput
          accessibilityLabel="Voice transcription preview"
          value={voicePreview}
          onChangeText={setVoicePreview}
          placeholder={prepared ? 'Record the meal details.' : 'Record the package details.'}
          placeholderTextColor={colors.mutedOlive}
          style={s.transcriptInput}
          multiline
        />
      </View>

      <View style={s.aiCard}>
        <AppText role="secondaryBody" tone="brand">AI food verification: Pending</AppText>
        <AppText role="secondaryBody" tone="muted">
          {prepared
            ? 'Upload a meal photo to start the check.'
            : 'Upload a label photo to check the expiry date.'}
        </AppText>
      </View>

      {error ? <AppText role="secondaryBody" tone="danger" accessibilityLiveRegion="polite">{error}</AppText> : null}
      <View style={s.actions}>
        <Button disabled={saving} variant="outlined" onPress={() => setError('Review and correct the highlighted details.')}>Edit</Button>
        <Button disabled={saving} variant="softNeutral" onPress={() => router.replace('/surplus')}>Discard</Button>
      </View>
      <Button disabled={saving} onPress={confirmListing}>Confirm Donation</Button>
    </Screen>
  );
}

const useStyles = themedStyles(palette => StyleSheet.create({
  uploadRow: {
    minHeight: 88, borderRadius: 12, borderWidth: 1.5, borderStyle: 'dashed',
    borderColor: palette.uploadBorder, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', padding: 12, gap: 8,
  },
  uploadLabel: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  cameraIcon: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: palette.mint,
    alignItems: 'center', justifyContent: 'center',
  },
  uploadCopy: { flex: 1, gap: 2 },
  photoThumb: { width: 72, height: 72, borderRadius: 8 },
  row: { flexDirection: 'row', gap: 12 },
  fieldHalf: { flex: 1 },
  voiceHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  transcript: { gap: 6 },
  transcriptInput: {
    minHeight: 72, borderRadius: 12, borderWidth: 1, borderColor: palette.cardBorder,
    backgroundColor: palette.surface, color: palette.tealInk, padding: 12,
  },
  aiCard: {
    borderRadius: 12, backgroundColor: palette.cream, padding: 16, gap: 4,
  },
  actions: { flexDirection: 'row', gap: 12 },
}));
