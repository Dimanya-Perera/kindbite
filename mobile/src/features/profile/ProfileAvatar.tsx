import AsyncStorage from '@react-native-async-storage/async-storage';
import { usePathname } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet } from 'react-native';
import { profileStorageKey } from '@/shared/previewIdentity';
import { useRecipientSession } from '@/shared/recipientSession';
import { useTheme } from '@/ui/ThemeProvider';

export function ProfileAvatar({ onPress }: { onPress: () => void }) {
  const { role } = useRecipientSession();
  const { colors } = useTheme();
  const pathname = usePathname();
  const [saved, setSaved] = useState<{ role: string; photo: string }>();

  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(profileStorageKey(role))
      .then((raw) => {
        const photo = raw ? JSON.parse(raw).photo : undefined;
        if (active)
          setSaved({ role, photo: typeof photo === 'string' ? photo : '' });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [role, pathname]);

  const photo = saved?.role === role ? saved.photo : '';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Profile"
      onPress={onPress}
      style={styles.control}
    >
      <Image
        source={
          photo
            ? { uri: photo }
            : require('./assets/profile/UserProfilePhoto.png')
        }
        style={[styles.avatar, { borderColor: colors.chromeBorder }]}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  control: {
    width: 44,
    height: 44,
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: { width: 34, height: 34, borderRadius: 17, borderWidth: 1 },
});
