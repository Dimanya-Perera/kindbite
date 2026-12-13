import { acceptDelivery, handoverCode, useRecipientSession, verifyHandover, type Claim } from '@/shared/recipientSession';
import { formatMealQuantity, getPreviewMeal } from '@/shared/previewMeals';
import { ProfileAvatar } from '@/features/profile/ProfileAvatar';
import { ProfileFooter } from '@/features/profile/ProfileFooter';
import { BackButton } from '@/ui/BackButton';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MissionContext, missions, missionRunKey, useMission } from './missions';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { BackHandler, Image, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScreenBackdrop } from '@/ui/ScreenBackdrop';
import { RoleHomeHeader } from '@/features/home/RoleHomeChrome';
import { SideNavigation } from '@/features/profile/MenuScreen';
import { useTheme } from '@/ui/ThemeProvider';
import { palette } from '@/ui/theme';
import { VolunteerMap } from './VolunteerMap';
import { VolunteerScanner } from './VolunteerScanner';
import { Action, Badge, clockIcon, Glyph, locationIcon, Panel, ResultArtwork, VolunteerText as Label } from './VolunteerUI';

type Screen = 'mission' | 'map' | 'scanner' | 'success' | 'failed';
type Handover = 'pickup' | 'delivery';
const checklist = [
  'The packaging is sealed and undamaged.',
  'The quantity matches the donation listing.',
  'The food is within its usable time window.',
];

export function VolunteerScreen() {
  const { mission: id } = useLocalSearchParams<{ mission?: string }>();
  const mission = id === undefined ? missions[0] : missions.find(item => item.id === id);
  const { claim, ready, error } = useRecipientSession();
  if (error) return <Label>{error}</Label>;
  if (!ready) return null;
  if (!mission) return <Redirect href="/home/volunteer" />;
  const order = claim?.method === 'delivery' && getPreviewMeal(claim.mealId).id === mission.id ? claim : null;
  const assignedMission = order ? { ...mission, quantity: formatMealQuantity(mission, order.quantity) } : mission;
  return <MissionContext.Provider value={assignedMission}><MissionRun key={order?.id ?? mission.id} order={order} /></MissionContext.Provider>;
}

function MissionRun({ order }: { order: Claim | null }) {
  const mission = useMission();
  const storageKey = missionRunKey(order?.id ?? mission.id);
  const [scanError, setScanError] = useState('');
  const [pending, setPending] = useState(false);
  const [damaged, setDamaged] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const router = useRouter();
  const { colors } = useTheme();
  const [screen, setScreen] = useState<Screen>('mission');
  const [handover, setHandover] = useState<Handover>('pickup');
  const [verified, setVerified] = useState<Handover | null>(null);
  const [inspection, setInspection] = useState<boolean[]>([]);
  const [showInspection, setShowInspection] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scannedAt, setScannedAt] = useState<Date | null>(null);
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(storageKey).then(raw => {
      if (!active) return;
      if (raw !== null) {
        try {
          const run = JSON.parse(raw);
          if (!['mission', 'map', 'scanner', 'success', 'failed'].includes(run.screen) ||
            !['pickup', 'delivery'].includes(run.handover) ||
            ![null, 'pickup', 'delivery'].includes(run.verified) ||
            !Array.isArray(run.inspection) || !run.inspection.every((value: unknown) => typeof value === 'boolean')) {
            throw new Error('Invalid saved run');
          }
          setScreen(run.screen);
          setHandover(run.handover);
          setVerified(run.verified);
          setInspection(run.inspection);
          setShowInspection(run.showInspection === true);
          setScannedAt(run.scannedAt ? new Date(run.scannedAt) : null);
        } catch {
          setDamaged(true);
          return;
        }
      }
      if (order?.status === 'delivered') {
        setHandover('delivery');
        setVerified('delivery');
        setScreen('success');
      } else if (order?.status === 'picked-up') {
        setVerified('pickup');
        if (!raw || JSON.parse(raw).verified !== 'pickup') {
          setScreen('map');
          setHandover('delivery');
          setShowInspection(false);
        }
      }
      setLoaded(true);
    }).catch(() => { if (active) setStorageError(true); });
    return () => { active = false; };
  }, [storageKey]);

  useEffect(() => {
    if (!loaded) return;
    const snapshot = JSON.stringify({ screen, handover, verified, inspection, showInspection, scannedAt });
    AsyncStorage.setItem(storageKey, snapshot).catch(() => setStorageError(true));
  }, [loaded, storageKey, screen, handover, verified, inspection, showInspection, scannedAt]);

  const pickup = handover === 'pickup';
  const confirmed = verified === 'delivery';
  const currentHandoverVerified = verified === handover;
  const inspected = checklist.every((_, index) => inspection[index]);
  const result = screen === 'success' || screen === 'failed';
  const volunteerHome = () => router.dismissTo({ pathname: '/home/[role]', params: { role: 'volunteer' } });

  function openScanner() {
    if (currentHandoverVerified) {
      setScreen('success');
      return;
    }
    if (pickup && !inspected) {
      setShowInspection(true);
      return;
    }
    setScreen('scanner');
  }

  async function claimMission() {
    if (pending) return;
    setPending(true);
    setScanError('');
    try {
      if (order?.status === 'claimed') await acceptDelivery(order.id);
      setScreen('map');
    } catch (cause) {
      setScanError(cause instanceof Error ? cause.message : 'Could not accept delivery.');
    } finally {
      setPending(false);
    }
  }

  async function readSample(valid: boolean) {
    if (pending) return;
    if (screen !== 'scanner' || (pickup && !inspected) || currentHandoverVerified) return;
    setScanError('');
    if (valid && order) {
      setPending(true);
      try {
        await verifyHandover(order.id, handover, handoverCode(order, handover), inspected);
      } catch (cause) {
        setScanError(cause instanceof Error ? cause.message : 'Could not confirm handover.');
        return;
      } finally {
        setPending(false);
      }
    }
    setScannedAt(new Date());
    if (valid) setVerified(handover);
    setScreen(valid ? 'success' : 'failed');
  }

  function continueAfterScan() {
    if (screen !== 'success' || !currentHandoverVerified) return;
    if (pickup) {
      setHandover('delivery');
      setScreen('map');
    } else if (confirmed) {
      router.push({ pathname: '/completion', params: { role: 'volunteer', order: order?.id ?? mission.id } });
    }
  }

  useEffect(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      if (menuOpen) setMenuOpen(false);
      else if (screen === 'mission') return false;
      else setScreen(screen === 'map' ? 'mission' : 'map');
      return true;
    });
    return () => listener.remove();
  }, [menuOpen, screen]);

  async function restartMission() {
    try {
      await AsyncStorage.removeItem(storageKey);
      setStorageError(false);
      setDamaged(false);
      setLoaded(true);
    } catch {
      setStorageError(true);
    }
  }

  if (damaged) return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.surface }]}>
      <ScreenBackdrop />
      <Label>{storageError ? 'Could not restart this mission. Please try again.' : 'Could not access saved mission progress.'}</Label>
      <Action label="Restart mission" onPress={restartMission} />
      <BackButton label="Back to Volunteer Home" onPress={volunteerHome} />
    </SafeAreaView>
  );
  if (storageError) return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.surface }]}>
      <ScreenBackdrop />
      <Label>Could not access saved mission progress.</Label>
      <BackButton label="Back to Volunteer Home" onPress={volunteerHome} />
    </SafeAreaView>
  );
  if (!loaded) return null;
  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.surface }]}>
      <ScreenBackdrop />
      {result ? (
        <RoleHomeHeader
          onHome={volunteerHome}
          onMenu={() => setMenuOpen(true)}
          onProfile={() => router.push('/profile')}
        />
      ) : (
        <View style={[styles.header, { borderColor: colors.chromeBorder }]}>
          <BackButton
            label={screen === 'mission' ? 'Back to Volunteer Home' : screen === 'map' ? 'Back to Volunteer Mission Details' : 'Back to Volunteer Delivery Map'}
            onPress={screen === 'mission' ? volunteerHome : () => setScreen(screen === 'map' ? 'mission' : 'map')}
          />
          <View style={styles.headerBrand}>
            <Pressable accessibilityRole="button" accessibilityLabel="KindBite Home" onPress={volunteerHome} style={styles.headerLogo}>
              <View style={styles.logoClip}>
                <Image source={require('../home/assets/logo.png')} resizeMode="stretch" style={styles.logoImage} />
              </View>
            </Pressable>
            <Label size={18} weight={700} tone="title" accessibilityRole="header" style={styles.headerTitle}>
              {screen === 'mission' ? 'Mission details' : screen === 'map' ? 'Delivery map' : 'Scan QR Code'}
            </Label>
          </View>
          <View style={styles.headerActions}>
            <Glyph source={require('./assets/1-NotificationBell.png')} size={32} />
            <ProfileAvatar onPress={() => router.push('/profile')} />
          </View>
        </View>
      )}
      <ScrollView key={screen} contentContainerStyle={[styles.body, screen === 'map' && styles.mapBody, result && styles.resultBody]}>
        {!!scanError && <Label>{scanError}</Label>}
        {screen === 'mission' && <Mission onClaim={claimMission} />}
        {screen === 'map' && (
          <Delivery
            pickup={pickup}
            verified={currentHandoverVerified}
            onScan={openScanner}
          />
        )}
        {screen === 'scanner' && <VolunteerScanner pickup={pickup} onRead={readSample} onCancel={() => setScreen('map')} />}
        {result && (
          <Verification
            success={screen === 'success'}
            pickup={pickup}
            scannedAt={scannedAt}
            onContinue={continueAfterScan}
            onRetry={() => setScreen('scanner')}
            onBack={() => setScreen('map')}
          />
        )}
      </ScrollView>
      <View style={{ backgroundColor: colors.surface }}>
        <ProfileFooter onHomePress={volunteerHome} />
      </View>
      {showInspection && (
        <Modal visible transparent animationType="fade" onRequestClose={() => setShowInspection(false)}>
          <View style={styles.scrim}>
            <View style={[styles.inspection, { backgroundColor: colors.surface }]} accessibilityViewIsModal>
              <Label size={22} weight={700} accessibilityRole="header">Pickup checklist</Label>
              {checklist.map((item, index) => (
                <Pressable
                  key={item}
                  accessibilityRole="checkbox"
                  aria-checked={Boolean(inspection[index])}
                  onPress={() => setInspection(current => checklist.map((_, i) => i === index ? !current[i] : Boolean(current[i])))}
                  style={styles.checkRow}
                >
                  <Label size={20} tone="green">{inspection[index] ? '☑' : '☐'}</Label>
                  <Label style={styles.flex}>{item}</Label>
                </Pressable>
              ))}
              <Action label="Continue to scan" disabled={!inspected} onPress={() => {
                setShowInspection(false);
                setScreen('scanner');
              }} />
              <Action label="Cancel" outlined onPress={() => setShowInspection(false)} />
            </View>
          </View>
        </Modal>
      )}
      {menuOpen && <SideNavigation onClose={() => setMenuOpen(false)} onNavigate={(destination) => {
        setMenuOpen(false);
        router.push(destination);
      }} />}
    </SafeAreaView>
  );
}

function Mission({ onClaim }: { onClaim: () => void }) {
  const { colors } = useTheme();
  const mission = useMission();
  return (
    <>
      <View>
        <Label size={28} weight={700} accessibilityRole="header">{mission.name}</Label>
        <View style={styles.row}>
          <Label tone="muted">Prepared meals</Label>
          <Label>·</Label>
          <Glyph source={require('./assets/1-QuantityIcon.png')} />
          <Label tone="green" weight={600}>{mission.quantity}</Label>
        </View>
      </View>
      <Image source={mission.image} resizeMode="cover" style={styles.missionPhoto} />
      <Panel>
        <View style={styles.addresses}>
          <Badge><View style={styles.addressBadge}><Glyph source={locationIcon} /><Label size={12} weight={700}>Pickup</Label></View></Badge>
          <View style={styles.flex}>
            <Label size={15} tone="title" weight={700}>{mission.donor}</Label>
            <Label size={13} tone="muted">{mission.address}</Label>
          </View>
        </View>
        <Rule />
        <View style={styles.addresses}>
          <Badge tone="warm"><View style={styles.addressBadge}><Glyph source={locationIcon} /><Label size={12} weight={700}>Delivery</Label></View></Badge>
          <View style={styles.flex}>
            <Label size={15} tone="title" weight={700}>{mission.destination}</Label>
            <Label size={13} tone="muted">{mission.dropoff}</Label>
          </View>
        </View>
      </Panel>
      <View style={[styles.deadline, { backgroundColor: colors.cream }]}>
        <View style={styles.row}>
          <Glyph source={clockIcon} />
          <View>
            <Label tone="muted" size={13}>Pickup deadline</Label>
            <Label size={15} weight={700}>Today · in {mission.hours} hours</Label>
          </View>
        </View>
        <Badge tone="urgent">Time-sensitive</Badge>
      </View>
      <Panel tone="warm">
        <Label size={16} weight={700} tone="title">Pickup instructions</Label>
        <Label tone="title" weight={400}>{mission.instructions}</Label>
      </Panel>
      <View style={styles.mapPreview}>
        <View style={styles.between}>
          <Label size={18} weight={700}>Route preview</Label>
          <Label tone="green" weight={600}>{mission.distance} · Est. {mission.minutes} min</Label>
        </View>
        <VolunteerMap compact />
      </View>
      <Action label="Claim Mission" onPress={onClaim} />
    </>
  );
}

function Delivery({ pickup, verified, onScan }: {
  pickup: boolean; verified: boolean; onScan: () => void;
}) {
  const mission = useMission();
  return (
    <>
      <VolunteerMap />
      <Panel tone="warm" style={styles.deliveryStatus}>
        <View style={styles.between}>
          <Label size={22} weight={700} style={styles.flex}>{verified ? (pickup ? 'Pickup verified' : 'Delivery confirmed') : pickup ? 'Waiting for pickup' : 'On the way to delivery'}</Label>
          <Badge>{pickup ? 'Step 1 of 2' : 'Step 2 of 2'}</Badge>
        </View>
        <Label tone="muted" weight={400}>{pickup ? `Collect the donation from ${mission.donor}.` : `Deliver the donation to ${mission.destination}.`}</Label>
        <View style={styles.track}><View style={[styles.progress, { width: pickup ? '50%' : '100%' }]} /></View>
      </Panel>
      <Panel style={styles.deliveryDonation}><DonationRow label="Donation" large /></Panel>
      <Label style={styles.center} tone="muted">
        {verified ? (pickup ? 'The donor’s collection has been confirmed.' : 'The recipient’s handover has been confirmed.') : pickup
          ? 'Scan the donor’s QR code to confirm collection.'
          : 'Scan the recipient’s QR code to confirm delivery.'}
      </Label>
      <Action label={verified ? (pickup ? 'Continue to Delivery' : 'View completed order') : 'Scan QR Code'} onPress={onScan} />
    </>
  );
}

function Verification({ success, pickup, scannedAt, onContinue, onRetry, onBack }: {
  success: boolean; pickup: boolean; scannedAt: Date | null;
  onContinue: () => void; onRetry: () => void; onBack: () => void;
}) {
  const time = scannedAt?.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  const mission = useMission();
  return (
    <>
      <ResultArtwork success={success} />
      <View style={[styles.resultHeading, success && styles.successHeading]}>
        <Label size={34} weight={700} style={styles.center} accessibilityRole="header">
          {success ? (pickup ? 'Pickup Verified!' : 'Delivery Verified!') : 'Verification Failed'}
        </Label>
        <Label style={styles.center} tone="muted" weight={400}>
          {success ? (pickup ? 'The donation has been successfully collected.' : 'The donation has been successfully delivered.')
            : "We couldn't verify this QR code. Please check the code and try again."}
        </Label>
      </View>
      <Panel style={styles.verificationSummary}>
        <Label size={16} weight={700} tone="title">Donation summary</Label>
        <DonationRow />
        <Rule />
        <View style={styles.summaryDetails}>
          <View style={styles.flex}>
            <Label size={12} tone="muted">{pickup ? 'Donor' : 'Recipient'}</Label>
            <Label weight={600}>{pickup ? mission.donor : mission.destination}</Label>
          </View>
          <View style={styles.summaryLocation}>
            <View style={styles.row}>
              <Glyph source={locationIcon} />
              <Label size={12} tone="muted">{pickup ? 'Pickup location' : 'Delivery location'}</Label>
            </View>
            <Label weight={600}>{pickup ? mission.address : mission.dropoff}</Label>
          </View>
        </View>
        <Rule />
        <View style={styles.between}>
          <View style={styles.row}>
            <Glyph source={clockIcon} />
            <Label size={13} tone="muted">{success ? 'Verified at' : 'Last scan attempt'}</Label>
          </View>
          {time && <Label size={13} tone={success ? 'green' : 'muted'} weight={600}>Today, {time}</Label>}
        </View>
      </Panel>
      <Panel tone={success ? 'warm' : 'mint'}>
        <Label size={16} weight={700} tone="title">{success ? 'You made a difference!' : 'Need help scanning?'}</Label>
        <Label tone="title" weight={400}>
          {success ? 'Thanks for bringing these meals one step closer.' : pickup
            ? 'Ask the donor to show the pickup QR code.' : 'Ask the recipient to show the delivery QR code.'}
        </Label>
      </Panel>
      <View style={[styles.resultActions, success && styles.successActions]}>
        {success ? <Action label={pickup ? 'Continue to Delivery' : 'View completed order'} onPress={onContinue} /> : (
          <><Action label="Try Again" onPress={onRetry} /><BackButton label="Go Back" onPress={onBack} /></>
        )}
      </View>
    </>
  );
}

function DonationRow({ label, large = false }: { label?: string; large?: boolean }) {
  const size = large ? 62 : 56;
  const mission = useMission();
  return (
    <View style={styles.row}>
      <Image source={mission.image} style={[styles.donationPhoto, { width: size, height: size }]} resizeMode="cover" />
      <View style={styles.flex}>
        {label && <Label size={12} tone="muted">{label}</Label>}
        <Label size={16} weight={700} tone="title">{mission.name}</Label>
        {!label && <Label size={13} tone="muted">Prepared meals</Label>}
      </View>
      <View style={styles.quantity}><Badge>{mission.quantity}</Badge></View>
    </View>
  );
}

function Rule() {
  const { colors } = useTheme();
  return <View style={[styles.rule, { backgroundColor: colors.softBorder }]} />;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  body: { paddingTop: 16, paddingHorizontal: 16, paddingBottom: 12, gap: 12 },
  mapBody: { paddingTop: 0 },
  resultBody: { paddingTop: 18, gap: 14 },
  deliveryStatus: { paddingHorizontal: 12, paddingVertical: 9, gap: 5 },
  deliveryDonation: { padding: 12 },
  header: { minHeight: 64, borderBottomWidth: 1, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'space-between', flexDirection: 'row', gap: 6 },
  headerBrand: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', flex: 1, minWidth: 0, gap: 4 },
  headerLogo: { alignItems: 'center', justifyContent: 'center', width: 32, minHeight: 44 },
  logoClip: { width: 24, height: 24, overflow: 'hidden' },
  logoImage: { position: 'absolute', width: '206.44%', height: '214.2%', left: '-54.13%', top: '-56.26%' },
  headerTitle: { flexShrink: 1 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  flex: { flex: 1 },
  missionPhoto: { width: '100%', height: 158, borderRadius: 16 },
  addresses: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 46 },
  addressBadge: { minWidth: 72, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 },
  deadline: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingVertical: 8, paddingHorizontal: 16, borderRadius: 16, backgroundColor: palette.cream },
  rule: { height: 1 },
  mapPreview: { gap: 5 },
  track: { height: 4, borderRadius: 2, backgroundColor: '#d3decb', overflow: 'hidden' },
  progress: { backgroundColor: palette.forest, height: 4 },
  donationPhoto: { borderRadius: 12 },
  quantity: { justifyContent: 'center' },
  center: { textAlign: 'center' },
  resultHeading: { paddingVertical: 6, paddingHorizontal: 12, gap: 2 },
  successHeading: { paddingBottom: 14 },
  verificationSummary: { minHeight: 220, justifyContent: 'space-between' },
  resultActions: { gap: 8 },
  successActions: { paddingTop: 22 },
  summaryDetails: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  summaryLocation: { flex: 1.5 },
  scrim: { flex: 1, backgroundColor: '#0b251b80', justifyContent: 'center', padding: 20 },
  inspection: { borderRadius: 20, padding: 16, gap: 10 },
  checkRow: { minHeight: 44, paddingVertical: 6, flexDirection: 'row', alignItems: 'center', gap: 10 },
});
