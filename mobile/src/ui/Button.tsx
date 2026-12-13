import { useTheme } from './ThemeProvider';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { resolveButton, type ButtonVariant } from './styles';
import { fontKey, layout, tokens } from './theme';

interface Props {
  children: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  accessibilityLabel?: string;
}

export function Button({
  children, onPress, variant = 'vibrant', disabled = false, accessibilityLabel,
}: Props) {
  const style = resolveButton(tokens, variant);
  const { isDark, colors } = useTheme();
  const darkColors = {
    outlined: { fill: colors.surface, text: colors.primaryText, border: colors.primaryText },
    mintToggle: { fill: colors.mint, text: colors.primaryText, border: colors.mintBorder },
    softNeutral: { fill: colors.softNeutral, text: colors.tealInk, border: colors.softBorder },
    petTile: { fill: colors.cream, text: colors.primaryText, border: colors.warmBorder },
    dangerRow: { fill: colors.dangerTint, text: colors.danger, border: colors.dangerBorder },
    ghost: { fill: null, text: colors.mutedOlive, border: null },
    vibrant: style, forest: style, wallet: style,
  };
  const appearance = isDark ? darkColors[variant] : style;
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.target,
        { minWidth: style.touchWidth, minHeight: style.touchHeight },
        (disabled || pressed) && styles.dimmed,
      ]}
    >
      <View style={[
        styles.surface,
        {
          backgroundColor: appearance.fill ?? 'transparent',
          borderColor: appearance.border ?? 'transparent',
          borderWidth: style.borderWidth,
          borderRadius: style.radius,
          minHeight: style.height,
        },
      ]}>
        <Text style={[
          styles.label,
          {
            color: appearance.text ?? undefined,
            fontFamily: fontKey(style.label.family, style.label.weight),
            fontSize: style.label.size,
          },
        ]}>
          {children}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  target: { justifyContent: 'center' },
  dimmed: { opacity: 0.65 },
  surface: {
    alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: layout.cardPadding, paddingVertical: layout.spacing[1],
  },
  label: { textAlign: 'center' },
});
