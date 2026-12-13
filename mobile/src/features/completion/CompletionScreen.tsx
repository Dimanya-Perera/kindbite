import AsyncStorage from '@react-native-async-storage/async-storage';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState, type PropsWithChildren } from 'react';
import {
  Image,
  Modal,
  Pressable,
  TextInput,
  View,
} from 'react-native';
import { BackdropScrollView } from '@/ui/ScreenBackdrop';
import { AppText, Button } from '@/ui';
import { getPreviewMeal, formatMealQuantity } from '@/shared/previewMeals';
import { themedStyles, useTheme } from '@/ui/ThemeProvider';
import { fontKey } from '@/ui/theme';
import { missions, missionRunKey } from '../volunteer/missions';
import { isRole, type Role } from '@/shared/roles';

import { sendOrderGift, useRecipientSession, type Claim } from '@/shared/recipientSession';
import { creditHandoverReward, giftAmounts, handoverReward, useWallet, type GiftRole } from '@/shared/wallet';

const heroes = {
  recipient: require('./assets/HappyPuppyWithHeart.png'),
  volunteer: require('./assets/BunnyOriginalArtwork.png'),
  donor: require('./assets/PenguOriginalArtwork.png'),
};
const avatar = require('./assets/RecipientAvatar.png');
const choices = [
  'Thank you so much! 💚',
  'You made my day!',
  'Grateful for your kindness',
  'Custom message',
];
type Feedback = {
  message?: string;
  stars?: number;
  second?: number;
  note?: string;
  review?: string;
};
const feedbackKey = (order: string, role: Role) =>
  'kindbite.completion.' + order + '.' + role;

function Panel({
  children,
  warm = false,
}: PropsWithChildren<{ warm?: boolean }>) {
  const s = useStyles();
  return <View style={[s.card, warm && s.warm]}>{children}</View>;
}
function Coins({ credited }: { credited: boolean }) {
  const s = useStyles();
  return (
    <View style={s.coins}>
      <Image source={require('./assets/GoldCoinImage.png')} style={s.coin} />
      <View style={s.flex}>
        <AppText role="subheading" tone="brand">
          {credited ? '+' + handoverReward + ' coins' : 'Reward pending'}
        </AppText>
        <AppText role="caption" tone="muted">
          {credited
            ? 'Added to your Kindness Coins balance.'
            : 'The wallet reward is being processed.'}
        </AppText>
      </View>
    </View>
  );
}
function Stars({
  label,
  value,
  onChange,
  disabled,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  disabled: boolean;
}) {
  const s = useStyles();
  return (
    <View style={s.stack}>
      <AppText>{label}</AppText>
      <View style={s.starRow}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Pressable
            key={n}
            accessibilityRole="button"
            accessibilityLabel={label + ' ' + n + ' stars'}
            accessibilityState={{ selected: value === n, disabled }}
            disabled={disabled}
            onPress={() => onChange(n)}
            style={s.starTarget}
          >
            <Image
              style={s.star}
              source={
                n <= value
                  ? require('./assets/Star1.png')
                  : require('./assets/Star5.png')
              }
            />
          </Pressable>
        ))}
      </View>
    </View>
  );
}
export function CompletionScreen() {
  const { role, order, donation, name, quantity, type, demo } = useLocalSearchParams<{
    role?: string;
    order?: string;
    donation?: string;
    name?: string;
    quantity?: string;
    type?: string;
    demo?: string;
  }>();
  const { claim, ready, error, role: activeRole } = useRecipientSession();
  if (role === 'donor' && donation === 'confirmed' && name && quantity) {
    return (
      <DonationSuccess
        name={Array.isArray(name) ? name[0] : name}
        quantity={Array.isArray(quantity) ? quantity[0] : quantity}
        type={Array.isArray(type) ? type[0] : type}
      />
    );
  }
  if (role === 'volunteer' && order && missions.some(mission => mission.id === order))
    return <MissionReceipt key={order} order={order} />;
  if (!ready) return <AppText>{error || 'Loading order…'}</AppText>;
  if (demo === 'delivery' && role === 'recipient' && activeRole === 'recipient' &&
      claim?.method === 'delivery' && claim.id === order && claim.status !== 'delivered') {
    return <DeliveryDemoSuccess claim={claim} />;
  }
  if (
    !isRole(role) ||
    !claim ||
    order !== claim.id ||
    claim.status !== 'delivered' ||
    (role === 'volunteer' && claim.method !== 'delivery')
  )
    return <Redirect href="/home" />;
  return <Receipt key={claim.id + role} role={role} order={claim.id} rewardEligible delivery={claim.method === 'delivery'} />;
}

function DeliveryDemoSuccess({ claim }: { claim: Claim }) {
  const router = useRouter();
  const s = useStyles();
  const meal = getPreviewMeal(claim.mealId);
  return (
    <BackdropScrollView style={s.page} contentContainerStyle={s.content}>
      <View style={s.hero}>
        <Image source={heroes.recipient} resizeMode="contain" style={s.pet} />
        <AppText role="pageHeading" tone="brand" accessibilityRole="header">Thank you!</AppText>
        <AppText role="subheading">Demo delivery complete</AppText>
        <AppText tone="muted">{meal.name} · {formatMealQuantity(meal, claim.quantity)}</AppText>
      </View>
      <Button onPress={() => router.dismissTo('/home/recipient')}>Back to Home</Button>
      <Button variant="outlined" onPress={() => router.dismissTo('/recipient/delivery')}>Back to delivery status</Button>
    </BackdropScrollView>
  );
}

function DonationSuccess({
  name,
  quantity,
  type,
}: {
  name?: string;
  quantity?: string;
  type?: string;
}) {
  const router = useRouter();
  const s = useStyles();

  return (
    <BackdropScrollView style={s.page} contentContainerStyle={s.donationContent}>
      <View style={s.donationHero}>
        <View style={s.donationConfetti} accessible={false}>
          <View style={[s.confettiDot, s.confettiOne]} />
          <View style={[s.confettiDot, s.confettiTwo]} />
          <View style={[s.confettiDot, s.confettiThree]} />
          <View style={[s.confettiDot, s.confettiFour]} />
          <View style={[s.confettiDot, s.confettiFive]} />
        </View>
        <View style={s.donationPetFrame}>
          <Image
            source={heroes.donor}
            resizeMode="contain"
            style={s.donationPet}
            accessibilityLabel="Happy penguin"
          />
        </View>
      </View>

      <AppText role="pageHeading" tone="brand">
        Congratulations!
      </AppText>
      <AppText role="secondaryBody" tone="muted">
        Your donation has made a difference. Thank you for sharing kindness!
      </AppText>

      <View style={s.donationSummary}>
        <View style={s.donationSummaryHeader}>
          <AppText role="subheading">Donation summary</AppText>
          <View style={s.confirmedBadge}>
            <AppText role="caption" tone="brand">Successfully Confirmed</AppText>
          </View>
        </View>
        <View style={s.donationSummaryRow}>
          <View style={s.flex}>
            <AppText role="secondaryBody" tone="brand">{name}</AppText>
            <AppText role="caption" tone="muted">{type === 'prepared' ? 'Prepared Food' : 'Packaged Food'}</AppText>
          </View>
          <View style={s.donationQuantity}>
            <AppText role="caption" tone="muted">Quantity donated</AppText>
            <AppText role="secondaryBody" tone="brand">{quantity}</AppText>
          </View>
        </View>
      </View>

      <AppText tone="muted">Order rewards are available after the handover is confirmed.</AppText>
      <Button onPress={() => router.replace('/food-map')}>Back to Map</Button>
      <Button variant="outlined" onPress={() => router.replace('/surplus/history')}>View Donation History</Button>
    </BackdropScrollView>
  );
}

function MissionReceipt({ order }: { order: string }) {
  const [confirmed, setConfirmed] = useState<boolean | null>(null);
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(missionRunKey(order)).then(raw => {
      const run = JSON.parse(raw ?? 'null');
      if (active) setConfirmed(run?.handover === 'delivery' && run.verified === 'delivery');
    }).catch(() => { if (active) setConfirmed(false); });
    return () => { active = false; };
  }, [order]);
  if (confirmed === null) return null;
  if (!confirmed) return <Redirect href="/home/volunteer" />;
  return <Receipt role="volunteer" order={order} />;
}
function GiftPanel({ order, delivery }: { order: string; delivery: boolean }) {
  const wallet = useWallet();
  const [to, setTo] = useState<GiftRole>('donor');
  const [coins, setCoins] = useState<number>(giftAmounts[0]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const gifts = wallet.coinGifts?.filter((gift) => gift.orderId === order) ?? [];
  const sent = gifts.some((gift) => gift.to === to);
  return (
    <Panel>
      <AppText role="sectionHeading">Send a coin gift</AppText>
      <AppText tone="muted">{wallet.ready ? wallet.coins.toLocaleString() + ' Kindness Coins available' : 'Loading coin balance…'}</AppText>
      {gifts.map((gift) => (
        <AppText key={gift.to} accessibilityLiveRegion="polite">
          Sent {gift.coins} coins to the {gift.to}.
        </AppText>
      ))}
      {delivery && (['donor', 'volunteer'] as const).map((role) => (
        <Button
          key={role}
          variant={to === role ? 'mintToggle' : 'outlined'}
          disabled={sending}
          onPress={() => { setTo(role); setError(''); }}
        >
          {role === 'donor' ? 'Gift to donor' : 'Gift to volunteer'}
        </Button>
      ))}
      {!sent && giftAmounts.map((amount) => (
        <Button key={amount} variant={coins === amount ? 'mintToggle' : 'outlined'}
          disabled={sending} onPress={() => { setCoins(amount); setError(''); }}>
          {amount + ' coins'}
        </Button>
      ))}
      {!sent && (
        <Button
          disabled={!wallet.ready || sending}
          onPress={async () => {
            setSending(true);
            setError('');
            try {
              await sendOrderGift(order, to, coins);
            } catch (cause) {
              setError(cause instanceof Error ? cause.message : 'Could not send the coin gift.');
            } finally {
              setSending(false);
            }
          }}
        >{'Send ' + coins + ' coins to the ' + to}</Button>
      )}
      {error || wallet.error ? <AppText tone="danger" accessibilityLiveRegion="polite">{error || wallet.error}</AppText> : null}
    </Panel>
  );
}

function Receipt({ role, order, rewardEligible = false, delivery = false }: {
  role: Role; order: string; rewardEligible?: boolean; delivery?: boolean;
}) {
  const router = useRouter(),
    s = useStyles(),
    { colors } = useTheme(),
    recipient = role === 'recipient';
  const { coinGifts } = useWallet();
  const receivedGift = coinGifts?.find((gift) => gift.orderId === order && gift.to === role);
  const [credited, setCredited] = useState(false);
  const [rewardError, setRewardError] = useState(false);
  const [rewardAttempt, setRewardAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    if (!rewardEligible) return;
    creditHandoverReward(order)
      .then(() => {
        if (active) setCredited(true);
      })
      .catch(() => {
        if (active) setRewardError(true);
      });
    return () => {
      active = false;
    };
  }, [order, rewardAttempt, rewardEligible]);
  const [ready, setReady] = useState(false),
    [privateRecipient, setPrivateRecipient] = useState(true),
    [saved, setSaved] = useState<Feedback>({}),
    [fromRecipient, setFromRecipient] = useState<Feedback>({});
  const [choice, setChoice] = useState(choices[0]),
    [custom, setCustom] = useState(''),
    [note, setNote] = useState(''),
    [stars, setStars] = useState(4),
    [second, setSecond] = useState(0);
  const [saving, setSaving] = useState(false),
    [error, setError] = useState(''),
    [reviewOpen, setReviewOpen] = useState(false),
    [review, setReview] = useState('');
  useEffect(() => {
    let active = true;
    AsyncStorage.multiGet([
      feedbackKey(order, role),
      'kindbite.profile.v1',
      ...(recipient ? [] : [feedbackKey(order, 'recipient')]),
    ])
      .then((rows) => {
        if (!active) return;
        const feedback: Feedback = JSON.parse(rows[0][1] ?? '{}');
        setSaved(feedback);
        setStars(feedback.stars ?? 4);
        setSecond(feedback.second ?? 0);
        setNote(feedback.note ?? '');
        setReview(feedback.review ?? '');
        setPrivateRecipient(!!JSON.parse(rows[1][1] ?? '{}').private);
        setFromRecipient(recipient ? feedback : JSON.parse(rows[2][1] ?? '{}'));
        setReady(true);
      })
      .catch(() => {
        if (active) setError('Could not load this receipt.');
      });
    return () => {
      active = false;
    };
  }, [order, role, recipient]);
  const home = () =>
    router.dismissTo({ pathname: '/home/[role]', params: { role } });
  async function save(change: Feedback) {
    if (!ready || saving) return;
    setSaving(true);
    setError('');
    try {
      const next = { ...saved, ...change };
      await AsyncStorage.setItem(
        feedbackKey(order, role),
        JSON.stringify(next),
      );
      setSaved(next);
      if (change.review) setReviewOpen(false);
    } catch {
      setError('Could not save. Please try again.');
    } finally {
      setSaving(false);
    }
  }
  const message = choice === choices[3] ? custom.trim() : choice;
  const input = (
    label: string,
    value: string,
    onChange: (v: string) => void,
    disabled = false,
  ) => (
    <TextInput
      multiline
      accessibilityLabel={label}
      placeholder={label}
      placeholderTextColor={colors.captionSlate}
      value={value}
      onChangeText={onChange}
      editable={!disabled}
      style={s.input}
    />
  );
  return (
    <BackdropScrollView style={s.page} contentContainerStyle={s.content}>
      <View style={s.between}>
        <View style={s.status}>
          <Image
            source={require('./assets/CompletedIcon.png')}
            style={s.small}
          />
          <AppText role="caption" tone="brand">
            Order Completed
          </AppText>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Skip"
          onPress={home}
          style={s.skip}
        >
          <AppText tone="muted">Skip &gt;&gt;</AppText>
        </Pressable>
      </View>
      <View style={s.hero}>
        <View style={s.heroRow}>
          <Image
            source={heroes[role]}
            resizeMode="contain"
            style={[s.pet, !recipient && s.petCircle]}
          />
          {!recipient && !privateRecipient && (
            <Image source={avatar} style={s.avatar} />
          )}
        </View>
        <AppText role="pageHeading" tone="brand">
          Your meal has arrived!
        </AppText>
        <AppText role="subheading">
          Delivered safely, shared with kindness. 💚
        </AppText>
        <AppText role="secondaryBody" tone="muted">
          We hope you enjoy your meal. Someone made this possible through a
          little act of kindness.
        </AppText>
      </View>
      <AppText role="caption">Order {order}</AppText>
      <Panel warm>
        <AppText role="subheading" tone="brand">
          Your kindness rewards
        </AppText>
        {rewardEligible ? <Coins credited={credited} /> : <AppText>This practice mission is complete.</AppText>}
        {rewardError && (
          <Button
            variant="outlined"
            onPress={() => {
              setRewardError(false);
              setRewardAttempt((n) => n + 1);
            }}
          >
            Retry wallet reward
          </Button>
        )}
      </Panel>
      {recipient && rewardEligible && <GiftPanel order={order} delivery={delivery} />}
      {recipient ? (
        <Panel>
          <AppText role="sectionHeading">Send a little appreciation</AppText>
          <AppText tone="muted">
            Thank the people who helped make this delivery possible.
          </AppText>
          <View style={s.mint}>
            <AppText role="subheading" tone="brand">
              Send a thank-you
            </AppText>
            <AppText role="caption">
              Choose a message or send a kind note to your donor and volunteer.
            </AppText>
            {saved.message ? (
              <AppText>{saved.message}</AppText>
            ) : (
              <>
                <View style={s.wrap}>
                  {choices.map((v) => (
                    <Pressable
                      key={v}
                      accessibilityRole="button"
                      accessibilityState={{ selected: v === choice }}
                      onPress={() => setChoice(v)}
                      style={[s.chip, v === choice && s.selected]}
                    >
                      <AppText
                        role="caption"
                        tone={v === choice ? 'inverse' : 'default'}
                      >
                        {v}
                      </AppText>
                    </Pressable>
                  ))}
                </View>
                {choice === choices[3] &&
                  input(
                    'Write your custom thank-you message…',
                    custom,
                    setCustom,
                  )}
              </>
            )}
            <Button
              variant="forest"
              disabled={!ready || saving || !!saved.message || !message}
              onPress={() => save({ message })}
            >
              {saved.message ? 'Thank-you sent' : 'Send Thank-You'}
            </Button>
          </View>
          <Stars
            label="How was your experience?"
            value={stars}
            onChange={setStars}
            disabled={!!saved.stars}
          />
          {input(
            'Write a kind note for your donor and volunteer…',
            note,
            setNote,
            !!saved.stars,
          )}
          <Button
            disabled={!ready || saving || !!saved.stars}
            onPress={() => save({ stars, note })}
          >
            {saved.stars ? 'Rating submitted' : 'Submit Rating'}
          </Button>
        </Panel>
      ) : (
        <>
          <Panel>
            <AppText role="sectionHeading">They appreciate you!</AppText>
            <AppText tone="muted">
              Thank-you messages from the recipient for{' '}
              {role === 'donor'
                ? 'your generous donation.'
                : 'delivering their meal.'}
            </AppText>
            <View style={s.mint}>
              <View style={s.row}>
                {!privateRecipient && (
                  <Image source={avatar} style={s.smallAvatar} />
                )}
                <View style={s.flex}>
                  <AppText tone="brand">Message from your recipient</AppText>
                  <AppText role="caption">Handover confirmed</AppText>
                </View>
              </View>
              <View style={s.quote}>
                <AppText>
                  {fromRecipient.message ?? 'No thank-you message yet.'}
                </AppText>
              </View>
              {receivedGift && (
                <AppText role="subheading" tone="brand">
                  +{receivedGift.coins} Kindness Coins gifted by your recipient
                </AppText>
              )}
              {role === 'donor' &&
                !privateRecipient &&
                fromRecipient.review && (
                  <AppText>★ {fromRecipient.review}</AppText>
                )}
            </View>
          </Panel>
          <Panel>
            <AppText role="sectionHeading">How was your experience?</AppText>
            <AppText tone="muted">
              {role === 'donor'
                ? 'Rate the volunteer who completed this delivery.'
                : 'Rate your experience with the donor and recipient.'}
            </AppText>
            <View style={s.rating}>
              <Stars
                label={
                  role === 'donor' ? 'Rate the volunteer' : 'Rate the donor'
                }
                value={stars}
                onChange={setStars}
                disabled={!!saved.stars}
              />
            </View>
            {role === 'volunteer' && (
              <View style={s.rating}>
                <Stars
                  label="Rate the recipient (Optional)"
                  value={second}
                  onChange={setSecond}
                  disabled={!!saved.stars}
                />
              </View>
            )}
            {input(
              'Add an optional feedback note…',
              note,
              setNote,
              !!saved.stars,
            )}
            <Button
              disabled={!ready || saving || !!saved.stars}
              onPress={() => save({ stars, second, note })}
            >
              {saved.stars ? 'Rating submitted' : 'Submit Rating'}
            </Button>
          </Panel>
        </>
      )}
      {recipient && ready && !privateRecipient && (
        <Panel warm>
          <AppText>
            Appreciate the donation? Share your experience with the donor shop.
          </AppText>
          <Button onPress={() => setReviewOpen(true)}>
            {saved.review ? 'View review' : '☆ Review'}
          </Button>
        </Panel>
      )}
      {!!error && <AppText tone="danger">{error}</AppText>}
      <Modal
        visible={reviewOpen}
        transparent
        onRequestClose={() => setReviewOpen(false)}
      >
        <View style={s.scrim}>
          <View style={s.dialog}>
            <AppText role="sectionHeading">Shop review</AppText>
            {input('Write your review', review, setReview)}
            <Button
              disabled={!review.trim() || saving}
              onPress={() => save({ review: review.trim() })}
            >
              Save review
            </Button>
            <Button variant="ghost" onPress={() => setReviewOpen(false)}>
              Close
            </Button>
          </View>
        </View>
      </Modal>
    </BackdropScrollView>
  );
}
const useStyles = themedStyles(
  (c) =>
    ({
      page: { flex: 1, backgroundColor: c.surface },
      content: { padding: 20, gap: 20 },
      donationContent: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 24, gap: 16 },
      donationHero: {
        height: 210, alignItems: 'center', justifyContent: 'center', position: 'relative',
      },
      donationPetFrame: {
        width: 180, height: 180, borderRadius: 90, backgroundColor: c.softNeutral,
        alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
      },
      donationPet: { width: 170, height: 170 },
      donationConfetti: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
      confettiDot: { position: 'absolute', width: 8, height: 20, borderRadius: 4 },
      confettiOne: { left: 26, top: 62, backgroundColor: '#F59E0B', transform: [{ rotate: '-35deg' }] },
      confettiTwo: { left: 54, top: 112, backgroundColor: '#728C14', transform: [{ rotate: '30deg' }] },
      confettiThree: { right: 58, top: 52, backgroundColor: '#F59E0B', transform: [{ rotate: '35deg' }] },
      confettiFour: { right: 26, top: 112, backgroundColor: '#F59E0B', transform: [{ rotate: '-25deg' }] },
      confettiFive: { left: 92, top: 20, backgroundColor: '#16A34A', transform: [{ rotate: '45deg' }] },
      donationSummary: {
        borderWidth: 1, borderColor: c.cardBorder, borderRadius: 16,
        backgroundColor: c.mint, padding: 16, gap: 12,
      },
      donationSummaryHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
      confirmedBadge: {
        backgroundColor: c.petSage, borderRadius: 100,
        paddingHorizontal: 8, paddingVertical: 6,
      },
      donationSummaryRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
      donationQuantity: { alignItems: 'flex-end' },
      between: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
      },
      row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
      flex: { flex: 1 },
      status: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        borderWidth: 1,
        borderColor: c.mintBorder,
        backgroundColor: c.mint,
        borderRadius: 20,
        paddingHorizontal: 12,
        paddingVertical: 6,
      },
      small: { width: 16, height: 16 },
      skip: { minHeight: 44, justifyContent: 'center' },
      hero: { alignItems: 'center', gap: 8 },
      heroRow: { flexDirection: 'row', alignItems: 'center' },
      pet: { width: 170, height: 180 },
      petCircle: {
        width: 164,
        height: 164,
        borderRadius: 82,
        backgroundColor: c.navSurface,
      },
      avatar: {
        width: 96,
        height: 96,
        borderWidth: 4,
        borderColor: c.surface,
        borderRadius: 48,
        marginLeft: -18,
      },
      smallAvatar: { width: 40, height: 40, borderRadius: 20 },
      card: {
        padding: 16,
        gap: 12,
        borderColor: c.cardBorder,
        borderWidth: 1,
        borderRadius: 16,
        backgroundColor: c.surface,
      },
      warm: { backgroundColor: c.cream, borderColor: c.warmBorder },
      coins: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 14,
        backgroundColor: c.petSage,
        borderRadius: 12,
      },
      coin: { width: 34, height: 34 },
      stack: { gap: 4 },
      starRow: { flexDirection: 'row' },
      starTarget: { width: 40, minHeight: 44, justifyContent: 'center' },
      star: { width: 28, height: 28 },
      mint: {
        backgroundColor: c.mint,
        borderColor: c.mintBorder,
        borderWidth: 1,
        borderRadius: 14,
        padding: 12,
        gap: 10,
      },
      wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
      chip: {
        justifyContent: 'center',
        paddingHorizontal: 10,
        minHeight: 38,
        borderColor: c.mintBorder,
        borderWidth: 1,
        borderRadius: 9,
        backgroundColor: c.surface,
      },
      selected: { backgroundColor: c.forest },
      quote: { padding: 12, borderRadius: 12, backgroundColor: c.surface },
      rating: {
        backgroundColor: c.softNeutral,
        borderColor: c.cardBorder,
        borderWidth: 1,
        borderRadius: 12,
        padding: 12,
      },
      input: {
        backgroundColor: c.softNeutral,
        borderColor: c.cardBorder,
        borderWidth: 1,
        borderRadius: 12,
        color: c.tealInk,
        fontFamily: fontKey('Playpen Sans', 400),
        fontSize: 14,
        minHeight: 68,
        padding: 12,
        textAlignVertical: 'top',
      },
      scrim: {
        flex: 1,
        backgroundColor: '#0008',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      },
      dialog: {
        width: '100%',
        maxWidth: 400,
        padding: 20,
        gap: 12,
        borderRadius: 16,
        backgroundColor: c.surface,
      },
    }) as const,
);
