import { Image, ScrollView, StyleSheet, View, type ScrollViewProps } from 'react-native';
import { useTheme } from './ThemeProvider';

const artwork = require('./assets/screen-background.png');

export function ScreenBackdrop({ lightSurface = false }: { lightSurface?: boolean }) {
  const { isDark } = useTheme();
  if (isDark && !lightSurface) return null;

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={StyleSheet.absoluteFill}
    >
      <Image source={artwork} resizeMode="stretch" accessible={false} style={styles.artwork} />
    </View>
  );
}

export function BackdropScrollView({ style, ...props }: ScrollViewProps) {
  return (
    <View style={[styles.fill, style]}>
      <ScreenBackdrop />
      <ScrollView style={styles.fill} {...props} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  artwork: { width: '100%', height: '100%', opacity: 0.45 },
});
