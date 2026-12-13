import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

export type Donation = {
  id: string;
  name: string;
  kind: string;
  quantity: string;
  location: string;
  until: string;
  photo?: string;
  date: string;
};
const key = 'kindbite.donor.listings.v1';

async function readDonations(): Promise<Donation[]> {
  return JSON.parse((await AsyncStorage.getItem(key)) ?? '[]');
}

export async function publishDonation(item: Donation) {
  const rows = await readDonations();
  await AsyncStorage.setItem(key, JSON.stringify([item, ...rows.filter(row => row.id !== item.id)]));
}

export function useDonations() {
  const [rows, setRows] = useState<Donation[]>([]);
  const [error, setError] = useState('');
  useFocusEffect(useCallback(() => {
    let active = true;
    readDonations().then(items => {
      if (active) {
        setRows(items);
        setError('');
      }
    }).catch(() => {
      if (active) setError('Could not load donation history.');
    });
    return () => { active = false; };
  }, []));
  return { rows, error };
}
