import { usePathname, useRouter } from 'expo-router';
import { Image, Pressable, StyleSheet, type ImageSourcePropType } from 'react-native';
import { useTheme } from './ThemeProvider';

export function NotificationBell({ source, size }: { source: ImageSourcePropType; size: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const { isDark, colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Notifications"
      onPress={() => {
        if (pathname !== '/community/notifications') router.push('/community/notifications');
      }}
      style={styles.target}
    >
      <Image source={source} resizeMode="contain" style={{ width: size, height: size, tintColor: isDark ? colors.tealInk : undefined }} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  target: { width: 32, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});
