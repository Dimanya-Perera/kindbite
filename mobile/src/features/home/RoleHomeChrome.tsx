import { ProfileAvatar } from '@/features/profile/ProfileAvatar';
import { ThemeSwitch } from '@/ui/ThemeSwitch';
import { NotificationBell } from '@/ui/NotificationBell';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/ui/ThemeProvider';
import { fontKey } from '@/ui/theme';

export function RoleHomeHeader({ onHome, onMenu, onProfile }: {
  onHome: () => void; onMenu: () => void; onProfile: () => void;
}) {
  const { colors, isDark } = useTheme();
  return (
    <View style={[styles.header, { borderColor: colors.chromeBorder }]}>
      <View style={styles.brand}>
        <Pressable accessibilityRole="button" accessibilityLabel="Open menu" hitSlop={{ left: 6, right: 6 }} onPress={onMenu} style={styles.menu}>
          <Image source={require('./assets/menu.png')} style={[styles.menuIcon, isDark && { tintColor: colors.tealInk }]} />
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="KindBite Home" onPress={onHome} style={styles.brandLink}>
          <View style={styles.logo}>
            <Image source={require('./assets/logo.png')} resizeMode="stretch" style={styles.logoArtwork} />
          </View>
          <Text numberOfLines={1} style={[styles.brandLabel, isDark && { color: colors.tealInk }]}>KindBite</Text>
        </Pressable>
      </View>
      <View style={styles.headerActions}>
        <ThemeSwitch />
        <NotificationBell source={require('./assets/bell.png')} size={30} />
        <ProfileAvatar onPress={onProfile} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 64, paddingHorizontal: 12, borderBottomWidth: 1, gap: 4 },
  brand: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 6 },
  brandLink: { flexShrink: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 },
  menu: { width: 32, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  menuIcon: { width: 20, height: 20, resizeMode: 'contain' },
  logo: { position: 'relative', width: 28, height: 28, overflow: 'hidden' },
  logoArtwork: { position: 'absolute', width: '206.44%', height: '214.2%', left: '-54.13%', top: '-56.26%' },
  brandLabel: { flexShrink: 1, fontFamily: fontKey('Playpen Sans', 700), fontSize: 22, color: '#000' },
  headerActions: { flexDirection: 'row', alignItems: 'center', flexShrink: 0 },
});
