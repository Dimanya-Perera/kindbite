import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useSyncExternalStore } from 'react';

export type GiftRole = 'donor' | 'volunteer';
type CoinGift = { orderId: string; to: GiftRole; coins: number };
export const giftAmounts = [10, 20, 50] as const;

type Wallet = {
  coinGifts?: CoinGift[];
  coins: number;
  owned: string[];
  level: number;
  xp: number;
  celebrating: boolean;
  rewardedOrders?: string[];
  equipped?: Partial<Record<'dress' | 'decorate', string>>;
};
const storageKey = 'kindbite.wallet.v1';
let wallet: Wallet = {
  coins: 1189,
  owned: [],
  level: 5,
  xp: 360,
  celebrating: false,
};
let ready = false;
let failure = '';
let snapshot = { ...wallet, ready, error: failure };
const subscribers = new Set<() => void>();
let loading: Promise<void> | undefined;
let queue = Promise.resolve();

function publish() {
  snapshot = { ...wallet, ready, error: failure };
  subscribers.forEach((listener) => listener());
}
function load() {
  if (!loading)
    loading = (async () => {
      const saved = await AsyncStorage.getItem(storageKey);
      if (saved) wallet = JSON.parse(saved);
      else {
        const legacy = JSON.parse(
          (await AsyncStorage.getItem('kindbite.profile.v1')) ?? '{}',
        );
        wallet = {
          ...wallet,
          coins: legacy.coins ?? (legacy.claimed ? 1239 : 1189),
        };
        await AsyncStorage.setItem(storageKey, JSON.stringify(wallet));
      }
      ready = true;
      publish();
    })().catch(() => {
      failure = 'Could not load your coins.';
      publish();
      loading = undefined;
    });
  return loading;
}
function subscribe(listener: () => void) {
  subscribers.add(listener);
  return () => {
    subscribers.delete(listener);
  };
}
export function useWallet() {
  useEffect(() => {
    void load();
  }, []);
  return useSyncExternalStore(
    subscribe,
    () => snapshot,
    () => snapshot,
  );
}
function update(change: (previous: Wallet) => Wallet) {
  const task = queue.then(async () => {
    await load();
    if (!ready) throw Error(failure);
    const next = change(wallet);
    if (next === wallet) return;
    await AsyncStorage.setItem(storageKey, JSON.stringify(next));
    wallet = next;
    publish();
  });
  queue = task.catch(() => {});
  return task;
}
export const creditProfileReward = () =>
  update((w) => ({ ...w, coins: w.coins + 50 }));
export const handoverReward = 20;
export const creditHandoverReward = (orderId: string) =>
  update((w) => {
    const rewardedOrders = w.rewardedOrders ?? [];
    if (rewardedOrders.includes(orderId)) return w;
    return {
      ...w,
      coins: w.coins + handoverReward,
      rewardedOrders: [...rewardedOrders, orderId],
    };
  });
export const recordCoinGift = (orderId: string, to: GiftRole, coins: number) =>
  update((w) => {
    const coinGifts = w.coinGifts ?? [];
    if (coinGifts.some((gift) => gift.orderId === orderId && gift.to === to)) return w;
    if (!giftAmounts.some((amount) => amount === coins)) throw Error('Choose a gift amount.');
    if (w.coins < coins) throw Error('Not enough Kindness Coins.');
    return { ...w, coins: w.coins - coins, coinGifts: [...coinGifts, { orderId, to, coins }] };
  });

export const purchase = (id: string, price: number) =>
  update((w) => {
    if (w.owned.includes(id)) return w;
    if (price > w.coins) throw Error('Not enough Kindness Coins.');
    return { ...w, coins: w.coins - price, owned: [...w.owned, id] };
  });
function gainPetExperience(w: Wallet): Wallet {
  if (w.celebrating) return w;
  const xp = w.xp + 35;
  const threshold = w.level === 5 ? 500 : 1000;
  return xp < threshold
    ? { ...w, xp }
    : {
        ...w,
        level: w.level + 1,
        xp: xp - threshold,
        celebrating: true,
        coins: w.coins + 50,
      };
}

export const careForPet = () => update(gainPetExperience);

export const feedPet = (id: string) =>
  update((w) => {
    if (!w.owned.includes(id))
      throw Error('Buy this food in Shop before feeding Milo.');
    return gainPetExperience({
      ...w,
      owned: w.owned.filter((item) => item !== id),
    });
  });

export const equipPetItem = (category: 'dress' | 'decorate', id: string) =>
  update((w) => {
    if (!w.owned.includes(id)) throw Error('Buy this item before using it.');
    if (w.equipped?.[category] === id) return w;
    return { ...w, equipped: { ...w.equipped, [category]: id } };
  });

export const finishCelebration = () =>
  update((w) => ({ ...w, celebrating: false }));
