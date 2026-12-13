import { useRouter } from 'expo-router';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { BackButton } from '@/ui/BackButton';
import { AppText, Screen } from '@/ui';
import { themedStyles } from '@/ui/ThemeProvider';

export function SurplusScreen() {
  const router = useRouter();
  const s = useStyles();
  return (
    <Screen>
      <BackButton onPress={() => router.canGoBack() ? router.back() : router.replace('/home')} />
      <AppText role="pageHeading" tone="brand" accessibilityRole="header">Add surplus</AppText>
      <AppText role="subheading">Share your surplus food</AppText>
      <AppText tone="muted">
        Choose a food type, then add what you're donating, how much is available,
        and where it can be picked up.
      </AppText>
      <View style={s.options}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add packaged food"
          onPress={() => router.push('/surplus/packaged')}
          style={s.choice}
        >
          <View style={s.packagedArt}>
            <Image source={require('../pet/assets/foodMilkBottle.png')} resizeMode="contain" style={s.packagedImage} />
            <Image source={require('../pet/assets/foodCookie.png')} resizeMode="contain" style={s.cookieImage} />
          </View>
          <View style={s.choiceBody}>
            <View style={s.choiceCopy}>
              <AppText role="subheading" tone="brand">Packaged Food</AppText>
              <AppText role="secondaryBody" tone="muted">Sealed items like cans, cartons and snacks.</AppText>
            </View>
            <AppText role="subheading" tone="brand">›</AppText>
          </View>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add prepared food"
          onPress={() => router.push('/surplus/prepared')}
          style={s.choice}
        >
          <Image source={require('../home/assets/rice-curry.png')} resizeMode="cover" style={s.preparedArt} />
          <View style={s.choiceBody}>
            <View style={s.choiceCopy}>
              <AppText role="subheading" tone="brand">Prepared Food</AppText>
              <AppText role="secondaryBody" tone="muted">Cooked meals and ready-to-eat dishes.</AppText>
            </View>
            <AppText role="subheading" tone="brand">›</AppText>
          </View>
        </Pressable>
      </View>
    </Screen>
  );
}

const useStyles = themedStyles(palette => StyleSheet.create({
  options: { gap: 16 },
  choice: {
    overflow: 'hidden', borderRadius: 16, borderWidth: 1,
    borderColor: palette.cardBorder, backgroundColor: palette.surface,
  },
  packagedArt: {
    height: 150, backgroundColor: '#dfe9c9', alignItems: 'center',
    justifyContent: 'center', flexDirection: 'row',
  },
  packagedImage: { width: 90, height: 120 },
  cookieImage: { width: 110, height: 110 },
  preparedArt: { width: '100%', height: 150, backgroundColor: '#f7eee3' },
  choiceBody: {
    minHeight: 92, padding: 16, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', gap: 12,
  },
  choiceCopy: { flex: 1, gap: 4 },
}));
