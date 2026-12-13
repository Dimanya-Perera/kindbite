import { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useTheme } from './ThemeProvider';

const sunRayAngles = ['0deg', '45deg', '90deg', '135deg'] as const;

export function ThemeSwitch() {
  const { isDark, toggle, colors } = useTheme();
  const rotation = useRef(new Animated.Value(0)).current;
  useEffect(() => () => rotation.stopAnimation(), [rotation]);

  function changeTheme() {
    rotation.stopAnimation();
    rotation.setValue(1);
    toggle();
    Animated.timing(rotation, {
      toValue: 0,
      duration: 340,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel="Dark mode"
      aria-checked={isDark}
      accessibilityState={{ checked: isDark }}
      onPress={changeTheme}
      style={styles.switch}
    >
      <Animated.View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[
          styles.icon,
          {
            transform: [
              {
                rotate: rotation.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0deg', '-150deg'],
                }),
              },
            ],
          },
        ]}
      >
        {isDark ? (
          <View style={styles.sun}>
            <View style={[styles.sunCenter, { borderColor: colors.tealInk }]} />
            {sunRayAngles.map((angle) => (
              <View key={angle} style={[styles.rayPair, { transform: [{ rotate: angle }] }]}>
                <View style={[styles.ray, { backgroundColor: colors.tealInk }]} />
                <View style={[styles.ray, { backgroundColor: colors.tealInk }]} />
              </View>
            ))}
          </View>
        ) : (
          <Text style={[styles.moon, { color: colors.tealInk }]}>☾</Text>
        )}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  switch: {
    width: 28,
    height: 32,
    marginRight: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: { width: 24, height: 28, alignItems: 'center', justifyContent: 'center' },
  moon: { fontSize: 24, lineHeight: 28, textAlign: 'center' },
  sun: { width: 24, height: 24, alignItems: 'center', justifyContent: 'center' },
  sunCenter: { width: 10, height: 10, borderRadius: 5, borderWidth: 1.5 },
  rayPair: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    paddingVertical: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ray: { width: 1.5, height: 4, borderRadius: 0.75 },
});
