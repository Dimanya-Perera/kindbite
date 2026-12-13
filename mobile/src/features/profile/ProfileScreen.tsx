import { themedStyles, useTheme } from '@/ui/ThemeProvider';
import { ScreenBackdrop } from '@/ui/ScreenBackdrop';
import { previewNames, profileStorageKey } from '@/shared/previewIdentity';
import { useRecipientSession } from '@/shared/recipientSession';
import { roleLabels, type Role } from '@/shared/roles';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { creditProfileReward, useWallet } from '@/shared/wallet';
import * as Picker from 'expo-image-picker';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ImageSourcePropType,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { palette as p, fontKey } from '@/ui/theme';

const art = {
  photo: require('./assets/profile/UserProfilePhoto.png'),
  camera: require('./assets/profile/Camera.png'),
  pencil: require('./assets/profile/EditPencil.png'),
  pin: require('./assets/profile/LocationPin.png'),
  coin: require('./assets/profile/GoldCoinImage.png'),
  meals: require('./assets/profile/MealsRescuedGlyph.png'),
  missions: require('./assets/profile/VolunteerMissionsGlyph.png'),
  gift: require('./assets/profile/GiftReward.png'),
  first: require('./assets/profile/FirstRescueBadge.png'),
  team: require('./assets/profile/TeamPlayerBadge.png'),
  ribbon: require('./assets/profile/Vector.png'),
  medal: require('./assets/profile/Vector1.png'),
  bowl: require('./assets/profile/Vector2.png'),
  steam: require('./assets/profile/Vector3.png'),
  private: require('./assets/profile/AnonymousIcon.png'),
};
const badges = [
  ['First rescue', 'First meal saved'],
  ['Team player', '10 missions done'],
  ['Food hero', '25 meals saved'],
];
const history = [
  [
    'Shared homemade meals',
    'Donation · 21 Nov 2026',
    20,
    require('./assets/profile/SharedHomemadeMealsIcon.png'),
  ],
  [
    'Community food delivery',
    'Volunteer · 20 Nov 2026',
    30,
    require('./assets/profile/CommunityFoodDeliveryIcon.png'),
  ],
  [
    'Rescued bakery surplus',
    'Food rescue · 18 Nov 2026',
    15,
    require('./assets/profile/RescuedBakerySurplusIcon.png'),
  ],
  [
    'Delivered a family meal',
    'Volunteer · 15 Nov 2026',
    30,
    require('./assets/profile/CommunityFoodDeliveryIcon.png'),
  ],
  [
    'Shared fresh produce',
    'Donation · 12 Nov 2026',
    20,
    require('./assets/profile/SharedHomemadeMealsIcon.png'),
  ],
] as const;
function Label({
  children,
  size = 14,
  weight = 500,
  color = p.tealInk,
  style,
}: {
  children: React.ReactNode;
  size?: number;
  weight?: number;
  color?: string;
  style?: TextStyle;
}) {
  const { colors } = useTheme();
  const foreground =
    color === p.tealInk
      ? colors.tealInk
      : color === p.forest
        ? colors.primaryText
        : color === p.mutedOlive
          ? colors.mutedOlive
          : color === p.danger
            ? colors.danger
            : color;
  return (
    <Text
      style={[
        {
          fontFamily: fontKey('Playpen Sans', weight),
          fontSize: size,
          color: foreground,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
function Icon({ source, size }: { source: ImageSourcePropType; size: number }) {
  return (
    <Image
      source={source}
      resizeMode="contain"
      style={{ width: size, height: size }}
    />
  );
}
function Medal({ index, size }: { index: number; size: number }) {
  if (index < 2)
    return <Icon source={index === 0 ? art.first : art.team} size={size} />;
  return (
    <View style={{ width: size, height: size }}>
      {[
        [art.ribbon, 0.22, 0.5625, 0.56, 0.375],
        [art.medal, 0.148, 0.055, 0.704, 0.704],
        [art.bowl, 0.315, 0.373, 0.385, 0.21],
        [art.steam, 0.386, 0.204, 0.257, 0.135],
      ].map(([source, x, y, w, h], i) => (
        <Image
          key={i}
          source={source}
          resizeMode="stretch"
          style={{
            position: 'absolute',
            left: x * size,
            top: y * size,
            width: w * size,
            height: h * size,
          }}
        />
      ))}
    </View>
  );
}
function BadgeConfetti() {
  const animation = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const burst = Animated.timing(animation, {
      toValue: 1,
      duration: 1250,
      easing: Easing.linear,
      useNativeDriver: Platform.OS !== 'web',
    });
    burst.start();
    return () => burst.stop();
  }, [animation]);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {[0, 1].map((burst) =>
        Array.from({ length: 18 }, (_, i) => {
          const start = burst * 0.32;
          const angle = (2 * Math.PI * i) / 18;
          const motion = (end: number) =>
            animation.interpolate({
              inputRange: [start, start + 0.65],
              outputRange: [0, end],
              extrapolate: 'clamp',
            });
          return (
            <Animated.View
              key={`${burst}-${i}`}
              style={{
                position: 'absolute',
                top: '36%',
                left: burst ? '65%' : '35%',
                width: 6,
                height: 10,
                borderRadius: 2,
                backgroundColor: [p.vibrant, p.forest, '#F9AE26', '#86D79C'][
                  i % 4
                ],
                opacity: animation.interpolate({
                  inputRange: [start, start + 0.08, start + 0.39, start + 0.65],
                  outputRange: [0, 1, 1, 0],
                  extrapolate: 'clamp',
                }),
                transform: [
                  { translateX: motion(Math.cos(angle) * 145) },
                  { translateY: motion(Math.sin(angle) * 110 + 30) },
                  { rotate: angle + 'rad' },
                ],
              }}
            />
          );
        }),
      )}
    </View>
  );
}

const privacyHoldDuration = 1200;
const privacyTouchStyle =
  Platform.OS === 'web'
    ? ({ touchAction: 'none', userSelect: 'none' } as ViewStyle)
    : undefined;

function PrivacyControl({
  enabled,
  isPrivate,
  onConfirm,
  onMakePublic,
}: {
  enabled: boolean;
  isPrivate: boolean;
  onConfirm: () => void;
  onMakePublic: () => void;
}) {
  const s = useStyles();
  const fill = useRef(new Animated.Value(0)).current;
  const holding = useRef(false);
  const action = useRef({ enabled, onConfirm });
  action.current = { enabled, onConfirm };
  const [inProgress, setInProgress] = useState(false);
  useEffect(() => () => fill.stopAnimation(), [fill]);

  const gesture = useMemo(() => {
    function reset() {
      if (!holding.current) return;
      holding.current = false;
      fill.stopAnimation();
      fill.setValue(0);
      setInProgress(false);
    }

    return PanResponder.create({
      onStartShouldSetPanResponder: () => action.current.enabled,
      onPanResponderMove: (_, { dx, dy }) => {
        if (dy > -28 || Math.abs(dx) >= 45) {
          reset();
          return;
        }
        if (holding.current || !action.current.enabled) return;
        holding.current = true;
        setInProgress(true);
        Animated.timing(fill, {
          toValue: 1,
          duration: privacyHoldDuration,
          easing: Easing.linear,
          useNativeDriver: false,
        }).start(({ finished }) => {
          if (!finished || !holding.current) return;
          holding.current = false;
          setInProgress(false);
          if (action.current.enabled) action.current.onConfirm();
        });
      },
      onPanResponderRelease: reset,
      onPanResponderTerminate: reset,
      onPanResponderTerminationRequest: () => false,
    });
  }, [fill]);

  return (
    <View style={s.privacy}>
      <View
        {...gesture.panHandlers}
        accessible
        accessibilityRole="button"
        accessibilityLabel={
          isPrivate ? 'Profile is private' : 'Make profile anonymous'
        }
        accessibilityHint="Swipe up on the circle and hold until it fills."
        accessibilityState={{ disabled: !enabled }}
        accessibilityActions={[
          { name: 'activate', label: 'Make profile anonymous' },
        ]}
        onAccessibilityAction={({ nativeEvent }) => {
          if (nativeEvent.actionName === 'activate' && enabled) onConfirm();
        }}
        style={[s.circle, enabled && privacyTouchStyle]}
      >
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            bottom: 0,
            width: '100%',
            height: isPrivate
              ? '100%'
              : fill.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0%', '100%'],
                }),
            backgroundColor: '#86d79c',
          }}
        />
        <Icon source={art.private} size={24} />
      </View>
      <Label weight={600}>
        {isPrivate ? 'Profile is private' : 'Make profile anonymous'}
      </Label>
      <Label size={12}>
        {isPrivate
          ? 'Your name and photo are hidden from public view.'
          : inProgress
            ? 'Keep holding to confirm'
            : 'Swipe up on the circle and hold to confirm'}
      </Label>
      {isPrivate && (
        <Pressable
          accessibilityRole="button"
          onPress={onMakePublic}
          style={s.makePublic}
        >
          <Label color={p.forest} weight={600}>
            Make profile public
          </Label>
        </Pressable>
      )}
    </View>
  );
}

const initial = {
  name: '',
  photo: '',
  coins: 1189,
  private: false,
};
let claimedThisRun = false;
export function ProfileScreen() {
  const { role } = useRecipientSession();
  return <RoleProfile key={role} role={role} />;
}
function RoleProfile({ role }: { role: Role }) {
  const s = useStyles();
  const { colors } = useTheme();
  const key = profileStorageKey(role);
  const defaultName = previewNames[role];
  const balance = useWallet();
  const [profile, setProfile] = useState({ ...initial, name: defaultName }),
    current = useRef({ ...initial, name: defaultName });
  const [ready, setReady] = useState(false),
    [error, setError] = useState(''),
    [badge, setBadge] = useState<number | null>(null);
  const [all, setAll] = useState(false),
    [edit, setEdit] = useState(false),
    [name, setName] = useState('');
  const [flight, setFlight] = useState<{
    x: number;
    y: number;
    dx: number;
    dy: number;
  } | null>(null);
  const animation = useRef(new Animated.Value(0)).current;
  const rewardOpacity = useRef(new Animated.Value(1)).current;
  const [fadingReward, setFadingReward] = useState(false);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const root = useRef<React.ComponentRef<typeof View>>(null),
    claim = useRef<React.ComponentRef<typeof View>>(null),
    wallet = useRef<React.ComponentRef<typeof View>>(null);
  const writes = useRef(Promise.resolve());
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(key)
      .then((value) => {
        if (active && value) {
          const { claimed, ...stored } = JSON.parse(value);
          current.current = {
            ...initial,
            ...stored,
            name: stored.name || defaultName,
            coins: stored.coins ?? (claimed ? 1239 : 1189),
          };
          setProfile(current.current);
        }
      })
      .catch(() => setError('Could not load your profile.'))
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
      animation.stopAnimation();
      rewardOpacity.stopAnimation();
    };
  }, [animation, rewardOpacity, key, defaultName]);
  function save(change: Partial<typeof initial>) {
    const next = { ...current.current, ...change };
    current.current = next;
    setProfile(next);
    writes.current = writes.current
      .then(() => AsyncStorage.setItem(key, JSON.stringify(next)))
      .catch(() => setError('Could not save your profile on this device.'));
  }
  async function choosePhoto() {
    try {
      const result = await Picker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.45,
        base64: true,
      });
      if (!result.canceled) {
        const image = result.assets[0];
        save({
          photo: image.base64
            ? 'data:image/jpeg;base64,' + image.base64
            : image.uri,
        });
      }
    } catch {
      setError('Could not open your photos. Please try again.');
    }
  }
  async function collect() {
    if (!ready || !balance.ready || claimedThisRun) return;
    claimedThisRun = true;
    setFadingReward(true);
    const restoreReward = async () => {
      try {
        await creditProfileReward();
        Animated.timing(rewardOpacity, {
          toValue: 0,
          duration: 300,
          useNativeDriver: Platform.OS !== 'web',
        }).start(({ finished }) => {
          if (finished) setFadingReward(false);
        });
      } catch {
        claimedThisRun = false;
        setFadingReward(false);
        setError('Could not save your reward.');
      }
    };

    const source = claim.current;
    const frame = root.current;
    const target = wallet.current;
    if (!source || !frame || !target) {
      await restoreReward();
      return;
    }
    source.measureInWindow((cx, cy, cw, ch) => {
      scroll.current?.scrollTo({ y: 0, animated: false });
      requestAnimationFrame(() => {
        frame.measureInWindow((rx, ry) => {
          target.measureInWindow((wx, wy, ww, wh) => {
            const x = cx + cw / 2;
            const y = cy + ch / 2;
            setFlight({
              x: x - rx,
              y: y - ry,
              dx: wx + ww / 2 - x,
              dy: wy + wh / 2 - y,
            });
            animation.setValue(0);
            Animated.timing(animation, {
              toValue: 1,
              duration: 1050,
              easing: Easing.linear,
              useNativeDriver: Platform.OS !== 'web',
            }).start(() => {
              setFlight(null);
              void restoreReward();
            });
          });
        });
      });
    });
  }
  return (
    <View
      ref={root}
      collapsable={false}
      style={{ flex: 1, backgroundColor: colors.surface }}
    >
      <ScreenBackdrop />
      <ScrollView
        ref={scroll}
        scrollEnabled={!flight}
        contentContainerStyle={s.content}
      >
        <View style={s.card}>
          <View style={s.row}>
            <View>
              <Image
                source={profile.photo ? { uri: profile.photo } : art.photo}
                style={s.photo}
              />
              <Pressable
                disabled={!ready}
                accessibilityRole="button"
                accessibilityLabel="Change profile picture"
                hitSlop={8}
                onPress={choosePhoto}
                style={s.camera}
              >
                <Icon source={art.camera} size={16} />
              </Pressable>
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Label size={22} weight={600} color={p.forest}>
                {profile.name}
              </Label>
              {ready && (
                <View
                  style={[s.visibility, profile.private && s.privateVisibility]}
                >
                  <Label size={12} weight={600} color={p.forest}>
                    {profile.private ? 'Private' : 'Public'}
                  </Label>
                </View>
              )}
              <Label>{roleLabels[role]} • Surplus Champion</Label>
              <View style={s.inline}>
                <Icon source={art.pin} size={14} />
                <Label size={12}>Moratuwa, Sri Lanka</Label>
              </View>
            </View>
            <Pressable
              disabled={!ready}
              accessibilityRole="button"
              onPress={() => {
                setName(profile.name);
                setEdit(true);
              }}
              style={s.edit}
            >
              <Icon source={art.pencil} size={14} />
              <Label color={p.forest}>Edit</Label>
            </Pressable>
          </View>
          <View style={s.between}>
            <Label weight={600}>Level 5</Label>
            <Label size={12}>360 / 500 XP</Label>
          </View>
          <View style={s.track}>
            <View style={s.fill} />
          </View>
          <View style={s.between}>
            <Label size={12}>140 XP to your next level</Label>
            <View style={s.wallet}>
              <View style={s.inline}>
                <Icon source={art.coin} size={24} />
                <View ref={wallet} collapsable={false}>
                  <Label size={18} weight={700}>
                    {balance.coins.toLocaleString('en-US')}
                  </Label>
                </View>
              </View>
              <Label size={12}>Kindness Coins</Label>
            </View>
          </View>
        </View>
        <View>
          <Label size={12}>YOUR KINDNESS IMPACT</Label>
          <View style={s.row}>
            {[
              ['42', 'Meals rescued', art.meals],
              ['18', 'Volunteer missions', art.missions],
            ].map(([value, title, img]) => (
              <View key={String(title)} style={s.stat}>
                <Icon source={img} size={34} />
                <View style={{ flexShrink: 1 }}>
                  <Label size={26} weight={700}>
                    {value}
                  </Label>
                  <Label size={12}>{title}</Label>
                </View>
              </View>
            ))}
          </View>
        </View>
        <View>
          <View style={s.between}>
            <Label size={22} weight={700}>
              Badges &amp; rewards
            </Label>
            <Label size={12}>3 unlocked</Label>
          </View>
          <View style={s.row}>
            {badges.map(([title, detail], i) => (
              <Pressable
                accessibilityRole="button"
                key={title}
                onPress={() => setBadge(i)}
                style={s.badge}
              >
                <Medal index={i} size={76} />
                <Label weight={600}>{title}</Label>
                <Label size={12}>{detail}</Label>
              </Pressable>
            ))}
          </View>
        </View>
        {ready && (!claimedThisRun || fadingReward) && (
          <Animated.View style={[s.reward, { opacity: rewardOpacity }]}>
            <Icon source={art.gift} size={24} />
            <View style={{ flex: 1 }}>
              <Label weight={600}>A little thank-you: +50 coins</Label>
              <Label size={12}>Weekly kindness reward unlocked</Label>
            </View>
            <View ref={claim} collapsable={false}>
              <Pressable
                disabled={!ready || !balance.ready || claimedThisRun}
                onPress={collect}
                accessibilityRole="button"
                style={s.button}
              >
                <Label color="white" weight={600}>
                  {claimedThisRun ? 'Claimed' : 'Claim'}
                </Label>
              </Pressable>
            </View>
          </Animated.View>
        )}
        <View>
          <View style={s.between}>
            <Label size={22} weight={700}>
              Your kindness journey
            </Label>
            <Pressable
              accessibilityRole="button"
              onPress={() => setAll(!all)}
              hitSlop={6}
            >
              <Label size={12}>{all ? 'Show less' : 'View all'}</Label>
            </Pressable>
          </View>
          <View style={s.history}>
            {history
              .slice(0, all ? history.length : 3)
              .map(([title, detail, coins, img]) => (
                <View key={title} style={s.entry}>
                  <Icon source={img} size={30} />
                  <View style={{ flex: 1 }}>
                    <Label weight={600}>{title}</Label>
                    <Label size={12}>{detail}</Label>
                  </View>
                  <View>
                    <Label size={18} color={p.forest}>
                      +{coins}
                    </Label>
                    <Label size={11}>coins</Label>
                  </View>
                </View>
              ))}
          </View>
        </View>
        <PrivacyControl
          key={profile.private ? 'private' : 'public'}
          enabled={ready && !profile.private}
          isPrivate={profile.private}
          onConfirm={() => save({ private: true })}
          onMakePublic={() => save({ private: false })}
        />
        {error ? <Label color={p.danger}>{error}</Label> : null}
      </ScrollView>
      {flight && (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          {Array.from({ length: 24 }, (_, i) => {
            const coin = i < 5,
              angle = i * 2.4,
              delay = coin ? i * 0.05 : 0;
            const interpolate = (a: number, b: number) =>
              animation.interpolate({
                inputRange: [delay, 0.86 + delay / 2],
                outputRange: [a, b],
                extrapolate: 'clamp',
              });
            return (
              <Animated.View
                key={i}
                style={{
                  position: 'absolute',
                  left: flight.x - 8,
                  top: flight.y - 8,
                  opacity: animation.interpolate({
                    inputRange: coin ? [0, 0.99, 1] : [0, 0.85, 1],
                    outputRange: [1, 1, 0],
                  }),
                  transform: [
                    {
                      translateX: interpolate(
                        0,
                        coin ? flight.dx : Math.cos(angle) * 100,
                      ),
                    },
                    {
                      translateY: interpolate(
                        0,
                        coin ? flight.dy : Math.sin(angle) * 85 - 30,
                      ),
                    },
                  ],
                }}
              >
                {coin ? (
                  <Icon source={art.coin} size={18} />
                ) : (
                  <View
                    style={{
                      width: 6,
                      height: 10,
                      backgroundColor: i % 2 ? p.forest : '#6bd986',
                      transform: [{ rotate: i * 29 + 'deg' }],
                    }}
                  />
                )}
              </Animated.View>
            );
          })}
        </View>
      )}
      <Modal
        visible={badge !== null || edit}
        transparent
        onRequestClose={() => {
          setBadge(null);
          setEdit(false);
        }}
      >
        <View style={s.overlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            accessibilityLabel="Close"
            onPress={() => {
              setBadge(null);
              setEdit(false);
            }}
          />
          <View style={s.dialog}>
            {badge !== null ? (
              <>
                <Medal index={badge} size={148} />
                <Label size={22} weight={700}>
                  {badges[badge][0]}
                </Label>
                <Label>{badges[badge][1]}</Label>
              </>
            ) : (
              <>
                <Label size={20}>Display name</Label>
                <TextInput
                  accessibilityLabel="Display name"
                  style={s.input}
                  value={name}
                  onChangeText={setName}
                />
              </>
            )}
            <Pressable
              accessibilityRole="button"
              style={s.button}
              onPress={() => {
                if (edit && name.trim()) save({ name: name.trim() });
                setEdit(false);
                setBadge(null);
              }}
            >
              <Label color="white">{edit ? 'Save' : 'Close'}</Label>
            </Pressable>
            {badge !== null && <BadgeConfetti />}
          </View>
        </View>
      </Modal>
    </View>
  );
}
const useStyles = themedStyles((p) =>
  StyleSheet.create({
    content: { padding: 20, gap: 24 },
    card: {
      backgroundColor: p.cream,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: '#ccd4ba',
      padding: 16,
      gap: 10,
    },
    row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    inline: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    between: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 6,
    },
    photo: {
      width: 109,
      height: 109,
      borderRadius: 40,
      borderColor: p.olive,
      borderWidth: 2,
    },
    camera: {
      position: 'absolute',
      right: 2,
      bottom: 0,
      width: 30,
      height: 30,
      borderRadius: 16,
      backgroundColor: p.forest,
      borderWidth: 2,
      borderColor: p.cream,
      alignItems: 'center',
      justifyContent: 'center',
    },
    edit: {
      alignSelf: 'flex-start',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 3,
    },
    track: { height: 8, borderRadius: 8, backgroundColor: p.mintBorder },
    fill: {
      width: '72%',
      height: 8,
      borderRadius: 8,
      backgroundColor: p.olive,
    },
    wallet: {
      backgroundColor: p.petSage,
      borderRadius: 16,
      padding: 10,
      minWidth: 132,
    },
    stat: {
      flex: 1,
      borderWidth: 1,
      borderColor: p.cardBorder,
      borderRadius: 16,
      padding: 10,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginTop: 6,
    },
    badge: { flex: 1, alignItems: 'center', paddingVertical: 10 },
    reward: {
      backgroundColor: p.mint,
      borderRadius: 14,
      padding: 12,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    button: {
      backgroundColor: p.vibrant,
      borderRadius: 12,
      paddingHorizontal: 16,
      minHeight: 40,
      justifyContent: 'center',
    },
    history: {
      marginTop: 10,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: p.cardBorder,
      overflow: 'hidden',
    },
    entry: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      padding: 12,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: p.cardBorder,
    },
    privacy: { alignItems: 'center', gap: 8 },
    visibility: {
      alignSelf: 'flex-start',
      borderRadius: 10,
      backgroundColor: p.mint,
      paddingHorizontal: 8,
      paddingVertical: 2,
    },
    privateVisibility: { backgroundColor: p.petLeaf },
    makePublic: {
      minHeight: 44,
      paddingHorizontal: 14,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: p.forest,
      justifyContent: 'center',
      alignItems: 'center',
    },
    circle: {
      width: 56,
      height: 56,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 28,
      borderWidth: 1.5,
      borderColor: p.vibrant,
      backgroundColor: p.mint,
      overflow: 'hidden',
    },
    overlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.5)',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
    },
    dialog: {
      backgroundColor: p.surface,
      borderRadius: 20,
      padding: 24,
      gap: 12,
      alignItems: 'center',
      width: '90%',
      maxWidth: 360,
    },
    input: {
      borderWidth: 1,
      borderRadius: 12,
      borderColor: p.cardBorder,
      padding: 10,
      width: '100%',
    },
  }),
);
