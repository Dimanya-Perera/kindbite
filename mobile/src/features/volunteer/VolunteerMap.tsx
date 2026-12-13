import { useTheme } from '@/ui/ThemeProvider';
import { useMission } from './missions';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View, type ImageSourcePropType } from 'react-native';
import { fontKey, palette } from '@/ui/theme';

const compactMap = {
  roads: require('../home/assets/volunteer-streets.png'),
  route: require('./assets/1-RoundedGreenRoute.png'),
  pickup: require('./assets/1-PickupMapPin.png'),
  house: require('./assets/1-House.png'),
  heart: require('./assets/1-Heart.png'),
};
const deliveryMap = {
  roads: require('./assets/2-Group.png'),
  route: require('./assets/2-RoundedGreenRoute.png'),
  pickup: require('./assets/2-DonorPickupMarker.png'),
  house: require('./assets/2-House.png'),
  heart: require('./assets/2-Heart.png'),
};
type Layer = readonly [x: number, y: number, width: number, height: number];

export function VolunteerMap({ compact = false }: { compact?: boolean }) {
  const mission = useMission();
  const { colors, isDark } = useTheme();
  const [scale, setScale] = useState(1);
  const [zoom, setZoom] = useState(1);
  const art = compact ? compactMap : deliveryMap;
  const height = compact ? 126 : 516;
  const place = ([x, y, width, height]: Layer) => ({
    position: 'absolute' as const,
    left: x * scale, top: y * scale, width: width * scale, height: height * scale,
  });
  const layer = (image: ImageSourcePropType, box: Layer, dim = false) => (
    <Image source={image} resizeMode="stretch" style={[place(box), dim && isDark && { opacity: 0.52 }]} />
  );
  return (
    <View
      style={[styles.map, { aspectRatio: 408 / height }, isDark && { backgroundColor: colors.surface, borderColor: colors.cardBorder }]}
      onLayout={({ nativeEvent: { layout } }) => setScale(layout.width / 408)}
    >
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { transform: [{ scale: zoom }] }]}>
        {layer(art.roads, compact ? [-26, -177, 462.5, 553.5] : [-26, -27, 462.5, 579.5], true)}
        {layer(art.route, [0, 0, compact ? 400 : 408, height])}
        {layer(art.pickup, compact ? [74.4, 24.1, 40.1, 46.1] : [79.4, 169.5, 57.3, 65.8])}
        <View style={[styles.housePin, place(compact ? [285, 53, 35.4, 35.4] : [294, 356, 52, 52])]}>
          <Image source={art.house} resizeMode="contain" style={{ width: (compact ? 19.2 : 28.3) * scale, height: (compact ? 18 : 26.3) * scale }} />
          <Image source={art.heart} resizeMode="contain" style={{ position: 'absolute', width: 8 * scale, height: 7 * scale }} />
        </View>
        <Text style={[styles.region, { left: (compact ? 109 : 133) * scale, top: (compact ? 31 : 95) * scale }]}>COLOMBO 07</Text>
        {!compact && <Text style={[styles.region, { left: 239 * scale, top: 213 * scale }]}>CINNAMON GARDENS</Text>}
        <Text style={[styles.region, { left: (compact ? 240 : 186) * scale, top: (compact ? 102 : 381) * scale }]}>DEHIWALA</Text>
        {compact ? (
          <>
            <Text style={[styles.pill, { left: 13 * scale, top: 35 * scale }]}>Pickup</Text>
            <Text style={[styles.pill, { left: 325 * scale, top: 63 * scale }]}>Delivery</Text>
          </>
        ) : (
          <>
            <View style={[styles.label, { left: 16 * scale, top: 123 * scale }]}>
              <Text style={styles.green}>Pickup</Text><Text style={styles.location}>{mission.donor}</Text>
            </View>
            <View style={[styles.label, { right: 20 * scale, top: 415 * scale }]}>
              <Text style={styles.green}>Delivery</Text><Text style={styles.location}>{mission.destination}</Text>
            </View>
          </>
        )}
      </View>
      {!compact && (
        <>
          <View style={[styles.distance, styles.label]}>
            <View><Text style={styles.stat}>{mission.distance}</Text><Text style={styles.green}>Distance</Text></View>
            <View style={styles.travel}><Text style={styles.stat}>{mission.minutes} min</Text><Text style={styles.green}>Est. travel time</Text></View>
          </View>
          <View style={styles.zoom}>
            <Pressable accessibilityRole="button" accessibilityLabel="Zoom in" onPress={() => setZoom(value => Math.min(1.75, value + 0.25))} style={styles.zoomButton}>
              <Text style={styles.stat}>+</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Zoom out" onPress={() => setZoom(value => Math.max(1, value - 0.25))} style={[styles.zoomButton, styles.zoomOut]}>
              <Text style={styles.stat}>−</Text>
            </Pressable>
          </View>
        </>
      )}
    </View>
  );
}

const font = (weight: number) => fontKey('Playpen Sans', weight);
const styles = StyleSheet.create({
  map: { position: 'relative', overflow: 'hidden', borderWidth: 1, borderRadius: 16, borderColor: '#d9e4db', backgroundColor: '#eef0e7' },
  housePin: { borderWidth: 1.5, borderColor: palette.vibrant, borderRadius: 30, backgroundColor: palette.white, alignItems: 'center', justifyContent: 'center' },
  region: { position: 'absolute', fontFamily: font(600), fontSize: 9, color: '#526257' },
  pill: { position: 'absolute', borderRadius: 24, backgroundColor: palette.white, paddingHorizontal: 10, paddingVertical: 4, fontFamily: font(600), fontSize: 11, color: palette.tealInk },
  label: { position: 'absolute', backgroundColor: palette.white, borderRadius: 12, borderColor: '#d9ede1', borderWidth: 1, paddingHorizontal: 12, paddingVertical: 7 },
  green: { color: palette.forest, fontFamily: font(600), fontSize: 11 },
  location: { color: palette.tealInk, fontFamily: font(700), fontSize: 13 },
  distance: { left: 15, top: 15, flexDirection: 'row', gap: 12, padding: 12 },
  stat: { color: palette.tealInk, fontFamily: font(700), fontSize: 20 },
  travel: { paddingLeft: 12, borderLeftWidth: 1, borderColor: '#d9ede1' },
  zoom: { position: 'absolute', right: 15, top: 15, backgroundColor: palette.white, borderRadius: 12, overflow: 'hidden', borderColor: '#d9ede1', borderWidth: 1 },
  zoomButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  zoomOut: { borderColor: '#d9ede1', borderTopWidth: 1 },
});
