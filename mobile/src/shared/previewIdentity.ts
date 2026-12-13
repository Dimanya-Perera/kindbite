import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import type { Role } from './roles';

export const previewNames: Record<Role, string> = {
  recipient: 'Supun Perera',
  volunteer: 'Kamal',
  donor: 'Ranil',
};

export function profileStorageKey(role: Role) {
  return role === 'recipient'
    ? 'kindbite.profile.v1'
    : 'kindbite.profile.v1.' + role;
}

export function usePreviewName(role: Role) {
  const [stored, setStored] = useState<{ role: Role; name: string }>();
  useFocusEffect(
    useCallback(() => {
      let active = true;
      void AsyncStorage.getItem(profileStorageKey(role))
        .then((raw) => {
          if (!active) return;
          const name = raw ? JSON.parse(raw).name : undefined;
          setStored({
            role,
            name:
              typeof name === 'string' && name.trim()
                ? name
                : previewNames[role],
          });
        })
        .catch(() => {});
      return () => {
        active = false;
      };
    }, [role]),
  );
  return stored?.role === role ? stored.name : previewNames[role];
}
