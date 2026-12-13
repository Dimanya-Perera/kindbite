import { BackButton } from '@/ui/BackButton';
import { ScreenBackdrop } from '@/ui/ScreenBackdrop';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Fragment, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { equipPetItem, feedPet, purchase, useWallet } from '@/shared/wallet';
import { palette } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';
import { art } from './art';
import {
  cabinet,
  catalogue,
  categoryLayers,
  type Product,
  type ShopTab,
} from './catalogue';
import { Caption, Picture } from './PetUI';

const tabs = ['food', 'dress', 'decorate'] as const;
const labels = { food: 'Food', dress: 'Dress Up', decorate: 'Decorate' };
export function ShopScreen() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const { tab: requested, mode } = useLocalSearchParams<{
    tab?: string;
    mode?: string;
  }>();
  const care = mode === 'care';
  const tab: ShopTab =
    requested === 'dress' || requested === 'decorate' ? requested : 'food';
  const wallet = useWallet();
  const [message, setMessage] = useState('');
  const [flight, setFlight] = useState<{ item: Product; y: number } | null>(
    null,
  );
  const [stageHeight, setStageHeight] = useState(0);
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  const scrollY = useRef(0);
  const motion = useRef(new Animated.Value(0)).current;
  useEffect(() => () => motion.stopAnimation(), [motion]);
  const unit = Math.min(useWindowDimensions().width, 560) / 440;
  const rect = (x: number, y: number, w: number, h: number) => ({
    position: 'absolute' as const,
    left: x * unit,
    top: y * unit,
    width: w * unit,
    height: h * unit,
  });
  const worn = catalogue.dress.find(
    (item) => item.img === wallet.equipped?.dress,
  );
  const decoration = catalogue.decorate.find(
    (item) => item.img === wallet.equipped?.decorate,
  );

  async function act(item: Product) {
    if (!wallet.ready || running.current) return;
    running.current = true;
    setBusy(true);
    setMessage('');
    try {
      const owned = wallet.owned.includes(item.img);
      if (care && tab === 'food') {
        if (!owned) throw Error('Buy this food in Shop before feeding Milo.');
        motion.setValue(0);
        setFlight({ item, y: item.y * unit - scrollY.current });
        const finished = await new Promise<boolean>((resolve) => {
          Animated.timing(motion, {
            toValue: 1,
            duration: 720,
            easing: Easing.inOut(Easing.cubic),
            useNativeDriver: Platform.OS !== 'web',
          }).start((result) => resolve(result.finished));
        });
        if (finished) {
          await feedPet(item.img);
          setMessage('Milo enjoyed the ' + item.name.toLowerCase() + '!');
        }
      } else if (care && tab !== 'food' && owned) {
        await equipPetItem(tab, item.img);
      } else if (!owned) {
        await purchase(item.img, item.price);
      }
    } catch (cause) {
      setMessage(
        cause instanceof Error ? cause.message : 'Could not use this item.',
      );
    } finally {
      setFlight(null);
      setBusy(false);
      running.current = false;
    }
  }

  return (
    <View style={[s.screen, { backgroundColor: colors.surface }]}>
      <ScreenBackdrop />
      <View
        onLayout={(event) => setStageHeight(event.nativeEvent.layout.height)}
        style={{ width: 440 * unit, flex: 1, overflow: 'hidden' }}
      >
        <Image
          source={art.foodRoomBackground}
          resizeMode="cover"
          style={[StyleSheet.absoluteFill, s.full, isDark && s.dimArtwork]}
        />
        <ScrollView
          key={tab}
          scrollEnabled={!busy}
          scrollEventThrottle={16}
          onScroll={({ nativeEvent }) => {
            scrollY.current = nativeEvent.contentOffset.y;
          }}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ height: 1460 * unit }}
        >
          {cabinet.map((layer) => (
            <Image
              key={layer.name}
              source={art[layer.img]}
              style={[
                rect(layer.x, layer.y, layer.w, layer.h),
                isDark && s.dimArtwork,
              ]}
              resizeMode="cover"
            />
          ))}
          {categoryLayers[tab].map((layer, i) => (
            <Pressable
              key={layer.name}
              accessibilityRole="tab"
              accessibilityLabel={labels[tabs[i]]}
              accessibilityState={{ selected: tab === tabs[i] }}
              onPress={() => {
                setMessage('');
                router.setParams({ tab: tabs[i] });
              }}
              style={rect(layer.x, layer.y, layer.w, layer.h)}
            >
              <Image
                source={art[layer.img]}
                style={s.full}
                resizeMode="stretch"
              />
            </Pressable>
          ))}
          {catalogue[tab].map((item) => {
            const owned = wallet.owned.includes(item.img);
            const usingFood = care && tab === 'food';
            const equipped =
              care && tab !== 'food' && wallet.equipped?.[tab] === item.img;
            const verb = tab === 'dress' ? 'Wear ' : 'Place ';
            const label = usingFood
              ? owned
                ? 'Feed Milo ' + item.name
                : item.name + ' — buy in Shop first'
              : equipped
                ? item.name + ' equipped'
                : care && owned
                  ? verb + item.name
                  : owned
                    ? item.name + ' purchased'
                    : 'Buy ' + item.name + ' for ' + item.price + ' coins';
            const disabled =
              !wallet.ready ||
              busy ||
              equipped ||
              (usingFood && !owned) ||
              (!care && owned);
            const artwork = (
              <Image
                source={art[item.img]}
                style={s.full}
                resizeMode="contain"
              />
            );
            return (
              <Fragment key={item.img}>
                {usingFood ? (
                  <Pressable
                    disabled={disabled}
                    accessibilityRole="button"
                    accessibilityLabel={'Feed from shelf: ' + item.name}
                    onPress={() => void act(item)}
                    style={rect(item.x, item.y, item.w, item.h)}
                  >
                    {artwork}
                  </Pressable>
                ) : (
                  <View style={rect(item.x, item.y, item.w, item.h)}>
                    {artwork}
                  </View>
                )}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={label}
                  disabled={disabled}
                  onPress={() => void act(item)}
                  hitSlop={{ top: 5, bottom: 5 }}
                  style={[rect(item.bx, item.by, 88, 32), s.price]}
                >
                  <PurchaseFace owned={owned} price={item.price} unit={unit} />
                </Pressable>
              </Fragment>
            );
          })}
        </ScrollView>
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Image
            accessibilityLabel="Podium"
            source={art.foodPodium}
            style={{
              position: 'absolute',
              bottom: -22 * unit,
              left: 0,
              width: 171 * unit,
              height: 90 * unit,
            }}
            resizeMode="stretch"
          />
          <Image
            accessibilityLabel="Milo"
            source={
              worn?.img === 'dressRedBandanaScarf'
                ? art.wornPuppy
                : art.foodPuppy
            }
            style={{
              position: 'absolute',
              bottom: 27 * unit,
              left: 5 * unit,
              width: 160 * unit,
              height: 252 * unit,
            }}
            resizeMode="cover"
          />
        </View>
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          {worn && worn.img !== 'dressRedBandanaScarf' && (
            <Image
              source={art[worn.img]}
              accessibilityLabel={worn.name + ' equipped'}
              resizeMode="contain"
              style={{
                position: 'absolute',
                left: 51 * unit,
                bottom: 89 * unit,
                width: 70 * unit,
                height: 65 * unit,
              }}
            />
          )}
          {decoration && (
            <Image
              source={art[decoration.img]}
              accessibilityLabel={decoration.name + ' placed'}
              resizeMode="contain"
              style={{
                position: 'absolute',
                left: 164 * unit,
                bottom: 11 * unit,
                width: 80 * unit,
                height: 82 * unit,
              }}
            />
          )}
          {flight && (
            <Animated.Image
              accessibilityLabel="Feeding Milo"
              source={art[flight.item.img]}
              resizeMode="contain"
              style={{
                position: 'absolute',
                left: 57 * unit,
                bottom: 116 * unit,
                width: 50 * unit,
                height: 50 * unit,
                opacity: motion.interpolate({
                  inputRange: [0, 0.83, 1],
                  outputRange: [1, 1, 0],
                }),
                transform: [
                  {
                    translateX: motion.interpolate({
                      inputRange: [0, 1],
                      outputRange: [(flight.item.x - 57) * unit, 0],
                    }),
                  },
                  {
                    translateY: motion.interpolate({
                      inputRange: [0, 1],
                      outputRange: [flight.y - (stageHeight - 166 * unit), 0],
                    }),
                  },
                  {
                    scale: motion.interpolate({
                      inputRange: [0, 1],
                      outputRange: [1.1, 0.22],
                    }),
                  },
                ],
              }}
            />
          )}
        </View>
        <View style={s.back}>
          <BackButton
            label="Back to Milo’s room"
            onPress={() => router.dismissTo('/pet')}
          />
        </View>
        {!!(message || wallet.error || (care && tab === 'food')) && (
          <View
            pointerEvents="none"
            accessibilityLiveRegion="polite"
            style={[s.notice, { backgroundColor: colors.cream }]}
          >
            <Caption>
              {message || wallet.error || 'Feed Milo with food bought in Shop.'}
            </Caption>
          </View>
        )}
      </View>
    </View>
  );
}
function PurchaseFace({
  owned,
  price,
  unit,
}: {
  owned: boolean;
  price: number;
  unit: number;
}) {
  const turn = useRef(new Animated.Value(owned ? 1 : 0)).current;
  useEffect(() => {
    if (!owned) {
      turn.setValue(0);
      return;
    }
    const animation = Animated.timing(turn, {
      toValue: 1,
      duration: 360,
      easing: Easing.inOut(Easing.quad),
      useNativeDriver: Platform.OS !== 'web',
    });
    animation.start();
    return () => animation.stop();
  }, [owned, turn]);

  const face = (check: boolean) => ({
    opacity: turn.interpolate({
      inputRange: [0, 0.49, 0.51, 1],
      outputRange: check ? [0, 0, 1, 1] : [1, 1, 0, 0],
    }),
    transform: [
      { perspective: 350 },
      {
        rotateY: turn.interpolate({
          inputRange: [0, 1],
          outputRange: check ? ['-180deg', '0deg'] : ['0deg', '180deg'],
        }),
      },
    ],
  });

  return (
    <View style={s.full} pointerEvents="none" aria-hidden>
      <Animated.View style={[s.face, face(false)]}>
        <Picture name="dashboardGoldCoinImage" size={23 * unit} />
        <Caption size={16 * unit} weight={500} color="white">
          {price}
        </Caption>
      </Animated.View>
      <Animated.View style={[s.face, face(true)]}>
        <Caption size={16 * unit} weight={500} color="white">
          ✓
        </Caption>
      </Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', backgroundColor: palette.cream },
  dimArtwork: { opacity: 0.48 },
  face: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  full: { width: '100%', height: '100%' },
  price: {
    backgroundColor: palette.forest,
    borderRadius: 24,
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  back: { position: 'absolute', left: 7, top: 7, width: 44, height: 44 },
  notice: {
    position: 'absolute',
    top: 6,
    maxWidth: '76%',
    marginLeft: 40,
    alignSelf: 'center',
    padding: 10,
    borderRadius: 12,
  },
});
