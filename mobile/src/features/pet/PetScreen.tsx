import { useAdoptedPet } from './adoption';
import { useRecipientSession } from '@/shared/recipientSession';
import { themedStyles, useTheme } from '@/ui/ThemeProvider';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { BackdropScrollView } from '@/ui/ScreenBackdrop';
import { careForPet, finishCelebration, useWallet } from '@/shared/wallet';
import { palette as p } from '@/ui/theme';
import { art, type Artwork } from './art';
import { Caption, Picture } from './PetUI';
import { catalogue, type ShopTab } from './catalogue';

const careActions = [
  ['Feed', 'food', 'dashboardFoodBowlIcon', p.petSage],
  ['Dress Up', 'dress', 'dashboardCustomizeIcon', p.petLeaf],
  ['Decorate', 'decorate', 'dashboardPlant', p.cream],
] as const;
function Action({
  label,
  icon,
  onPress,
  background = p.cream,
  wide = false,
  scale,
}: {
  label: string;
  icon: Artwork;
  onPress: () => void;
  background?: string;
  wide?: boolean;
  scale: number;
}) {
  const iconSize = Math.round(21 * scale);
  const s = useStyles();
  const { colors } = useTheme();
  const surface =
    background === p.petSage
      ? colors.petSage
      : background === p.petLeaf
        ? colors.petLeaf
        : background === p.petSand
          ? colors.petSand
          : background === p.cream
            ? colors.cream
            : background;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={[
        s.action,
        {
          backgroundColor: surface,
          minHeight: Math.round(48 * scale),
          minWidth: Math.round(60 * scale),
          padding: Math.round(5 * scale),
        },
        wide && s.wide,
      ]}
    >
      {icon === 'dashboardPlant' ? (
        <View
          style={{ width: iconSize, height: iconSize, alignItems: 'center' }}
        >
          <Picture name={icon} size={14 * scale} />
          <Image
            source={art.dashboardPot}
            style={{ width: 11 * scale, height: 8 * scale }}
          />
        </View>
      ) : (
        <Picture name={icon} size={iconSize} />
      )}
      <Caption
        size={Math.round((wide ? 16 : 15) * scale)}
        color={wide ? p.white : p.forest}
      >
        {label}
      </Caption>
    </Pressable>
  );
}
function Confetti() {
  const s = useStyles();
  const time = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(time, {
        toValue: 1,
        duration: 2400,
        easing: Easing.linear,
        useNativeDriver: Platform.OS !== 'web',
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [time]);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Animated.Image
        source={art.levelCelebrationConfettiOverlay}
        resizeMode="contain"
        style={[
          s.full,
          {
            transform: [
              {
                translateY: time.interpolate({
                  inputRange: [0, 0.5, 1],
                  outputRange: [-10, 10, -10],
                }),
              },
            ],
          },
        ]}
      />
      {Array.from({ length: 18 }, (_, i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute',
            left: (((i * 37) % 97) + '%') as `${number}%`,
            top: (((i * 17) % 78) + '%') as `${number}%`,
            width: 5,
            height: 9,
            borderRadius: 2,
            backgroundColor: ['#ffb624', '#1cb570', '#ff7398', '#60bdec'][
              i % 4
            ],
            opacity: time.interpolate({
              inputRange: [0, 0.15, 0.8, 1],
              outputRange: [0, 1, 1, 0],
            }),
            transform: [
              {
                translateY: time.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-35, 65],
                }),
              },
              {
                rotate: time.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0deg', '260deg'],
                }),
              },
            ],
          }}
        />
      ))}
    </View>
  );
}
export function PetScreen() {
  const adopted = useAdoptedPet();
  const { role } = useRecipientSession();
  const name = role === 'recipient' && adopted ? adopted.companion : 'Milo';
  const s = useStyles();
  const { isDark } = useTheme();
  const router = useRouter(),
    wallet = useWallet();
  const [petting, setPetting] = useState(false),
    [playing, setPlaying] = useState(false),
    [error, setError] = useState('');
  const ball = useRef(new Animated.Value(0)).current;
  const [roomHeight, setRoomHeight] = useState(0);
  const { width: viewportWidth, height: viewportHeight } =
    useWindowDimensions();
  const inset = viewportWidth < 360 ? 12 : 24;
  const width = Math.min(Math.max(0, viewportWidth - inset * 2), 960);
  const wideLayout = viewportWidth >= 650 && !wallet.celebrating;
  const roomWidth = wideLayout ? width * 0.57 : width;
  const compact = viewportHeight < 650;
  const roomLimit = Math.min(
    roomWidth * 1.11,
    viewportHeight * (wideLayout ? 0.65 : 0.6),
  );
  const titleSize = Math.round(Math.min(34, Math.max(22, width / 14)));
  const actionScale = Math.max(
    1,
    Math.min(width / 342, viewportHeight / 710, 1.65),
  );
  const worn = catalogue.dress.find(
    (item) => item.img === wallet.equipped?.dress,
  );
  const decoration = catalogue.decorate.find(
    (item) => item.img === wallet.equipped?.decorate,
  );
  const threshold = wallet.level === 5 ? 500 : 1000;
  useEffect(() => () => ball.stopAnimation(), [ball]);
  function shop(tab: ShopTab, mode: 'shop' | 'care' = 'shop') {
    router.push({
      pathname: '/pet/shop',
      params: mode === 'care' ? { tab, mode } : { tab },
    });
  }
  function care() {
    careForPet().catch(() => setError('Could not save pet progress.'));
  }
  function play() {
    if (playing) return;
    setPetting(false);
    setPlaying(true);
    ball.setValue(0);
    Animated.timing(ball, {
      toValue: 1,
      duration: 950,
      easing: Easing.linear,
      useNativeDriver: Platform.OS !== 'web',
    }).start(({ finished }) => {
      if (finished) {
        setPlaying(false);
        care();
      }
    });
  }
  async function complete(openShop: boolean) {
    try {
      await finishCelebration();
      if (openShop) shop('food');
    } catch {
      setError('Could not save pet progress.');
    }
  }
  return (
    <BackdropScrollView style={s.screen} contentContainerStyle={s.content}>
      <View style={{ width, gap: wallet.celebrating ? 18 : 8, flexGrow: 1 }}>
        <View style={s.heading}>
          <View>
            <Caption size={11} color={p.captionSlate}>
              YOUR LITTLE GOOD
            </Caption>
            <Caption size={titleSize} weight={700}>
              {name}’s room
            </Caption>
          </View>
          <View style={s.wallet}>
            <Picture name="dashboardGoldCoinImage" size={24} />
            <Caption color={p.cream}>
              {wallet.coins.toLocaleString('en-US')}
            </Caption>
          </View>
        </View>
        <View style={wideLayout ? s.wideLayout : s.stackedLayout}>
          <View
            onLayout={(event) => setRoomHeight(event.nativeEvent.layout.height)}
            style={[
              s.room,
              wallet.celebrating
                ? { height: roomLimit }
                : wideLayout
                  ? { width: roomWidth, height: roomLimit }
                  : {
                      flexGrow: 1,
                      flexBasis: compact ? 145 : 180,
                      maxHeight: roomLimit,
                    },
            ]}
          >
            <Image
              source={art.dashboardPastelGreenPetHouse}
              style={[StyleSheet.absoluteFill, s.full, isDark && s.nightRoom]}
              resizeMode="cover"
            />
            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
              {decoration && (
                <Image
                  accessibilityLabel={decoration.name + ' placed'}
                  source={art[decoration.img]}
                  resizeMode="contain"
                  style={s.roomDecoration}
                />
              )}
              {worn && (
                <Image
                  accessibilityLabel={worn.name + ' equipped'}
                  source={art[worn.img]}
                  resizeMode="contain"
                  style={s.roomWearable}
                />
              )}
            </View>
            {wallet.celebrating ? (
              <>
                <Confetti />
                <View style={s.banner}>
                  <Picture name="levelFrame" size={16} />
                  <Caption color={p.celebration}>
                    LEVEL UP! • LVL {wallet.level}
                  </Caption>
                </View>
              </>
            ) : (
              <>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={'Pet ' + name}
                  disabled={!petting}
                  onPress={care}
                  style={[
                    StyleSheet.absoluteFill,
                    { cursor: petting ? 'pointer' : 'auto' },
                  ]}
                />
                {playing && (
                  <>
                    <Animated.View
                      pointerEvents="none"
                      style={[
                        s.ballShadow,
                        {
                          opacity: ball.interpolate({
                            inputRange: [0, 0.4, 0.72, 1],
                            outputRange: [0.34, 0.1, 0.3, 0.34],
                          }),
                          transform: [
                            {
                              translateX: ball.interpolate({
                                inputRange: [0, 1],
                                outputRange: [0, roomWidth * 0.72],
                              }),
                            },
                          ],
                        },
                      ]}
                    />
                    <Animated.View
                      pointerEvents="none"
                      style={{
                        position: 'absolute',
                        left: 12,
                        bottom: 45,
                        transform: [
                          {
                            translateX: ball.interpolate({
                              inputRange: [0, 1],
                              outputRange: [0, roomWidth * 0.72],
                            }),
                          },
                          {
                            translateY: ball.interpolate({
                              inputRange: [0, 0.4, 0.72, 0.86, 1],
                              outputRange: [
                                0,
                                -roomHeight * 0.58,
                                -12,
                                -52,
                                -12,
                              ],
                            }),
                          },
                          {
                            scale: ball.interpolate({
                              inputRange: [0, 0.4, 1],
                              outputRange: [1.3, 0.9, 0.65],
                            }),
                          },
                          {
                            rotate: ball.interpolate({
                              inputRange: [0, 1],
                              outputRange: ['0deg', '340deg'],
                            }),
                          },
                        ],
                      }}
                    >
                      <View style={s.tennisBall}>
                        <View style={s.ballSeam} />
                        <View style={s.ballHighlight} />
                      </View>
                    </Animated.View>
                  </>
                )}
                <View style={s.roomActions}>
                  <Action
                    scale={actionScale}
                    label="Pet"
                    icon="dashboardOpenHand"
                    onPress={() => setPetting(!petting)}
                    background={petting ? p.petLeaf : p.petSand}
                  />
                  <Action
                    scale={actionScale}
                    label="Play"
                    icon="dashboardTennisBallIcon"
                    onPress={play}
                    background={p.petSand}
                  />
                </View>
              </>
            )}
          </View>
          <View style={[s.controlColumn, wideLayout && s.wideControls]}>
            {wallet.celebrating ? (
              <View style={s.celebration}>
                <View style={s.levelMedal}>
                  <Caption color="white" size={12}>
                    LVL
                  </Caption>
                  <Caption color="white" size={28} weight={700}>
                    {wallet.level}
                  </Caption>
                </View>
                <Caption size={24} weight={700} color={p.forest}>
                  {name} reached Level {wallet.level}! 🎉
                </Caption>
                <Caption>
                  Your kindness helped {name} grow stronger &amp; happier!
                </Caption>
                <View style={s.levelProgress}>
                  <Caption>
                    Level {wallet.level - 1} → Level {wallet.level}　{' '}
                    {wallet.xp} / 1,000 XP
                  </Caption>
                  <View style={s.levelLine} />
                </View>
                <View style={s.row}>
                  <View style={s.gift}>
                    <Picture name="dashboardGoldCoinImage" size={28} />
                    <Caption>+50 Bonus Coins</Caption>
                    <Caption size={12}>Added to wallet</Caption>
                  </View>
                  <View style={s.gift}>
                    <Picture name="levelFrame1" size={26} />
                    <Caption>Level {wallet.level} Items</Caption>
                    <Caption size={12}>Ready in Pet Shop</Caption>
                  </View>
                </View>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => complete(false)}
                  style={s.continue}
                >
                  <Picture name="levelFrame2" size={18} />
                  <Caption color="white">Awesome, Continue!</Caption>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => complete(true)}
                >
                  <Caption color={p.forest}>
                    Browse newly unlocked items in Pet Shop →
                  </Caption>
                </Pressable>
              </View>
            ) : (
              <>
                <View style={s.stats}>
                  <View style={s.row}>
                    <Caption color={p.forest}>LV. {wallet.level}</Caption>
                    <Caption style={{ flex: 1 }}>
                      Little kindness, big love
                    </Caption>
                    <Caption size={13}>
                      {wallet.xp} / {threshold} XP
                    </Caption>
                  </View>
                  <View style={s.track}>
                    <View
                      style={{
                        height: 6,
                        width: ((wallet.xp / threshold) * 100 +
                          '%') as `${number}%`,
                        backgroundColor: p.vibrant,
                        borderRadius: 3,
                      }}
                    />
                  </View>
                </View>
                <View style={s.row}>
                  {(
                    [
                      ['Energy 80%', 'dashboardGameIcon'],
                      ['Love 92%', 'dashboardGameIcon1'],
                      ['Happy 92%', 'dashboardFace'],
                    ] as const
                  ).map(([label, icon]) => (
                    <View style={s.chip} key={label}>
                      <Picture name={icon} size={15} />
                      <Caption size={12}>{label}</Caption>
                    </View>
                  ))}
                </View>
                <View style={s.row}>
                  {careActions.map(([label, tab, icon, bg]) => (
                    <View key={tab} style={{ flex: 1 }}>
                      <Action
                        scale={actionScale}
                        label={label}
                        icon={icon}
                        background={bg}
                        onPress={() => shop(tab, 'care')}
                      />
                    </View>
                  ))}
                </View>
                <Action
                  scale={actionScale}
                  label="Shop"
                  icon="dashboardShopBagIcon"
                  onPress={() => shop('food')}
                  background={p.forest}
                  wide
                />
              </>
            )}
          </View>
        </View>
        {!!(error || wallet.error) && (
          <Caption color={p.danger}>{error || wallet.error}</Caption>
        )}
      </View>
    </BackdropScrollView>
  );
}
const useStyles = themedStyles((p) =>
  StyleSheet.create({
    screen: { backgroundColor: p.surface },
    content: {
      alignItems: 'center',
      paddingVertical: 8,
      flexGrow: 1,
    },
    wideLayout: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 16,
      flexGrow: 1,
    },
    stackedLayout: { flexGrow: 1, gap: 8 },
    controlColumn: { gap: 8 },
    wideControls: { flex: 1, minWidth: 0 },
    heading: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 12,
    },
    wallet: {
      flexDirection: 'row',
      gap: 5,
      alignItems: 'center',
      backgroundColor: p.walletOlive,
      padding: 10,
      borderRadius: 20,
    },
    room: { borderRadius: 24, overflow: 'hidden', backgroundColor: p.cream },
    nightRoom: { opacity: 0.58 },
    full: { width: '100%', height: '100%' },
    roomDecoration: {
      position: 'absolute',
      right: '14%',
      bottom: '15%',
      width: '19%',
      height: '27%',
    },
    roomWearable: {
      position: 'absolute',
      left: '41%',
      top: '55%',
      width: '19%',
      height: '17%',
    },
    ballShadow: {
      position: 'absolute',
      left: 15,
      bottom: 40,
      width: 30,
      height: 10,
      borderRadius: 15,
      backgroundColor: '#312E1E',
    },
    tennisBall: {
      width: 34,
      height: 34,
      borderRadius: 17,
      overflow: 'hidden',
      backgroundColor: '#A6CA38',
      borderColor: '#768C21',
      borderWidth: 1,
      boxShadow: 'inset -5px -5px 8px #4D651C, inset 4px 4px 5px #E2F28B',
    },
    ballSeam: {
      position: 'absolute',
      width: 32,
      height: 25,
      left: -13,
      top: -5,
      borderRadius: 16,
      borderWidth: 2,
      borderColor: '#F8F3CA',
      transform: [{ rotate: '-28deg' }],
    },
    ballHighlight: {
      position: 'absolute',
      width: 11,
      height: 6,
      left: 9,
      top: 5,
      borderRadius: 5,
      backgroundColor: '#E7F69B99',
      transform: [{ rotate: '-30deg' }],
    },
    roomActions: {
      position: 'absolute',
      bottom: 3,
      left: 3,
      right: 3,
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    action: {
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 4,
    },
    wide: { width: '100%' },
    stats: { paddingVertical: 4, gap: 4 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 7 },
    track: { height: 6, backgroundColor: p.mintBorder, borderRadius: 3 },
    chip: {
      flex: 1,
      flexDirection: 'row',
      gap: 4,
      paddingVertical: 5,
      borderRadius: 14,
      backgroundColor: p.cream,
      alignItems: 'center',
      justifyContent: 'center',
    },
    banner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      position: 'absolute',
      alignSelf: 'center',
      top: 12,
      padding: 8,
      borderRadius: 22,
      backgroundColor: p.cream,
    },
    levelMedal: {
      alignSelf: 'center',
      alignItems: 'center',
      justifyContent: 'center',
      width: 76,
      height: 76,
      borderRadius: 40,
      marginTop: -58,
      backgroundColor: '#ffae13',
      borderWidth: 4,
      borderColor: 'white',
    },
    levelProgress: {
      alignSelf: 'stretch',
      gap: 8,
      backgroundColor: p.mint,
      borderRadius: 12,
      padding: 12,
    },
    levelLine: { height: 8, borderRadius: 5, backgroundColor: p.vibrant },
    celebration: {
      backgroundColor: p.surface,
      borderRadius: 22,
      borderWidth: 2,
      borderColor: p.celebrationBorder,
      alignItems: 'center',
      gap: 18,
      padding: 18,
      marginTop: -40,
    },
    gift: {
      flex: 1,
      alignItems: 'center',
      padding: 10,
      gap: 4,
      borderRadius: 12,
      backgroundColor: p.cream,
    },
    continue: {
      flexDirection: 'row',
      justifyContent: 'center',
      gap: 8,
      backgroundColor: p.vibrant,
      alignItems: 'center',
      padding: 12,
      borderRadius: 12,
      alignSelf: 'stretch',
    },
  }),
);
