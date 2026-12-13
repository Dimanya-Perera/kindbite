// Season 4 Emerald League fixtures for the Leaderboard screen (frame 15, 440 × 956).
// The list below is fictional sample data, matching the approved frame.

export type PodiumEntry = {
  rank: 1 | 2 | 3;
  medal: string;
  name: string;
  initials: string;
  xp: number;
};

export type RankingRow = {
  rank: number;
  name: string;
  xp: number;
  meals?: number;
  you?: boolean;
};

export const league = {
  season: 4,
  name: 'Emerald League',
  window: 'This week • 2d left',
  syncTitle: 'Loading rankings',
  syncLabel: 'SYNCING SEASON SCORES',
  /** The viewer's own standing. `closed` and `gap` produce the overtake bar. */
  you: {
    rank: 6,
    xp: 1290,
    movement: 2,
    overtake: { rank: 5, name: 'Dilini M.', gap: 90, closed: 180 },
  },
} as const;

/** Visual order is second, first, third, matching the podium in the frame. */
export const podium: PodiumEntry[] = [
  { rank: 2, medal: '🥈', name: 'Kasun P.', initials: 'KP', xp: 1840 },
  { rank: 1, medal: '🥇', name: 'Amaya S.', initials: 'AS', xp: 2450 },
  { rank: 3, medal: '🥉', name: 'Nimali R.', initials: 'NR', xp: 1620 },
];

const standings: RankingRow[] = [
  { rank: 4, name: 'Tharindu K.', meals: 38, xp: 1490 },
  { rank: 5, name: 'Dilini M.', meals: 34, xp: 1380 },
  { rank: 7, name: 'Ruwan J.', meals: 29, xp: 1210 },
];

/** Ranks four and below, with the viewer's own row placed by rank. */
export function rankings(yourName: string): RankingRow[] {
  return [
    standings[0],
    standings[1],
    { rank: league.you.rank, name: yourName, xp: league.you.xp, you: true },
    standings[2],
  ];
}

/** Share of the climb to the next rank that has already been closed. */
export function overtakeProgress() {
  const { closed, gap } = league.you.overtake;
  return closed / (closed + gap);
}

export const formatXp = (xp: number) => `${xp.toLocaleString('en-US')} XP`;
