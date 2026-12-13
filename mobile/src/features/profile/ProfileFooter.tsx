import { useTheme } from '@/ui/ThemeProvider';
import { useRouter } from 'expo-router';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { fontKey, palette } from '@/ui/theme';

const tabs = [
  { label: 'Pet', href: '/pet', icon: require('./assets/profile/PetTab.png'), size: 14 },
  { label: 'Home', href: '/home', icon: require('./assets/profile/HomeTab.png'), size: 16 },
  { label: 'Leaderboard', href: '/community/leaderboard', icon: require('./assets/profile/LeaderboardTab.png'), size: 15 },
] as const;

export function ProfileFooter({ activeTab = '/home', onHomePress, onPetPress }: {
  activeTab?: '/home' | '/pet' | '/community/leaderboard';
  onHomePress: () => void;
  onPetPress?: () => void;
}) {
  const router = useRouter();
  const { isDark, colors } = useTheme();
  return (
    <View accessibilityRole="tablist" style={[styles.bar, isDark && { backgroundColor: colors.navSurface, borderColor: colors.chromeBorder }]}>
      {tabs.map(({ label, href, icon, size }) => {
        const active = href === activeTab;
        const onPress = href === '/home' ? onHomePress
          : href === '/pet' && onPetPress ? onPetPress
          : () => router.navigate(href);
        return (
          <Pressable key={href} accessibilityRole="tab" accessibilityLabel={label}
            accessibilityState={{ selected: active }} aria-selected={active} onPress={onPress}
            style={[styles.tab, active && styles.activeTab]}>
            <Image source={icon} style={{ width: size, height: size, tintColor: active ? palette.white : colors.captionSlate }} resizeMode="contain" />
            <Text style={[styles.label, { color: colors.captionSlate }, active && styles.activeLabel]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row', alignItems: 'center', marginHorizontal: 36, marginTop: 8,
    marginBottom: 16, padding: 5, borderRadius: 40, borderWidth: 1,
    backgroundColor: '#efefef', borderColor: palette.chromeBorder, boxShadow: '0px 8px 24px #00000014',
  },
  tab: { flex: 1, minHeight: 52, paddingVertical: 6, borderRadius: 32, alignItems: 'center', justifyContent: 'center', gap: 3 },
  activeTab: { backgroundColor: palette.forest, borderColor: palette.activeTabBorder, borderWidth: 2 },
  label: { fontSize: 12, fontFamily: fontKey('Playpen Sans', 500), color: palette.neutralGray, textAlign: 'center' },
  activeLabel: { color: palette.white, fontFamily: fontKey('Playpen Sans', 700) },
});
