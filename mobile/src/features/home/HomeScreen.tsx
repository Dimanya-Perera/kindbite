import { adopt, pets, useAdoptedPet } from '../pet/adoption';
import { useDonations } from '../surplus/donations';
import { usePreviewName } from '@/shared/previewIdentity';
import { ScreenBackdrop } from '@/ui/ScreenBackdrop';
import { missions as listings, type Mission } from '../volunteer/missions';
import { Redirect, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View, type ImageSourcePropType, type TextProps } from 'react-native';
import { enterRolePreview, useRecipientSession } from '@/shared/recipientSession';
import { isRole, roleLabels, roles, type Role } from '@/shared/roles';
import { Button, Card } from '@/ui';
import { ScreenHeading } from '@/ui/ScreenHeading';
import { useTheme } from '@/ui/ThemeProvider';
import { fontKey, palette } from '@/ui/theme';
import { ExpandedHomeMap, HomeMapPreview, type HomeMapVariant } from './HomeMap';

const milo = require('./assets/milo.png');
const homeContent = {
  recipient: {
    greeting: (name: string) => 'Welcome back, ' + name + '!',
    subtitle: 'Find food shared by neighbours near you.',
    companion: 'Milo', portrait: milo, mapTitle: 'Nearby food map', listingTitle: 'Available food nearby',
  },
  volunteer: {
    greeting: (name: string) => 'Ready to help, ' + name + '?',
    subtitle: 'Pick up meals and deliver them to neighbours.',
    companion: 'Bunny', portrait: require('./assets/bunny.png'), mapTitle: 'Nearby missions', listingTitle: 'Available pickup missions',
  },
  donor: {
    greeting: (name: string) => 'Hi, ' + name + '!',
    subtitle: 'Your surplus can make someone’s day.',
    companion: 'Pengu', portrait: require('./assets/pengu.png'), mapTitle: 'Around your community', listingTitle: 'Recent donations',
  },
};

export function HomeScreen() {
  const router = useRouter();

  function openRole(role: Role, withoutPet = false) {
    enterRolePreview(role);
    router.push({
      pathname: '/home/[role]',
      params: { role, ...(withoutPet ? { pet: 'none' } : {}) },
    });
  }

  return (
    <ScreenHeading title="Preview a role">
      <Card tone="warm">
        {roles.map(role => (
          <Button key={role} variant="outlined" onPress={() => openRole(role)}>{roleLabels[role]}</Button>
        ))}
        <Button variant="outlined" onPress={() => openRole('recipient', true)}>Home without pet</Button>
      </Card>
      <Button variant="ghost" onPress={() => router.push('/account')}>Onboarding preview</Button>
    </ScreenHeading>
  );
}

export function RoleHomeScreen() {
  const { role, pet, adopt: adoption } = useLocalSearchParams<{ role: string; pet?: string; adopt?: string }>();
  if (!isRole(role)) return <Redirect href="/home" />;
  const withoutPet = role === 'recipient' && pet === 'none';
  return <RoleHome key={role + (pet ?? '')} role={role} withoutPet={withoutPet} choosing={withoutPet && adoption === '1'} />;
}

function RoleHome({ role, withoutPet, choosing }: { role: Role; withoutPet: boolean; choosing: boolean }) {
  const router = useRouter();
  const { colors } = useTheme();
  const [mapOpen, setMapOpen] = useState(false);
  const [adoptionError, setAdoptionError] = useState('');
  const { rows } = useDonations();
  const content = homeContent[role];
  const name = usePreviewName(role).split(/\s+/)[0];
  const { claim } = useRecipientSession();
  const mapVariant: HomeMapVariant = withoutPet ? 'noPet' : role;
  const openMap = () => setMapOpen(true);

  function openMission(mission: Mission) {
    setMapOpen(false);
    openRoute({ pathname: '/volunteer', params: { mission: mission.id } });
  }

  function openMeal(meal: Mission) {
    setMapOpen(false);
    openRoute({ pathname: '/recipient', params: { meal: meal.id } });
  }

  function openRoute(href: Href) {
    enterRolePreview(role);
    router.push(href);
  }

  if (choosing) return (
    <ScreenHeading title="Create Your Pet">
      {pets.map(item => (
        <Card key={item.companion} tone="warm">
          <Portrait image={item.portrait} name={item.companion} />
          <Button variant="outlined" onPress={async () => {
            try {
              await adopt(item.companion);
              router.replace('/home/recipient');
            } catch {
              setAdoptionError('Could not save your pet. Try again.');
            }
          }}>{'Adopt ' + item.companion}</Button>
        </Card>
      ))}
      {!!adoptionError && <HomeText>{adoptionError}</HomeText>}
      <Button variant="ghost" onPress={() => router.setParams({ adopt: '' })}>Back</Button>
    </ScreenHeading>
  );

  return (
    <View style={[styles.dashboard, { backgroundColor: colors.surface }]}>
      <ScreenBackdrop />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.welcome}>
          <HomeText size={28} lineHeight={34} weight={700} accessibilityRole="header">{content.greeting(name)}</HomeText>
          <HomeText size={14} lineHeight={20} tone="muted">{withoutPet ? 'A little kindness goes a long way.' : content.subtitle}</HomeText>
        </View>
        {withoutPet ? <AdoptionCard onCreate={() => router.setParams({ adopt: '1' })} /> : <CompanionCard role={role} onOpen={() => openRoute('/pet')} />}
        {role === 'donor' && <DonationImpact />}
        {claim?.status === 'delivered' && (role !== 'volunteer' || claim.method === 'delivery') && (
          <HomeAction onPress={() => openRoute({ pathname: '/completion', params: { role, order: claim.id } })}>View completed order</HomeAction>
        )}
        {claim && claim.status !== 'delivered' && role === 'recipient' && (
          <HomeAction onPress={() => openRoute('/recipient/accepted')}>View current order</HomeAction>
        )}
        {claim?.method === 'delivery' && claim.status !== 'delivered' && role === 'volunteer' && (
          <HomeAction onPress={() => openRoute('/volunteer-handover')}>Verify order handover</HomeAction>
        )}
        {(claim?.status === 'claimed' || claim?.status === 'accepted') && role === 'donor' && (
          <HomeAction onPress={() => openRoute('/surplus/handover')}>Order handover</HomeAction>
        )}
        <View style={[styles.mapSection, role === 'volunteer' && styles.volunteerMapSection]}>
          <View style={styles.between}>
            <Heading lineHeight={role === 'volunteer' ? 30 : 34}>{content.mapTitle}</Heading>
            <HomeText weight={600} tone="muted">Colombo 07</HomeText>
          </View>
          <HomeMapPreview variant={mapVariant} onOpen={openMap} />
          {role === 'donor' && <HomeAction onPress={() => openRoute('/surplus')}>Add Surplus Food</HomeAction>}
          {role === 'volunteer' && <HomeAction onPress={openMap}>Explore Missions</HomeAction>}
          {role === 'recipient' && <HomeAction outlined={withoutPet} onPress={openMap}>Explore Food</HomeAction>}
        </View>
        <View style={styles.listings}>
          <Heading lineHeight={32}>{content.listingTitle}</Heading>
          {role === 'donor' && (
            <HomeAction outlined onPress={() => openRoute('/surplus/history')}>Donation History</HomeAction>
          )}
          {role === 'donor' && rows.slice(0, 2).map(row => (
            <Pressable key={row.id} accessibilityRole="button" onPress={() => openRoute('/surplus/history')}>
              <Card>
                <HomeText weight={700}>{row.name}</HomeText>
                <HomeText>{row.quantity} · {row.date} · Listed</HomeText>
              </Card>
            </Pressable>
          ))}
          {listings.map((listing) => (
            <ListingCard
              key={listing.name}
              listing={listing}
              role={role}
              withoutPet={withoutPet}
              onPress={role === 'recipient' ? () => openMeal(listing)
                : role === 'volunteer' ? () => openMission(listing) : () => openRoute('/surplus/history')}
            />
          ))}
        </View>
      </ScrollView>
      {mapOpen && <ExpandedHomeMap onMission={role === 'volunteer' ? openMission : role === 'recipient' ? openMeal : undefined} variant={mapVariant} onClose={() => setMapOpen(false)} />}
    </View>
  );
}

function CompanionCard({ role, onOpen }: { role: Role; onOpen: () => void }) {
  const { colors, isDark } = useTheme();
  const pet = useAdoptedPet();
  const { companion, portrait } = role === 'recipient' && pet ? pet : homeContent[role];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Open ${companion}’s pet dashboard. Level 5, 360 of 500 XP.`}
      onPress={onOpen}
      style={[styles.companion, { backgroundColor: colors.cream, borderColor: isDark ? colors.warmBorder : '#e2e5d9' }]}
    >
      <Portrait image={portrait} name={companion} />
      <View style={styles.companionProgress}>
        <View style={styles.between}>
          <HomeText size={20} lineHeight={24} weight={700}>{companion}</HomeText>
          <Badge>Level 5</Badge>
        </View>
        <View style={styles.between}>
          <HomeText style={styles.flex}>{role === 'recipient' ? 'Little kindness, big love' : '1,189 Kindness Coins'}</HomeText>
          <HomeText tone="green" weight={600}>360 / 500 XP</HomeText>
        </View>
        <View style={styles.xpTrack} accessibilityRole="progressbar" accessibilityLabel="Pet XP" accessibilityValue={{ min: 0, max: 500, now: 360 }}>
          <View style={styles.xpProgress} />
        </View>
      </View>
    </Pressable>
  );
}

function Portrait({ image, name, large = false }: { image: ImageSourcePropType; name: string; large?: boolean }) {
  const artwork = name === 'Milo' ? styles.milo : name === 'Bunny' ? styles.bunny : styles.pengu;
  return (
    <View style={[styles.portrait, large && styles.largePortrait]}>
      <View style={styles.portraitClip}>
        <Image source={image} resizeMode="stretch" style={artwork} accessible accessibilityLabel={name} />
      </View>
    </View>
  );
}

function AdoptionCard({ onCreate }: { onCreate: () => void }) {
  const { colors, isDark } = useTheme();
  return (
    <View style={[styles.adoption, { backgroundColor: colors.mint, borderColor: isDark ? colors.mintBorder : '#d9ede1' }]}>
      <View style={styles.adoptionRow}>
        <Portrait image={milo} name="Milo" large />
        <View style={styles.adoptionCopy}>
          <HomeText size={23} lineHeight={28} weight={700}>Your companion is waiting!</HomeText>
          <HomeText size={13} lineHeight={18} tone="muted">Adopt a virtual pet and grow together through your acts of kindness.</HomeText>
        </View>
      </View>
      <View style={styles.adoptionNote}>
        <Image source={require('./assets/coin.png')} style={styles.coin} resizeMode="contain" />
        <HomeText style={styles.flex}>Volunteering, donating or rescuing food earns Kindness Coins and helps your pet grow.</HomeText>
      </View>
      <HomeAction onPress={onCreate}>Create Your Pet</HomeAction>
    </View>
  );
}

function DonationImpact() {
  const { colors, isDark } = useTheme();
  return (
    <View style={styles.impact}>
      <Heading lineHeight={28}>Your donation impact</Heading>
      <View style={styles.impactRow}>
        {[
          { count: 42, label: 'Meals shared', icon: require('./assets/meals.png'), fill: colors.mint },
          { count: 24, label: 'People helped', icon: require('./assets/people.png'), fill: isDark ? colors.petLeaf : '#e9f5e0' },
        ].map(({ count, label, icon, fill }) => (
          <View key={label} style={[styles.impactTile, { borderColor: isDark ? colors.softBorder : '#dce8df' }]}>
            <View style={[styles.impactIcon, { backgroundColor: fill }]}><Image source={icon} style={styles.glyph} /></View>
            <View style={styles.flex}>
              <HomeText size={28} lineHeight={34} weight={700} tone="title">{count}</HomeText>
              <HomeText tone="secondary">{label}</HomeText>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

function ListingCard({ listing, role, withoutPet, onPress }: {
  listing: (typeof listings)[number]; role: Role; withoutPet: boolean; onPress?: () => void;
}) {
  const { colors, isDark } = useTheme();
  const donor = role === 'donor';
  const volunteer = role === 'volunteer';
  const compact = donor || withoutPet;
  const imageSize = donor ? 56 : withoutPet ? 52 : 84;
  const details = volunteer ? `To: ${listing.destination}`
    : donor ? `${listing.quantity} · ${listing.date}` : `${listing.quantity}  ·  Good for ${listing.hours} hrs`;
  const status = volunteer ? `Due in ${listing.hours} hrs` : donor ? listing.status : 'Available';
  const content = (
    <>
      <Image source={listing.image} resizeMode="cover" style={[styles.foodPhoto, { width: imageSize, height: imageSize }]} />
      <View style={[styles.foodCopy, { gap: donor ? 4 : withoutPet ? 1 : 2 }]}>
        <View style={styles.between}>
          <HomeText size={15} lineHeight={20} weight={700} tone="title" style={styles.flex}>{listing.name}</HomeText>
          {compact && <HomeText size={11} lineHeight={14} weight={600} tone="secondary">Prepared meals</HomeText>}
        </View>
        {!compact && <HomeText size={11} lineHeight={14} weight={600} tone="secondary">{volunteer ? `Prepared meals · ${listing.quantity}` : 'Prepared meals'}</HomeText>}
        {!donor && (
          <View style={styles.between}>
            <HomeText tone="muted" style={styles.flex}>{volunteer ? `Pickup: ${listing.donor}` : listing.donor + listing.neighbourhood}</HomeText>
            <HomeText tone="green" weight={700}>{listing.distance}</HomeText>
          </View>
        )}
        <View style={styles.between}>
          <HomeText style={styles.flex}>{details}</HomeText>
          <Badge bordered>{status}</Badge>
        </View>
      </View>
    </>
  );
  const style = [
    styles.listing,
    compact && styles.compactListing,
    { minHeight: donor ? 76 : withoutPet ? 68 : 104, borderColor: isDark ? colors.cardBorder : '#dce8df', backgroundColor: colors.surface },
  ];
  return onPress
    ? <Pressable accessibilityRole="button" accessibilityLabel={listing.name} onPress={onPress} style={style}>{content}</Pressable>
    : <View style={style}>{content}</View>;
}

function HomeAction({ children, onPress, outlined = false }: {
  children: string; onPress: () => void; outlined?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.homeAction,
        outlined && { minHeight: 48, borderWidth: 1.5, borderColor: colors.primaryText, backgroundColor: colors.surface },
        pressed && { opacity: 0.75 },
      ]}
    >
      <Text style={[
        styles.homeActionLabel,
        outlined && { color: colors.primaryText, fontFamily: fontKey('Playpen Sans', 500), fontSize: 15 },
      ]}>{children}</Text>
    </Pressable>
  );
}

function Heading({ children, lineHeight }: { children: ReactNode; lineHeight: number }) {
  return <HomeText size={22} lineHeight={lineHeight} weight={700} accessibilityRole="header" style={styles.flex}>{children}</HomeText>;
}

function Badge({ children, bordered = false }: { children: string; bordered?: boolean }) {
  const { colors, isDark } = useTheme();
  return (
    <View style={[styles.badge, { backgroundColor: colors.mint, borderColor: bordered ? (isDark ? colors.mintBorder : '#d9ede1') : 'transparent' }]}>
      <HomeText tone="green" weight={700}>{children}</HomeText>
    </View>
  );
}

function HomeText({
  size = 12, lineHeight = 16, weight = 500, tone = 'ink', style, ...props
}: TextProps & {
  size?: number; lineHeight?: number; weight?: number; tone?: 'ink' | 'muted' | 'green' | 'title' | 'secondary';
}) {
  const { colors, isDark } = useTheme();
  const color = {
    ink: colors.tealInk, muted: colors.mutedOlive, green: colors.primaryText,
    title: isDark ? colors.tealInk : palette.charcoal, secondary: isDark ? colors.mutedOlive : '#526257',
  }[tone];
  return <Text {...props} style={[{ fontFamily: fontKey('Playpen Sans', weight), fontSize: size, lineHeight, color }, style]} />;
}

const styles = StyleSheet.create({
  dashboard: { flex: 1 },
  content: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 6, gap: 16 },
  welcome: { minHeight: 58, gap: 4 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  flex: { flexShrink: 1 },
  companion: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 96, paddingVertical: 10, paddingLeft: 12, paddingRight: 16, borderWidth: 1, borderRadius: 18 },
  companionProgress: { flex: 1, gap: 6 },
  portrait: { width: 72, height: 72, alignItems: 'center', justifyContent: 'center', borderRadius: 56, backgroundColor: '#d9d9d9bf' },
  portraitClip: { position: 'relative', width: '100%', height: '100%', borderRadius: 56, overflow: 'hidden', backgroundColor: '#d9d9d9bf' },
  milo: { position: 'absolute', width: '148%', height: '110%', left: '-26.6%', top: '4.1%' },
  bunny: { position: 'absolute', width: '171.9%', height: '95.7%', left: '-33.5%', top: '-1.6%' },
  pengu: { position: 'absolute', width: '168.5%', height: '93.8%', left: '-35.3%', top: '0.2%' },
  largePortrait: { width: 112, height: 112, padding: 5, backgroundColor: '#d6f1e1' },
  badge: { minHeight: 26, paddingHorizontal: 10, justifyContent: 'center', borderRadius: 100, borderWidth: 1 },
  xpTrack: { height: 6, borderRadius: 10, backgroundColor: '#d3decb', overflow: 'hidden' },
  xpProgress: { height: '100%', width: '70%', borderRadius: 10, backgroundColor: palette.forest },
  adoption: { gap: 8, padding: 16, minHeight: 252, borderWidth: 1, borderRadius: 20 },
  adoptionRow: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  adoptionCopy: { flex: 1, gap: 5 },
  adoptionNote: { minHeight: 38, flexDirection: 'row', alignItems: 'center', gap: 10 },
  coin: { width: 22, height: 22 },
  impact: { gap: 8 },
  impactRow: { flexDirection: 'row', gap: 10 },
  impactTile: { flex: 1, flexDirection: 'row', alignItems: 'center', minHeight: 68, gap: 10, paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderRadius: 16 },
  impactIcon: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  glyph: { width: 22, height: 22, resizeMode: 'contain' },
  homeAction: {
    minHeight: 52, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12,
    justifyContent: 'center', alignItems: 'center', backgroundColor: palette.forest,
  },
  homeActionLabel: { fontFamily: fontKey('Playpen Sans', 700), fontSize: 16, color: palette.white, textAlign: 'center' },
  mapSection: { gap: 6 },
  volunteerMapSection: { gap: 8 },
  listings: { gap: 10 },
  listing: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 10, paddingVertical: 3, borderWidth: 1, borderRadius: 16 },
  compactListing: { gap: 12 },
  foodPhoto: { borderRadius: 12 },
  foodCopy: { flex: 1, minWidth: 0 },
});
