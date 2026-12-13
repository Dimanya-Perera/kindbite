import { themedStyles, useTheme } from '@/ui/ThemeProvider';
import { useId } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { AppText } from './AppText';
import { layout, textStyle } from './theme';

interface Props extends Omit<TextInputProps, 'style' | 'placeholderTextColor'> {
  label: string;
  error?: string;
}

export function Field({ label, error, accessibilityLabel, ...props }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const labelId = useId();
  return (
    <View style={styles.field}>
      <AppText role="secondaryBody" nativeID={labelId}>{label}</AppText>
      <TextInput
        {...props}
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityLabelledBy={labelId}
        placeholderTextColor={colors.mutedOlive}
        style={[styles.input, error ? styles.error : undefined]}
      />
      {error ? <AppText role="caption" tone="danger" accessibilityLiveRegion="polite">{error}</AppText> : null}
    </View>
  );
}

const useStyles = themedStyles(palette => StyleSheet.create({
  field: { gap: layout.spacing[1] },
  input: {
    ...textStyle('body'), minHeight: layout.inputHeight, borderRadius: layout.inputRadius,
    borderWidth: 1, borderColor: palette.captionSlate, paddingHorizontal: layout.cardPadding,
    paddingVertical: layout.spacing[1], color: palette.tealInk, backgroundColor: palette.surface,
  },
  error: { borderColor: palette.danger },
}));
