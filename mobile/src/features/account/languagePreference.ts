import AsyncStorage from '@react-native-async-storage/async-storage';

export type LanguageCode = 'en' | 'si' | 'ta';

export interface LanguageOption {
  code: LanguageCode;
  name: string;
  hint: string;
}

export const languageOptions: readonly LanguageOption[] = [
  { code: 'en', name: 'English', hint: 'Continue in English' },
  { code: 'si', name: 'සිංහල', hint: 'Sinhala (සිංහලෙන් ඉදිරියට)' },
  { code: 'ta', name: 'தமிழ்', hint: 'Tamil (தமிழில் தொடரவும்)' },
];

const STORAGE_KEY = 'kindbite.language';

export function isLanguageCode(value: string | null): value is LanguageCode {
  return value === 'en' || value === 'si' || value === 'ta';
}

export async function loadLanguage(): Promise<LanguageCode | null> {
  try {
    const value = await AsyncStorage.getItem(STORAGE_KEY);
    return isLanguageCode(value) ? value : null;
  } catch {
    return null;
  }
}

export async function saveLanguage(code: LanguageCode): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, code);
  } catch {
    // Continue with the choice for this session even if storage is unavailable.
  }
}
