// Settings copy and preference fixtures for frame 16 (440 × 956).
// Values are fictional sample data, matching the approved frame.

export type ToggleKey =
  | 'lowData'
  | 'anonymous'
  | 'urgent'
  | 'voice'
  | 'closing'
  | 'lateNight'
  | 'pet'
  | 'sound';

export type Preferences = Record<ToggleKey, boolean>;

export const defaultPreferences: Preferences = {
  lowData: false,
  anonymous: true,
  urgent: true,
  voice: true,
  closing: true,
  lateNight: true,
  pet: true,
  sound: true,
};

export const settingsKey = 'kindbite.settings.v1';

export function parsePreferences(raw: string | null): Preferences {
  if (!raw) return defaultPreferences;
  try {
    const saved = JSON.parse(raw) as Partial<Preferences>;
    const next = { ...defaultPreferences };
    (Object.keys(defaultPreferences) as ToggleKey[]).forEach((key) => {
      if (typeof saved[key] === 'boolean') next[key] = saved[key] as boolean;
    });
    return next;
  } catch {
    return defaultPreferences;
  }
}

export const themeNames = {
  light: 'Light (Green)',
  dark: 'Dark (Forest)',
} as const;

/** Display values that do not change in this build. */
export const staticValues = {
  textSize: 'Default • Large • XL',
  location: 'Only During Active Runs',
  visibility: 'Public (Show Nickname)',
  cache: '14.2 MB',
  route: 'Moratuwa ⇄ Colombo 7 (2 km)',
} as const;

export type ValueId = 'theme' | 'language' | keyof typeof staticValues;

export type SettingsRow =
  | { kind: 'toggle'; key: ToggleKey; label: string; hint?: string }
  | {
      kind: 'value';
      id: ValueId;
      label: string;
      hint?: string;
      chevron?: boolean;
      stacked?: boolean;
    }
  | { kind: 'link'; id: 'password'; label: string }
  | { kind: 'action'; id: 'logout' | 'delete'; label: string };

export type SettingsSection = { label: string; rows: SettingsRow[] };

export const sections: SettingsSection[] = [
  {
    label: 'APPEARANCE & ACCESSIBILITY',
    rows: [
      { kind: 'value', id: 'theme', label: 'App Theme Mode' },
      { kind: 'value', id: 'language', label: 'App Language', chevron: true },
      { kind: 'value', id: 'textSize', label: 'Text Size' },
      {
        kind: 'toggle',
        key: 'lowData',
        label: 'Low-Data / Lite Map Mode',
        hint: 'Reduce map animations for low-end devices',
      },
    ],
  },
  {
    label: 'PRIVACY & SAFETY',
    rows: [
      {
        kind: 'toggle',
        key: 'anonymous',
        label: 'Anonymous Map Mode (Details Hidden)',
        hint: 'Show friendly emoji instead of real name & address',
      },
      {
        kind: 'value',
        id: 'location',
        label: 'Live Location Sharing',
        chevron: true,
      },
      { kind: 'link', id: 'password', label: 'Change Password & 2FA' },
    ],
  },
  {
    label: 'ALERTS & ROLE PREFERENCES',
    rows: [
      { kind: 'toggle', key: 'urgent', label: 'Urgent Nearby Food Alerts' },
      {
        kind: 'toggle',
        key: 'voice',
        label: 'Voice Input & Audio Prompts',
        hint: 'Hands-free listing & voice guidance',
      },
      {
        kind: 'toggle',
        key: 'closing',
        label: 'Donor Closing-Time Reminder',
        hint: '9:30 PM Daily',
      },
      {
        kind: 'toggle',
        key: 'lateNight',
        label: 'Late-Night Animal Shelter Fallback',
        hint: 'Auto-route unclaimed safe food after 10:30 PM',
      },
      {
        kind: 'value',
        id: 'route',
        label: 'Volunteer Commute Route & Radius',
        chevron: true,
        stacked: true,
      },
    ],
  },
  {
    label: 'COMPANION PET & GAME',
    rows: [
      {
        kind: 'toggle',
        key: 'pet',
        label: 'Pet Hunger & Streak Reminders',
      },
      {
        kind: 'value',
        id: 'visibility',
        label: 'Leaderboard Visibility',
        chevron: true,
      },
      {
        kind: 'toggle',
        key: 'sound',
        label: 'Sound Effects & Celebrations',
      },
    ],
  },
  {
    label: 'ACCOUNT',
    rows: [
      {
        kind: 'value',
        id: 'cache',
        label: 'Clear Offline Cache',
        chevron: true,
      },
      { kind: 'action', id: 'logout', label: 'Log Out' },
      { kind: 'action', id: 'delete', label: 'Delete Account' },
    ],
  },
];

/** Two initials for the profile avatar, as the frame shows `DP`. */
export function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = words.slice(0, 2).map((word) => word[0].toUpperCase());
  return letters.join('') || 'KB';
}

/** The account email stays fictional, like the frame's `dasun@example.com`. */
export function accountEmail(name: string) {
  const first = (name.trim().split(/\s+/)[0] ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  return `${first || 'kindbite'}@example.com`;
}
