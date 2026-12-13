import { isRole, type Role } from './roles';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { creditHandoverReward, recordCoinGift, type GiftRole } from './wallet';
import { getPreviewMeal, type MealId } from './previewMeals';
import { uuid } from 'expo';
import { useEffect, useSyncExternalStore } from 'react';

export type Collection = 'pickup' | 'delivery';
export type Stage = 'pickup' | 'delivery';
export type Claim = {
  id: string;
  method: Collection;
  mealId?: MealId;
  quantity?: number;
  etaAt?: number;
  cancelUntil: number;
  status: 'claimed' | 'accepted' | 'picked-up' | 'delivered';
  pickupCode: string;
  deliveryCode: string;
};
type Session = {
  role: Role;
  verified: boolean;
  claim: Claim | null;
  cancelledAt: number | null;
  ready: boolean;
  error: string;
};
const key = 'kindbite.meal-order.v1';
const roleKey = 'kindbite.preview-role';
let roleSelected = false;
let session: Session = {
  role: 'recipient',
  verified: false,
  claim: null,
  cancelledAt: null,
  ready: false,
  error: '',
};
const listeners = new Set<() => void>();
let loading: Promise<void> | undefined;
let queue = Promise.resolve();

function publish(change: Partial<Session>) {
  session = { ...session, ...change };
  listeners.forEach((listener) => listener());
}
function load() {
  return (loading ??= AsyncStorage.multiGet([key, roleKey])
    .then(([[, value], [, savedRole]]) => {
      publish({
        ...(!roleSelected && isRole(savedRole)
          ? { role: savedRole, verified: savedRole === 'recipient' }
          : {}),
        claim: value ? JSON.parse(value) : null,
        ready: true,
        error: '',
      });
    })
    .catch(() => {
      loading = undefined;
      publish({ error: 'Could not load the order.' });
    }));
}
function update(change: (claim: Claim | null) => Claim | null) {
  const task = queue.then(async () => {
    await load();
    if (!session.ready) throw Error(session.error);
    const claim = change(session.claim);
    await AsyncStorage.setItem(key, JSON.stringify(claim));
    publish({ claim });
    return claim;
  });
  queue = task.then(
    () => {},
    () => {},
  );
  return task;
}
// Preview roles share one local order while live account and dispatch services are pending.
export function enterRolePreview(role: Role) {
  if (roleSelected && session.role === role) return;
  roleSelected = true;
  publish({ role, verified: role === 'recipient' });
  void AsyncStorage.setItem(roleKey, role).catch(() => {});
}

export async function confirmClaim(method: Collection, mealId: MealId, quantity: number) {
  await update((claim) => {
    if (!session.verified || claim) throw Error('This meal cannot be claimed.');
    const { stock } = getPreviewMeal(mealId);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > stock) {
      throw Error('Choose a quantity between 1 and ' + stock + '.');
    }
    const id = uuid.v4();
    return {
      id: 'KB-' + id.slice(0, 8).toUpperCase(),
      method,
      mealId,
      quantity,
      status: 'claimed',
      cancelUntil: Date.now() + 180_000,
      pickupCode: uuid.v4(),
      deliveryCode: uuid.v4(),
    };
  });
  publish({ cancelledAt: null });
}
export async function acceptDelivery(orderId: string) {
  await update((claim) => {
    if (session.role !== 'volunteer' || claim?.id !== orderId ||
        claim.method !== 'delivery' || claim.status !== 'claimed') {
      throw Error('This delivery is no longer available to accept.');
    }
    const minutes = getPreviewMeal(claim.mealId).minutes;
    return { ...claim, status: 'accepted', etaAt: Date.now() + minutes * 2 * 60_000 };
  });
}

export async function sendOrderGift(orderId: string, to: GiftRole, coins: number) {
  await load();
  const claim = session.claim;
  if (session.role !== 'recipient' || !claim || claim.id !== orderId ||
      claim.status !== 'delivered' || (to === 'volunteer' && claim.method !== 'delivery')) {
    throw Error('Gifts are available after a confirmed handover.');
  }
  await recordCoinGift(orderId, to, coins);
}

export async function cancelClaim() {
  await update((claim) => {
    if (!claim || (claim.status !== 'claimed' && claim.status !== 'accepted') || Date.now() >= claim.cancelUntil) {
      throw Error('This order can no longer be cancelled.');
    }
    return null;
  });
  publish({ cancelledAt: Date.now() });
}
export function dismissCancellation(cancelledAt: number) {
  if (session.cancelledAt === cancelledAt) publish({ cancelledAt: null });
}
export function handoverCode(claim: Claim, stage: Stage) {
  return (
    'kindbite:' +
    claim.id +
    ':' +
    stage +
    ':' +
    (stage === 'pickup' ? claim.pickupCode : claim.deliveryCode)
  );
}
export async function verifyHandover(
  orderId: string,
  stage: Stage,
  code: string,
  checklistComplete: boolean,
) {
  const verified = await update((claim) => {
    if (!claim || claim.id !== orderId)
      throw Error('This order is no longer available.');
    if (code.trim() !== handoverCode(claim, stage))
      throw Error('That code does not match this order and step.');
    if (stage === 'pickup') {
      if (claim.method === 'delivery' && claim.status === 'claimed')
        throw Error('Accept this delivery before confirming pickup.');
      if (claim.status !== (claim.method === 'delivery' ? 'accepted' : 'claimed'))
        throw Error('Pickup is already confirmed.');
      if (claim.method === 'delivery' && !checklistComplete)
        throw Error('Complete the pickup checklist first.');
      return {
        ...claim,
        status: claim.method === 'pickup' ? 'delivered' : 'picked-up',
        etaAt: claim.method === 'delivery'
          ? Date.now() + getPreviewMeal(claim.mealId).minutes * 60_000
          : undefined,
      };
    }
    if (claim.method !== 'delivery' || claim.status !== 'picked-up')
      throw Error(
        'Confirm pickup before delivery. A completed delivery cannot be scanned again.',
      );
    return { ...claim, status: 'delivered' };
  });
  if (verified?.status === 'delivered') {
    // Receipts retry safely if local wallet storage briefly fails.
    await creditHandoverReward(verified.id).catch(() => {});
  }
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
export function useRecipientSession() {
  useEffect(() => {
    void load();
  }, []);
  return useSyncExternalStore(
    subscribe,
    () => session,
    () => session,
  );
}
