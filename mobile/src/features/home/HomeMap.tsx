import { useTheme } from '@/ui/ThemeProvider';
import { BackButton } from '@/ui/BackButton';
import { missions, type Mission } from '../volunteer/missions';
import { useState } from 'react';
import { Image, Modal, Pressable, StyleSheet, Text, View, type ImageSourcePropType } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScreenBackdrop } from '@/ui/ScreenBackdrop';
import { Button } from '@/ui';
import { fontKey } from '@/ui/theme';

const streets = {
  recipient: require('./assets/recipient-streets.png'),
  volunteer: require('./assets/volunteer-streets.png'),
};

const standardPins = [
  require('./assets/prepared-pin.png'),
  require('./assets/selected-pin.png'),
  require('./assets/packaged-pin.png'),
];
const smallPins = [
  require('./assets/small-prepared-pin.png'),
  require('./assets/small-selected-pin.png'),
  require('./assets/small-packaged-pin.png'),
];

type Marker = readonly [left: number, top: number, width: number, height: number];
const standardMarkers: readonly Marker[] = [
  [74.3, 54.6, 44.13, 50.11], [168.8, 20.8, 53.59, 61.60], [294.3, 11.6, 44.13, 50.11],
];

type MapDesign = {
  height: number;
  streets: ImageSourcePropType;
  streetsTop: number;
  route: ImageSourcePropType;
  markers: readonly Marker[];
  label: Marker;
  deliveryRoute?: ImageSourcePropType;
  smallPins?: boolean;
};

const designs = {
  recipient: {
    height: 126, streets: streets.recipient, streetsTop: -177, route: require('./assets/recipient-route.png'),
    markers: standardMarkers, label: [12, 11, 0, 24],
  },
  volunteer: {
    height: 126, streets: streets.volunteer, streetsTop: -177, route: require('./assets/recipient-route.png'),
    markers: standardMarkers, label: [12, 11, 0, 24], deliveryRoute: require('./assets/volunteer-route.png'),
  },
  donor: {
    height: 74, streets: streets.recipient, streetsTop: -221, route: require('./assets/donor-route.png'),
    markers: [[93.3, 31.6, 44.13, 50.11], [180.8, 16.8, 53.59, 61.60], [302.3, -0.4, 44.13, 50.11]],
    label: [7, 4, 0, 24],
  },
  noPet: {
    height: 62, streets: streets.recipient, streetsTop: -221, route: require('./assets/no-pet-route.png'),
    markers: [[94.9, 20.9, 33.54, 38.08], [182.3, 6.1, 40.73, 46.82], [303.9, 0.9, 33.54, 38.08]],
    label: [7, 4, 0, 24], smallPins: true,
  },
} satisfies Record<string, MapDesign>;

export type HomeMapVariant = keyof typeof designs;

function MapArtwork({ variant, expanded = false, onMission }: { variant: HomeMapVariant; expanded?: boolean; onMission?: (mission: Mission) => void }) {
  const { isDark, colors } = useTheme();
  const design: MapDesign = designs[variant];
  const [size, setSize] = useState({ width: 0, height: 0 });
  const scale = size.width / 408;
  const offset = expanded ? (size.height - design.height * scale) / 2 : 0;
  const pins = design.smallPins ? smallPins : standardPins;
  const markerStyle = ([left, top, width, height]: Marker) => ({
    left: left * scale, top: top * scale + offset, width: width * scale, height: height * scale,
  });

  return (
    <View
      style={[styles.canvas, isDark && { backgroundColor: colors.surface, borderColor: colors.cardBorder }, expanded ? styles.expanded : { aspectRatio: 408 / design.height }]}
      onLayout={({ nativeEvent: { layout: { width, height } } }) => setSize({ width, height })}
      accessible={expanded && !onMission}
      accessibilityRole={expanded && !onMission ? 'image' : undefined}
      accessibilityLabel={expanded ? 'Map of nearby food in Colombo 07' : undefined}
    >
      {size.width > 0 && (
        <>
          <Image
            source={design.streets}
            resizeMode={expanded ? 'cover' : 'stretch'}
            style={[styles.layer, isDark && { opacity: 0.52 }, expanded ? StyleSheet.absoluteFill : {
              left: -26 * scale, top: design.streetsTop * scale, width: 462.53 * scale, height: 553.50 * scale,
            }]}
          />
          <Image source={design.route} resizeMode="stretch" style={[styles.layer, markerStyle([0, 0, 400, design.height])]} />
          {design.deliveryRoute && (
            <Image source={design.deliveryRoute} resizeMode="stretch" style={[styles.layer, markerStyle([0, 0, 400, design.height])]} />
          )}
          {design.markers.map((marker, index) => (
            <Image key={index} source={pins[index]} resizeMode="contain" style={[styles.layer, markerStyle(marker)]} />
          ))}
          <View style={[styles.neighbourhood, { left: design.label[0] * scale, top: design.label[1] * scale + offset }]}>
            <Text style={styles.neighbourhoodText}>Cinnamon Gardens</Text>
          </View>
          {design.height === 126 && (
            <Text style={[styles.placeLabel, { left: 246 * scale, top: 99 * scale + offset }]}>COLOMBO 07</Text>
          )}
          {design.deliveryRoute && (
            <>
              <View style={[styles.deliveryPin, markerStyle([349, 67, 31, 31])]}>
                <Image source={require('./assets/house.png')} resizeMode="contain" style={{ width: 17 * scale, height: 16 * scale }} />
                <Image source={require('./assets/heart.png')} resizeMode="contain" style={[styles.layer, { width: 6 * scale, height: 5 * scale }]} />
              </View>
              <Text style={[styles.placeLabel, { left: 341 * scale, top: 99 * scale + offset }]}>Delivery</Text>
            </>
          )}
          {onMission && missions.map((mission, index) => (
            <Pressable key={mission.id} accessibilityRole="button" accessibilityLabel={mission.name}
              onPress={() => onMission(mission)} hitSlop={6}
              style={[styles.layer, markerStyle(design.markers[index === 0 ? 1 : 0])]} />
          ))}
        </>
      )}
    </View>
  );
}

export function HomeMapPreview({ variant, onOpen }: { variant: HomeMapVariant; onOpen: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Open full-screen map" onPress={onOpen}>
      <MapArtwork variant={variant} />
    </Pressable>
  );
}

export function ExpandedHomeMap({ variant, onClose, onMission }: { variant: HomeMapVariant; onClose: () => void; onMission?: (mission: Mission) => void }) {
  const { colors } = useTheme();
  return (
    <Modal visible animationType="none" presentationStyle="fullScreen" onRequestClose={onClose}>
      <SafeAreaView style={[styles.fullScreen, { backgroundColor: colors.surface }]} accessibilityViewIsModal>
        <ScreenBackdrop />
        <View style={[styles.toolbar, { backgroundColor: colors.surface }]}>
          <BackButton onPress={onClose} />
        </View>
        <MapArtwork variant={variant} expanded onMission={onMission} />
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  canvas: { position: 'relative', overflow: 'hidden', backgroundColor: '#eef0e7', borderColor: '#d9e4db', borderRadius: 16, borderWidth: 1 },
  expanded: { flex: 1, borderRadius: 0, borderWidth: 0 },
  layer: { position: 'absolute' },
  neighbourhood: { position: 'absolute', borderRadius: 100, minHeight: 24, paddingHorizontal: 9, justifyContent: 'center', backgroundColor: '#fff' },
  neighbourhoodText: { fontFamily: fontKey('Playpen Sans', 600), fontSize: 11, lineHeight: 15, color: '#173d30' },
  placeLabel: { position: 'absolute', fontFamily: fontKey('Playpen Sans', 600), fontSize: 9, color: '#526257' },
  deliveryPin: { position: 'absolute', borderWidth: 1, borderColor: '#16a34a', backgroundColor: '#fff', borderRadius: 100, alignItems: 'center', justifyContent: 'center' },
  fullScreen: { flex: 1, backgroundColor: '#eef0e7' },
  toolbar: { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 8, backgroundColor: '#fff' },
});
