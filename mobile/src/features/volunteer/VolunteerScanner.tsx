import { useTheme } from '@/ui/ThemeProvider';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/ui';
import { fontKey, palette } from '@/ui/theme';

export function VolunteerScanner({ pickup, onCancel, onRead }: {
  pickup: boolean;
  onCancel: () => void;
  onRead: (valid: boolean) => void;
}) {
  const { colors } = useTheme();
  const [torch, setTorch] = useState(false);
  const offset = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const easeInOut = Easing.bezier(0.42, 0, 0.58, 1);
    const animation = Animated.loop(Animated.sequence([
      Animated.timing(offset, { toValue: 112, duration: 1650, easing: easeInOut, useNativeDriver: true }),
      Animated.timing(offset, { toValue: -78, duration: 2750, easing: easeInOut, useNativeDriver: true }),
      Animated.timing(offset, { toValue: 0, duration: 1200, easing: Easing.linear, useNativeDriver: true }),
    ]));
    let active = true;
    const applyMotionPreference = (reduced: boolean) => {
      if (!active) return;
      animation.stop();
      offset.setValue(0);
      if (!reduced) animation.start();
    };
    void AccessibilityInfo.isReduceMotionEnabled().then(applyMotionPreference).catch(() => {});
    const listener = AccessibilityInfo.addEventListener('reduceMotionChanged', applyMotionPreference);
    return () => {
      active = false;
      listener.remove();
      animation.stop();
    };
  }, [offset]);

  return (
    <View style={styles.section}>
      <View style={styles.instructions}>
        <Text style={[styles.eyebrow, { color: colors.primaryText }]}>{pickup ? 'PICKUP VERIFICATION' : 'DELIVERY VERIFICATION'}</Text>
        <Text style={[styles.scanCopy, { color: colors.tealInk }]}>
          {pickup ? "Scan the donor's QR code to verify food collection." : "Scan the recipient's QR code to confirm handover."}
        </Text>
      </View>
      <View style={styles.camera}>
        <Image source={require('./assets/3-IllustrativeCameraImage.png')} resizeMode="cover" style={styles.artFill} />
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, torch ? styles.lit : styles.dim]} />
        <View pointerEvents="none" style={[styles.shade, styles.shadeTop]} />
        <View pointerEvents="none" style={[styles.shade, styles.shadeBottom]} />
        <View pointerEvents="none" style={[styles.shade, styles.shadeLeft]} />
        <View pointerEvents="none" style={[styles.shade, styles.shadeRight]} />
        <View style={styles.previewLabel}>
          <Image source={require('./assets/3-CameraIndicator.png')} style={styles.previewDot} />
          <Text style={styles.whiteText}>Camera preview</Text>
        </View>
        <View pointerEvents="none" style={styles.guide}>
          <Image source={require('./assets/3-FourMintCornerGuides.png')} style={styles.artFill} resizeMode="stretch" />
          <Animated.View style={[styles.line, { transform: [{ translateY: offset }] }]} />
        </View>
        <Pressable
          accessibilityRole="switch"
          accessibilityLabel="Flashlight preview"
          aria-checked={torch}
          onPress={() => setTorch(value => !value)}
          style={styles.torch}
        >
          <Image source={require('./assets/3-FlashlightGlyph.png')} style={styles.flashlight} />
          <Text style={styles.whiteText}>Flashlight</Text>
          <Text style={[styles.whiteText, styles.torchState]}>{torch ? 'On' : 'Off'}</Text>
        </Pressable>
      </View>
      <Text style={[styles.hint, { color: colors.mutedOlive }]}>Position the QR code inside the frame.</Text>
      <Button variant="outlined" onPress={onCancel}>Cancel</Button>
      <View style={styles.demo}>
        <Text style={[styles.hint, { color: colors.mutedOlive }]}>Prototype scan controls</Text>
        <Button variant="outlined" onPress={() => onRead(true)}>Simulate valid QR</Button>
        <Button variant="outlined" onPress={() => onRead(false)}>Simulate invalid QR</Button>
      </View>
    </View>
  );
}

const font = (weight: number) => fontKey('Playpen Sans', weight);
const styles = StyleSheet.create({
  section: { gap: 16 },
  instructions: { minHeight: 68, gap: 6 },
  eyebrow: { color: palette.forest, fontFamily: font(700), fontSize: 12, letterSpacing: 0.8 },
  scanCopy: { color: palette.tealInk, fontFamily: font(500), fontSize: 16, lineHeight: 22, maxWidth: 380 },
  camera: { aspectRatio: 408 / 556, overflow: 'hidden', borderRadius: 20, backgroundColor: '#172b24', alignItems: 'center', justifyContent: 'center' },
  artFill: { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' },
  dim: { backgroundColor: '#142a214f' },
  shade: { position: 'absolute', backgroundColor: '#091b136b' },
  shadeTop: { top: 0, left: 0, right: 0, height: '21.4%' },
  shadeBottom: { bottom: 0, left: 0, right: 0, height: '29%' },
  shadeLeft: { top: '21.4%', bottom: '29%', left: 0, width: '16.18%' },
  shadeRight: { top: '21.4%', bottom: '29%', right: 0, width: '16.18%' },
  lit: { backgroundColor: '#132d2224' },
  previewLabel: { position: 'absolute', left: 16, top: 16, minHeight: 30, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, borderRadius: 100, backgroundColor: '#132d22ed' },
  previewDot: { width: 7, height: 7 },
  guide: { top: '21.4%', left: '16.18%', width: '67.65%', aspectRatio: 1, position: 'absolute', borderRadius: 17, borderWidth: 1, borderColor: '#d8f8e570', overflow: 'hidden' },
  line: { position: 'absolute', top: '40.2%', left: '5.8%', right: '5.8%', height: 2, borderRadius: 1, backgroundColor: '#bffcd2e8', boxShadow: '0px 0px 9px 1px #bffcd29e' },
  torch: { position: 'absolute', bottom: '7.9%', minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 13, borderRadius: 100, borderWidth: 1, borderColor: '#aec9b780', backgroundColor: '#132d22' },
  flashlight: { width: 20, height: 20, resizeMode: 'contain' },
  whiteText: { color: palette.white, fontFamily: font(600), fontSize: 12 },
  torchState: { backgroundColor: '#355448', borderRadius: 20, minWidth: 51, textAlign: 'center', padding: 4 },
  hint: { color: palette.mutedOlive, fontFamily: font(500), fontSize: 14, textAlign: 'center' },
  demo: { gap: 8, paddingTop: 24 },
});
