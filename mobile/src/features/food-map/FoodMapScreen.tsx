import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { previewMeals, type PreviewMeal } from '@/shared/previewMeals';
import { useRecipientSession } from '@/shared/recipientSession';
import { BackButton } from '@/ui/BackButton';
import { AppText, Button, Card, Field } from '@/ui';
import { BackdropScrollView } from '@/ui/ScreenBackdrop';
import { themedStyles, useTheme } from '@/ui/ThemeProvider';
import { layout } from '@/ui/theme';
import { useDonations } from '../surplus/donations';

type SurplusListing = {
  id: string;
  name: string;
  type: 'packaged' | 'prepared';
  quantity: string;
  location: string;
  timeLabel: string;
  meal?: PreviewMeal;
  photo?: string;
};

const baseListings: SurplusListing[] = [
  ...previewMeals.map((meal): SurplusListing => ({
    id: meal.id,
    name: meal.name,
    type: 'prepared',
    quantity: meal.quantity,
    location: meal.donor,
    timeLabel: `Good for ${meal.hours} hours`,
    meal,
  })),
  {
    id: 'bread-1',
    name: 'Packaged Bread and Buns',
    type: 'packaged',
    quantity: '10 portions',
    location: 'Borella Community Shop',
    timeLabel: 'Expires 18 Dec',
  },
];

type Filter = 'all' | 'packaged' | 'prepared';
const markerPositions = [
  { left: '18%', top: '24%' },
  { left: '58%', top: '18%' },
  { left: '68%', top: '58%' },
  { left: '28%', top: '68%' },
] as const;

export function FoodMapScreen() {
  const router = useRouter();
  const s = useStyles();
  const { colors } = useTheme();
  const { role } = useRecipientSession();
  const { rows, error } = useDonations();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [selectedId, setSelectedId] = useState(baseListings[0].id);
  const [expandedId, setExpandedId] = useState<string>();
  const listings = [
    ...rows.map((row): SurplusListing => ({
      id: row.id,
      name: row.name,
      type: row.kind === 'Packaged food' ? 'packaged' : 'prepared',
      quantity: row.quantity,
      location: row.location,
      timeLabel: row.kind === 'Packaged food' ? `Expires ${row.until}` : row.until,
      photo: row.photo,
    })),
    ...baseListings,
  ];
  const query = search.trim().toLowerCase();
  const matches = listings.filter(listing => {
    const matchesSearch = listing.name.toLowerCase().includes(query)
      || listing.location.toLowerCase().includes(query);
    const matchesFilter = filter === 'all' || listing.type === filter;
    return matchesSearch && matchesFilter;
  });

  function openListing(listing: SurplusListing) {
    if (listing.meal && role === 'volunteer') {
      router.push({ pathname: '/volunteer', params: { mission: listing.meal.id } });
    } else if (listing.meal && role === 'recipient') {
      router.push({ pathname: '/recipient', params: { meal: listing.meal.id } });
    } else {
      setExpandedId(expandedId === listing.id ? undefined : listing.id);
    }
  }

  return (
    <BackdropScrollView style={[s.page, { backgroundColor: colors.surface }]} contentContainerStyle={s.content}>
      <View style={s.header}>
        <BackButton onPress={() => router.canGoBack() ? router.back() : router.replace('/home')} />
        <AppText role="pageHeading" tone="brand" accessibilityRole="header">Food map</AppText>
      </View>
      {!!error && <AppText tone="danger">Could not load saved listings.</AppText>}
      <View style={s.controls}>
        <Field label="Search available food" value={search} onChangeText={setSearch} placeholder="Search available food" />
        <View style={s.filters}>
          {(['all', 'prepared', 'packaged'] as Filter[]).map(value => (
            <Pressable
              key={value}
              accessibilityRole="button"
              accessibilityState={{ selected: filter === value }}
              onPress={() => setFilter(value)}
              style={[s.filter, filter === value && s.filterSelected]}
            >
              <AppText role="caption" tone={filter === value ? 'inverse' : 'brand'}>
                {value === 'all' ? 'All' : value === 'prepared' ? 'Prepared' : 'Packaged'}
              </AppText>
            </Pressable>
          ))}
          <Pressable accessibilityRole="button" accessibilityLabel="Sort closest first" style={s.closest}>
            <AppText role="caption" tone="brand">↕ Closest First</AppText>
          </Pressable>
        </View>
      </View>
      <View style={s.map} accessible accessibilityRole="image" accessibilityLabel="Map of available food in Colombo">
        <Image
          source={require('../home/assets/recipient-streets.png')}
          resizeMode="cover"
          style={s.streetMap}
        />
        <View style={s.areaLabel}><AppText role="caption" tone="muted">COLOMBO 07</AppText></View>
        <View style={s.parkLabel}><AppText role="caption" tone="muted">Viharamahadevi Park</AppText></View>
        <View style={s.userLocation}>
          <View style={s.userDot} />
          <AppText role="caption" tone="brand">You</AppText>
        </View>
        {matches.slice(0, 4).map((listing, index) => (
          <Pressable
            key={listing.id}
            accessibilityRole="button"
            accessibilityLabel={`${listing.name}, ${listing.location}`}
            onPress={() => setSelectedId(listing.id)}
            style={[
              s.marker,
              markerPositions[index] ?? markerPositions[0],
              selectedId === listing.id && s.selectedMarker,
            ]}
          >
            <Image
              source={listing.type === 'prepared'
                ? require('../home/assets/prepared-pin.png')
                : require('../home/assets/packaged-pin.png')}
              resizeMode="contain"
              style={s.pinImage}
            />
          </Pressable>
        ))}
        <View style={s.mapLabel}><AppText role="caption">Colombo 07</AppText></View>
      </View>
      {matches.length === 0 ? (
        <View style={s.noResults}>
          <View style={s.noResultsIcons}>
            <View style={s.packageIcon}><AppText role="subheading" tone="inverse">▣</AppText></View>
            <View style={s.searchIcon}><AppText role="subheading" tone="brand">⌕</AppText></View>
          </View>
          <AppText role="sectionHeading" tone="brand" accessibilityRole="header">No food found!</AppText>
          <AppText role="secondaryBody" tone="muted">
            No nearby food matches your filters.{'\n'}Clear them to see more options.
          </AppText>
          <Button onPress={() => { setSearch(''); setFilter('all'); }}>Clear filters</Button>
        </View>
      ) : (
        <View style={s.listings}>
          {(() => {
            const listing = matches.find(item => item.id === selectedId) ?? matches[0];
            return (
              <Card>
                <View style={s.listingRow}>
                  <View style={s.listingCopy}>
                    <AppText role="subheading" tone="brand">{listing.name}</AppText>
                    <AppText role="secondaryBody" tone="muted">{listing.location}</AppText>
                  </View>
                  {listing.meal && <AppText role="secondaryBody" tone="brand">{listing.meal.distance} away</AppText>}
                </View>
                <View style={s.metrics}>
                  <View style={s.metric}>
                    <AppText role="caption" tone="muted">Available quantity</AppText>
                    <AppText role="secondaryBody" tone="brand">{listing.quantity}</AppText>
                  </View>
                  <View style={s.metric}>
                    <AppText role="caption" tone="muted">{listing.type === 'packaged' ? 'Expiry' : 'Pickup window'}</AppText>
                    <AppText role="secondaryBody" tone="brand">{listing.timeLabel}</AppText>
                  </View>
                </View>
                {expandedId === listing.id && (
                  <View style={s.listingCopy}>
                    {!!listing.photo && <Image source={{ uri: listing.photo }} style={s.listingPhoto} resizeMode="cover" />}
                    <AppText role="secondaryBody" tone="muted">Any AI check is advisory. Check the food before collection.</AppText>
                  </View>
                )}
                <Button onPress={() => openListing(listing)}>
                  {listing.meal && role === 'volunteer' ? 'View mission' : expandedId === listing.id ? 'Hide food details' : 'View food details'}
                </Button>
              </Card>
            );
          })()}
        </View>
      )}
    </BackdropScrollView>
  );
}

const useStyles = themedStyles(palette => StyleSheet.create({
  page: { flex: 1 },
  content: { paddingHorizontal: layout.screenSideMargin, paddingTop: layout.contentTopMargin, paddingBottom: layout.contentBottomMargin, gap: 16 },
  header: { gap: 8 },
  controls: { gap: 8 },
  filters: { flexDirection: 'row', gap: 8 },
  filter: {
    minHeight: layout.minimumTouchTarget, borderRadius: layout.buttonRadius, borderWidth: 1,
    borderColor: palette.forest, backgroundColor: palette.surface,
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12,
  },
  filterSelected: { backgroundColor: palette.forest },
  closest: {
    minHeight: layout.minimumTouchTarget, borderRadius: layout.buttonRadius,
    borderWidth: 1, borderColor: palette.cardBorder, backgroundColor: palette.surface,
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10,
  },
  map: {
    height: 390, borderRadius: layout.cardRadius, borderWidth: 1, borderColor: palette.cardBorder,
    backgroundColor: palette.petSage, overflow: 'hidden',
  },
  streetMap: { position: 'absolute', width: '100%', height: '100%' },
  areaLabel: {
    position: 'absolute', left: 132, top: 8, backgroundColor: palette.white,
    borderRadius: 100, paddingHorizontal: 10, minHeight: 28,
    alignItems: 'center', justifyContent: 'center',
  },
  parkLabel: {
    position: 'absolute', left: 18, bottom: 92, backgroundColor: palette.white,
    borderRadius: 100, paddingHorizontal: 8, minHeight: 24,
    alignItems: 'center', justifyContent: 'center',
  },
  userLocation: { position: 'absolute', left: 36, bottom: 48, alignItems: 'center', gap: 2 },
  userDot: {
    width: 18, height: 18, borderRadius: 9, backgroundColor: '#2f82bc',
    borderWidth: 4, borderColor: palette.white,
  },
  marker: {
    position: 'absolute', width: 44, height: 44, borderRadius: 22,
    backgroundColor: palette.white, borderWidth: 2, borderColor: palette.cardBorder,
    alignItems: 'center', justifyContent: 'center',
  },
  selectedMarker: { width: 64, height: 64, borderRadius: 32, borderWidth: 3, borderColor: palette.vibrant, backgroundColor: palette.mint },
  pinImage: { width: 36, height: 36 },
  mapLabel: {
    position: 'absolute', left: 12, bottom: 12, borderRadius: 100,
    backgroundColor: palette.white, paddingHorizontal: 12, minHeight: 32,
    alignItems: 'center', justifyContent: 'center',
  },
  listings: { gap: 12 },
  listingRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  listingCopy: { flex: 1, gap: 4 },
  listingPhoto: { width: '100%', height: 144, borderRadius: 12 },
  metrics: { flexDirection: 'row', gap: 12 },
  metric: {
    flex: 1, minHeight: 64, borderRadius: 12, borderWidth: 1,
    borderColor: palette.cardBorder, padding: 12, justifyContent: 'center', gap: 2,
  },
  noResults: {
    position: 'relative', marginTop: -190, marginHorizontal: 0, borderRadius: 16,
    backgroundColor: palette.white, borderWidth: 1, borderColor: palette.cardBorder,
    padding: 16, alignItems: 'center', gap: 10,
  },
  noResultsIcons: {
    width: 120, height: 68, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center',
  },
  packageIcon: {
    width: 58, height: 58, borderRadius: 29, backgroundColor: palette.forest,
    alignItems: 'center', justifyContent: 'center',
  },
  searchIcon: {
    width: 42, height: 42, borderRadius: 21, borderWidth: 1,
    borderColor: palette.cardBorder, backgroundColor: palette.white,
    alignItems: 'center', justifyContent: 'center', marginLeft: -8,
  },
  noResultsCopy: { textAlign: 'center' },
}));
