import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

export const pets = [
  { companion: 'Milo', portrait: require('../home/assets/milo.png') },
  { companion: 'Bunny', portrait: require('../home/assets/bunny.png') },
  { companion: 'Pengu', portrait: require('../home/assets/pengu.png') },
];
const key = 'kindbite.recipient.companion.v1';
export const adopt = (name: string) => AsyncStorage.setItem(key, name);

export function useAdoptedPet() {
  const [pet, setPet] = useState<(typeof pets)[number]>();
  useFocusEffect(useCallback(() => {
    let active = true;
    AsyncStorage.getItem(key).then(name => {
      if (active) setPet(pets.find(item => item.companion === name));
    }).catch(() => {});
    return () => { active = false; };
  }, []));
  return pet;
}
