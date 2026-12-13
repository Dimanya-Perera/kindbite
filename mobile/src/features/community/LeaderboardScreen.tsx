import { usePreviewName } from '@/shared/previewIdentity';
import { useRecipientSession } from '@/shared/recipientSession';
import { fontKey, palette } from '@/ui/theme';
import { themedStyles, useTheme } from '@/ui/ThemeProvider';
import { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Platform,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { BackdropScrollView } from '@/ui/ScreenBackdrop';
import {
  formatXp,
  league,
  overtakeProgress,
  podium,
  rankings,
  type PodiumEntry,
  type RankingRow,
} from './leaderboard';

// Design units from the 440 × 956 Leaderboard frame.
const DESIGN = {
  width: 440,
  sideMargin: 24,
  heroTop: 15,
  heroRadius: 28,
  heroPadding: 20,
  heroHeight: 320,
  podiumWinnerHeight: 193,
  podiumHeight: 162,
  podiumRadius: 24,
  podiumGap: 13,
  podiumTop: 22,
  sectionTop: 20,
  listTop: 4,
  rowHeight: 62,
  rowRadius: 16,
  rowGap: 12,
  rankChip: 38,
  barHeight: 6,
  barWidth: 162,
  syncBadge: 50,
};

// League colours are fixed artwork, so they stay the same in both app themes.
const LEAGUE = {
  hero: '#1B4737',
  gold: '#F0CB63',
  goldSoft: '#F7D98A',
  chipText: '#EFF9F2',
  podium: {
    1: { fill: '#F9E6AD', avatar: '#F2CC69', ink: '#4B3A0F', strong: '#332608' },
    2: { fill: '#E1E8F0', avatar: '#C6D2DF', ink: '#2C3A4A', strong: '#273748' },
    3: { fill: '#F0D2BA', avatar: '#DFAE88', ink: '#4A3322', strong: '#472D1D' },
  },
};

// The league syncs once per app session; returning to the tab keeps the settle.
let leagueSynced = false;

// Waits for the OS preference so the first frame is already correct.
function useReduceMotionSetting() {
  const [reduceMotion, setReduceMotion] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (active) setReduceMotion(value);
      })
      .catch(() => {
        if (active) setReduceMotion(false);
      });
    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      setReduceMotion,
    );
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  return reduceMotion;
}

export function LeaderboardScreen() {
  const styles = useStyles();
  const { colors, isDark } = useTheme();
  const { width: viewportWidth } = useWindowDimensions();
  const session = useRecipientSession();
  const yourName = usePreviewName(session.role);
  const reduceMotion = useReduceMotionSetting();

  const [phase, setPhase] = useState<'sync' | 'ready'>(() =>
    leagueSynced ? 'ready' : 'sync',
  );

  const contentWidth = Math.min(
    viewportWidth - DESIGN.sideMargin * 2,
    520,
  );
  const scale = Math.min(
    Math.max(contentWidth / (DESIGN.width - DESIGN.sideMargin * 2), 0.8),
    1.18,
  );
  const progress = useRef(new Animated.Value(0)).current;
  const reveals = useRef(
    Array.from({ length: podium.length + 4 }, () => new Animated.Value(0)),
  ).current;

  useEffect(() => {
    if (reduceMotion === null) return;
    let active = true;

    if (reduceMotion) {
      progress.setValue(1);
      reveals.forEach((value) => value.setValue(1));
      setPhase('ready');
      return;
    }

    const reveal = () => {
      if (!active) return;
      Animated.stagger(
        70,
        reveals.map((value) =>
          Animated.timing(value, {
            toValue: 1,
            duration: 340,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: Platform.OS !== 'web',
          }),
        ),
      ).start();
    };

    if (leagueSynced) {
      progress.setValue(1);
      setPhase('ready');
      reveal();
      return () => {
        active = false;
      };
    }

    Animated.timing(progress, {
      toValue: 1,
      duration: 900,
      easing: Easing.out(Easing.quad),
      // The track fill animates its width, which the native driver cannot drive.
      useNativeDriver: false,
    }).start(({ finished }) => {
      if (!active || !finished) return;
      leagueSynced = true;
      setPhase('ready');
      reveal();
    });

    return () => {
      active = false;
    };
    // The sync and the reveal run once for this mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduceMotion]);

  const rows = rankings(yourName);
  const rise = reveals.map((value) =>
    value.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }),
  );

  return (
    <BackdropScrollView
      style={styles.screen}
      contentContainerStyle={{
        alignItems: 'center',
        paddingBottom: 24 * scale,
      }}
    >
      <View style={{ width: contentWidth }}>
        <View
          style={[
            styles.hero,
            {
              marginTop: DESIGN.heroTop * scale,
              borderRadius: DESIGN.heroRadius * scale,
              minHeight: DESIGN.heroHeight * scale,
              paddingHorizontal: DESIGN.heroPadding * scale,
              paddingTop: 18 * scale,
              paddingBottom: 19 * scale,
            },
          ]}
        >
          <HeroDecor scale={scale} />
          <View style={styles.heroHead}>
            <Text
              accessible={false}
              style={{ fontSize: 12 * scale, lineHeight: 16 * scale }}
            >
              🏆
            </Text>
            <Text
              maxFontSizeMultiplier={1.3}
              style={[
                styles.seasonLabel,
                { fontSize: 11 * scale, letterSpacing: 1.4 * scale },
              ]}
            >
              SEASON {league.season}
            </Text>
            <View style={styles.heroSpacer} />
            <View
              style={[
                styles.windowChip,
                {
                  height: 29 * scale,
                  borderRadius: 15 * scale,
                  paddingHorizontal: 13 * scale,
                },
              ]}
            >
              <Text
                numberOfLines={1}
                maxFontSizeMultiplier={1.3}
                style={[styles.windowLabel, { fontSize: 11.5 * scale }]}
              >
                {league.window}
              </Text>
            </View>
          </View>
          <Text
            maxFontSizeMultiplier={1.2}
            style={[
              styles.leagueTitle,
              {
                fontSize: 29.5 * scale,
                lineHeight: 38 * scale,
                marginTop: 2 * scale,
              },
            ]}
          >
            {league.name}
          </Text>

          {phase === 'sync' ? (
            <SyncState
              progress={progress}
              scale={scale}
              styles={styles}
            />
          ) : (
            <View
              style={[
                styles.podium,
                { marginTop: 'auto', paddingTop: DESIGN.podiumTop * scale },
              ]}
            >
              {podium.map((entry, index) => (
                <PodiumCard
                  key={entry.rank}
                  entry={entry}
                  scale={scale}
                  reveal={{
                    opacity: reveals[index],
                    transform: [{ translateY: rise[index] }],
                  }}
                  styles={styles}
                />
              ))}
            </View>
          )}
        </View>

        {phase === 'ready' ? (
          <>
            <View
              style={[
                styles.sectionHead,
                { marginTop: DESIGN.sectionTop * scale },
              ]}
            >
              <Text
                accessibilityRole="header"
                maxFontSizeMultiplier={1.3}
                style={[styles.sectionTitle, { fontSize: 20 * scale }]}
              >
                Rankings
              </Text>
              <Text
                maxFontSizeMultiplier={1.3}
                style={[
                  styles.sectionNote,
                  { fontSize: 10 * scale, letterSpacing: 1.2 * scale },
                ]}
              >
                TOTAL XP
              </Text>
            </View>

            <View
              style={{
                gap: DESIGN.rowGap * scale,
                marginTop: DESIGN.listTop * scale,
              }}
            >
              {rows.map((row, index) => (
                <RankingRowView
                  key={row.rank}
                  row={row}
                  scale={scale}
                  accent={isDark ? colors.primaryText : '#194735'}
                  reveal={{
                    opacity: reveals[podium.length + index],
                    transform: [{ translateY: rise[podium.length + index] }],
                  }}
                  styles={styles}
                />
              ))}
            </View>
          </>
        ) : null}
      </View>
    </BackdropScrollView>
  );
}

function SyncState({
  progress,
  scale,
  styles,
}: {
  progress: Animated.Value;
  scale: number;
  styles: ReturnType<typeof useStyles>;
}) {
  const badge = DESIGN.syncBadge * scale;
  return (
    <View style={[styles.sync, { paddingBottom: 38 * scale }]}>
      <View
        style={{
          width: badge * 1.28,
          height: badge * 1.13,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 4 * scale,
        }}
      >
        <View style={StyleSheet.absoluteFill as never}>
          <Hexagon width={badge * 1.28} color="rgba(240,203,99,0.85)" />
          <View style={{ position: 'absolute', top: 1.6 * scale, left: 1.8 * scale }}>
            <Hexagon width={badge * 1.21} color={LEAGUE.hero} />
          </View>
          <View
            style={{
              position: 'absolute',
              top: badge * 0.17,
              left: badge * 0.17,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Hexagon width={badge * 0.92} color={LEAGUE.gold} />
            <Text
              accessible={false}
              style={{
                position: 'absolute',
                fontSize: 19 * scale,
                lineHeight: badge * 0.92 * 0.87,
              }}
            >
              🏆
            </Text>
          </View>
        </View>
      </View>
      <Text
        maxFontSizeMultiplier={1.2}
        style={[styles.syncTitle, { fontSize: 20 * scale }]}
      >
        {league.syncTitle}
      </Text>
      <Text
        maxFontSizeMultiplier={1.3}
        style={[
          styles.syncLabel,
          {
            fontSize: 10.5 * scale,
            letterSpacing: 1.4 * scale,
            marginTop: 8 * scale,
          },
        ]}
      >
        {league.syncLabel}
      </Text>
      <View
        style={[
          styles.syncTrack,
          {
            width: DESIGN.barWidth * scale,
            height: DESIGN.barHeight * scale,
            borderRadius: DESIGN.barHeight * scale,
            marginTop: 10 * scale,
          },
        ]}
      >
        <Animated.View
          style={[
            styles.syncFill,
            {
              borderRadius: DESIGN.barHeight * scale,
              width: progress.interpolate({
                inputRange: [0, 1],
                outputRange: ['0%', '100%'],
              }),
            },
          ]}
        />
      </View>
    </View>
  );
}

// A flat-top hexagon drawn from three views so it needs no SVG dependency.
function Hexagon({ width, color }: { width: number; color: string }) {
  const height = width * 0.866;
  const triangle = {
    width: 0,
    height: 0,
    borderTopWidth: height / 2,
    borderBottomWidth: height / 2,
    borderTopColor: 'transparent',
    borderBottomColor: 'transparent',
  } as const;

  return (
    <View style={{ flexDirection: 'row', width, height }}>
      <View style={[triangle, { borderRightWidth: width / 4, borderRightColor: color }]} />
      <View style={{ width: width / 2, height, backgroundColor: color }} />
      <View style={[triangle, { borderLeftWidth: width / 4, borderLeftColor: color }]} />
    </View>
  );
}

function PodiumCard({
  entry,
  scale,
  reveal,
  styles,
}: {
  entry: PodiumEntry;
  scale: number;
  reveal: { opacity: Animated.Value; transform: { translateY: Animated.AnimatedInterpolation<number> }[] };
  styles: ReturnType<typeof useStyles>;
}) {
  const tone = LEAGUE.podium[entry.rank];
  const winner = entry.rank === 1;
  const avatar = (winner ? 60 : 46) * scale;

  return (
    <Animated.View
      accessible
      accessibilityLabel={`Rank ${entry.rank}, ${entry.name}, ${formatXp(entry.xp)}`}
      style={[
        styles.podiumCard,
        {
          height: (winner ? DESIGN.podiumWinnerHeight : DESIGN.podiumHeight) * scale,
          borderRadius: DESIGN.podiumRadius * scale,
          backgroundColor: tone.fill,
          paddingVertical: (winner ? 12 : 6) * scale,
        },
        winner && styles.podiumWinner,
        reveal,
      ]}
    >
      <Text style={[styles.medal, { fontSize: (winner ? 13 : 12) * scale }]}>
        {entry.medal}
        <Text style={[{ color: tone.ink }, styles.medalRank]}>
          {`  #${entry.rank}`}
        </Text>
      </Text>
      <View
        style={[
          styles.avatar,
          {
            width: avatar,
            height: avatar,
            borderRadius: avatar / 2,
            backgroundColor: tone.avatar,
            marginTop: (winner ? 14 : 12) * scale,
          },
        ]}
      >
        <Text
          style={[
            styles.initials,
            {
              color: tone.strong,
              fontSize: (winner ? 24 : 18) * scale,
            },
          ]}
        >
          {entry.initials}
        </Text>
      </View>
      <Text
        numberOfLines={1}
        maxFontSizeMultiplier={1.3}
        style={[
          styles.podiumName,
          !winner && styles.podiumNameSide,
          {
            color: tone.ink,
            fontSize: (winner ? 15.5 : 12.5) * scale,
            marginTop: (winner ? 10 : 12) * scale,
          },
        ]}
      >
        {entry.name}
      </Text>
      <Text
        numberOfLines={1}
        maxFontSizeMultiplier={1.3}
        style={[
          styles.podiumXp,
          {
            color: tone.ink,
            fontSize: (winner ? 13.5 : 12.5) * scale,
            marginTop: (winner ? 5 : 4) * scale,
          },
        ]}
      >
        {formatXp(entry.xp)}
      </Text>
    </Animated.View>
  );
}

function RankingRowView({
  row,
  scale,
  accent,
  reveal,
  styles,
}: {
  row: RankingRow;
  scale: number;
  accent: string;
  reveal: { opacity: Animated.Value; transform: { translateY: Animated.AnimatedInterpolation<number> }[] };
  styles: ReturnType<typeof useStyles>;
}) {
  const you = row.you === true;
  const overtake = league.you.overtake;
  const share = Math.round(overtakeProgress() * 100);

  return (
    <Animated.View
      accessible
      accessibilityLabel={
        you
          ? `Rank ${row.rank}, ${row.name}, you, ${formatXp(row.xp)}, up ${league.you.movement} ranks, ${overtake.gap} XP to overtake rank ${overtake.rank} ${overtake.name}`
          : `Rank ${row.rank}, ${row.name}, ${row.meals} meals, ${formatXp(row.xp)}`
      }
      style={[
        styles.row,
        you && styles.rowYou,
        {
          borderRadius: DESIGN.rowRadius * scale,
          paddingHorizontal: 15 * scale,
          paddingVertical: you ? 8 * scale : 0,
          minHeight: DESIGN.rowHeight * scale,
        },
        reveal,
      ]}
    >
      <View style={styles.rowMain}>
        <View
          style={[
            styles.rankChip,
            you && styles.rankChipYou,
            {
              width: DESIGN.rankChip * scale,
              height: DESIGN.rankChip * scale,
              borderRadius: 12 * scale,
            },
          ]}
        >
          <Text
            style={[
              styles.rankNumber,
              you && styles.rankNumberYou,
              { fontSize: 13 * scale },
            ]}
          >
            {`#${row.rank}`}
          </Text>
        </View>
        <View style={styles.rowCopy}>
          <Text
            numberOfLines={1}
            maxFontSizeMultiplier={1.3}
            style={[
              styles.rowName,
              you && styles.rowNameYou,
              { fontSize: 13.5 * scale },
            ]}
          >
            {you ? `${row.name} (You)` : row.name}
          </Text>
          {you ? (
            <View
              style={[
                styles.movement,
                {
                  borderRadius: 9 * scale,
                  paddingHorizontal: 7 * scale,
                  height: 18 * scale,
                  marginTop: 3 * scale,
                },
              ]}
            >
              <Text
                style={[
                  styles.movementArrow,
                  { fontSize: 9 * scale, color: accent },
                ]}
              >
                ▲
              </Text>
              <Text
                style={[
                  styles.movementLabel,
                  { fontSize: 10 * scale, color: accent },
                ]}
              >
                {`+${league.you.movement} ranks`}
              </Text>
            </View>
          ) : (
            <Text
              numberOfLines={1}
              maxFontSizeMultiplier={1.3}
              style={[styles.rowMeals, { fontSize: 12 * scale }]}
            >
              {`${row.meals} meals`}
            </Text>
          )}
        </View>
        <Text
          numberOfLines={1}
          maxFontSizeMultiplier={1.3}
          style={[
            styles.rowXp,
            you && styles.rowXpYou,
            { fontSize: (you ? 17.5 : 14) * scale },
          ]}
        >
          {formatXp(row.xp)}
        </Text>
      </View>

      {you ? (
        <View style={{ marginTop: 6 * scale }}>
          <Text
            maxFontSizeMultiplier={1.3}
            style={[
              styles.overtake,
              { fontSize: 11.5 * scale, color: accent },
            ]}
          >
            {`${overtake.gap} XP to overtake #${overtake.rank} ${overtake.name}`}
          </Text>
          <View
            style={[
              styles.track,
              {
                height: DESIGN.barHeight * scale,
                borderRadius: DESIGN.barHeight * scale,
                marginTop: 5 * scale,
              },
            ]}
          >
            <View
              style={[
                styles.fill,
                {
                  width: `${share}%`,
                  borderRadius: DESIGN.barHeight * scale,
                },
              ]}
            />
          </View>
        </View>
      ) : null}
    </Animated.View>
  );
}

function HeroDecor({ scale }: { scale: number }) {
  const sparkles = [
    { top: 34, left: 78 },
    { top: 62, left: 300 },
    { top: 118, left: 262 },
    { top: 152, left: 322 },
    { top: 196, left: 96 },
    { top: 244, left: 352 },
  ];

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View
        style={[
          stylesDecor.hex,
          {
            width: 250 * scale,
            height: 250 * scale,
            borderRadius: 26 * scale,
            right: -72 * scale,
            top: -46 * scale,
            borderColor: 'rgba(240,203,99,0.22)',
          },
        ]}
      />
      <View
        style={[
          stylesDecor.hex,
          {
            width: 164 * scale,
            height: 164 * scale,
            borderRadius: 20 * scale,
            right: -30 * scale,
            top: 6 * scale,
            borderColor: 'rgba(240,203,99,0.16)',
          },
        ]}
      />
      <View
        style={[
          stylesDecor.solid,
          {
            width: 208 * scale,
            height: 208 * scale,
            borderRadius: 22 * scale,
            right: -58 * scale,
            top: 34 * scale,
          },
        ]}
      />
      <View
        style={[
          stylesDecor.hex,
          {
            width: 132 * scale,
            height: 132 * scale,
            borderRadius: 18 * scale,
            left: -58 * scale,
            bottom: -34 * scale,
            borderColor: 'rgba(240,203,99,0.12)',
          },
        ]}
      />
      {sparkles.map((spot) => (
        <View
          key={`${spot.top}-${spot.left}`}
          style={{
            position: 'absolute',
            top: spot.top * scale,
            left: spot.left * scale,
            width: 4 * scale,
            height: 4 * scale,
            borderRadius: 1 * scale,
            backgroundColor: 'rgba(240,203,99,0.6)',
            transform: [{ rotate: '45deg' }],
          }}
        />
      ))}
      <Text
        style={{
          position: 'absolute',
          top: 148 * scale,
          left: 186 * scale,
          color: 'rgba(240,203,99,0.55)',
          fontSize: 13 * scale,
        }}
      >
        +
      </Text>
    </View>
  );
}

const stylesDecor = StyleSheet.create({
  hex: {
    position: 'absolute',
    borderWidth: 1,
    transform: [{ rotate: '28deg' }],
  },
  solid: {
    position: 'absolute',
    backgroundColor: 'rgba(9,42,31,0.34)',
    transform: [{ rotate: '28deg' }],
  },
});

const useStyles = themedStyles((colors) => {
  // The light theme's surface is white; the dark theme swaps it out.
  const dark = colors.surface !== palette.white;
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: dark ? colors.surface : '#F5F7F3' },
    hero: {
      overflow: 'hidden',
      backgroundColor: LEAGUE.hero,
    },
    heroHead: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    heroSpacer: { flex: 1 },
    seasonLabel: {
      fontFamily: fontKey('Playpen Sans', 700),
      color: LEAGUE.goldSoft,
      includeFontPadding: false,
    },
    windowChip: {
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(255,255,255,0.12)',
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.16)',
      maxWidth: 150,
    },
    windowLabel: {
      fontFamily: fontKey('Playpen Sans', 500),
      color: LEAGUE.chipText,
      includeFontPadding: false,
    },
    leagueTitle: {
      fontFamily: fontKey('Playpen Sans', 700),
      color: '#FFFFFF',
      includeFontPadding: false,
    },
    sync: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'flex-end',
    },
    syncTitle: {
      fontFamily: fontKey('Playpen Sans', 700),
      color: '#FFFFFF',
      includeFontPadding: false,
    },
    syncLabel: {
      fontFamily: fontKey('Playpen Sans', 600),
      color: LEAGUE.goldSoft,
      includeFontPadding: false,
    },
    syncTrack: {
      backgroundColor: 'rgba(255,255,255,0.14)',
      overflow: 'hidden',
    },
    syncFill: { height: '100%', backgroundColor: LEAGUE.gold },
    podium: { flexDirection: 'row', alignItems: 'flex-end', gap: DESIGN.podiumGap },
    podiumCard: {
      flexBasis: 0,
      flexGrow: 1,
      alignItems: 'center',
      justifyContent: 'flex-start',
      paddingHorizontal: 6,
    },
    // The winner's card is a little wider than the runners-up, as in the frame.
    podiumWinner: { flexGrow: 1.08 },
    medal: {
      fontFamily: fontKey('Playpen Sans', 700),
      includeFontPadding: false,
    },
    medalRank: {
      fontFamily: fontKey('Playpen Sans', 600),
      includeFontPadding: false,
    },
    avatar: { alignItems: 'center', justifyContent: 'center' },
    initials: {
      fontFamily: fontKey('Playpen Sans', 700),
      includeFontPadding: false,
    },
    podiumName: {
      fontFamily: fontKey('Playpen Sans', 700),
      includeFontPadding: false,
    },
    podiumNameSide: { fontFamily: fontKey('Playpen Sans', 600) },
    podiumXp: {
      fontFamily: fontKey('Playpen Sans', 500),
      includeFontPadding: false,
    },
    sectionHead: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      justifyContent: 'space-between',
      paddingLeft: 1,
      paddingRight: 15,
    },
    sectionTitle: {
      fontFamily: fontKey('Playpen Sans', 700),
      color: colors.tealInk,
      includeFontPadding: false,
    },
    sectionNote: {
      fontFamily: fontKey('Playpen Sans', 600),
      color: colors.mutedOlive,
      marginBottom: 3,
      includeFontPadding: false,
    },
    row: {
      flexDirection: 'column',
      justifyContent: 'center',
      backgroundColor: colors.surface,
      borderWidth: dark ? 1 : 0,
      borderColor: colors.cardBorder,
    },
    rowYou: {
      backgroundColor: dark ? colors.mint : '#E5F2E9',
      borderWidth: 1,
      borderColor: dark ? colors.mintBorder : '#C6E5D3',
    },
    rowMain: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    rankChip: {
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: dark ? '#27372F' : '#EFF3EE',
    },
    rankChipYou: { backgroundColor: '#236A4D' },
    rankNumber: {
      fontFamily: fontKey('Playpen Sans', 600),
      color: colors.mutedOlive,
      includeFontPadding: false,
    },
    rankNumberYou: { color: '#FFFFFF' },
    rowCopy: { flex: 1, minWidth: 0 },
    rowName: {
      fontFamily: fontKey('Playpen Sans', 600),
      color: colors.tealInk,
      includeFontPadding: false,
    },
    rowNameYou: { fontFamily: fontKey('Playpen Sans', 700) },
    rowMeals: {
      fontFamily: fontKey('Playpen Sans', 400),
      color: colors.mutedOlive,
      includeFontPadding: false,
    },
    movement: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      gap: 3,
      backgroundColor: dark ? '#33543F' : '#D3E8DB',
    },
    movementArrow: { includeFontPadding: false },
    movementLabel: {
      fontFamily: fontKey('Playpen Sans', 600),
      includeFontPadding: false,
    },
    rowXp: {
      fontFamily: fontKey('Playpen Sans', 700),
      color: colors.tealInk,
      includeFontPadding: false,
    },
    rowXpYou: { color: dark ? '#9CE3AC' : '#17563C' },
    overtake: {
      fontFamily: fontKey('Playpen Sans', 600),
      includeFontPadding: false,
    },
    track: {
      backgroundColor: dark ? '#3C5A49' : '#CFE8DA',
      overflow: 'hidden',
    },
    fill: { height: '100%', backgroundColor: dark ? '#9CE3AC' : '#236A4D' },
  });});
