import { themedStyles } from '@/ui/ThemeProvider';
import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';
import { layout } from './theme';

export function Card({ children, tone = 'default' }: PropsWithChildren<{ tone?: 'default' | 'warm' }>) {
  const styles = useStyles();
  return <View style={[styles.card, tone === 'warm' && styles.warm]}>{children}</View>;
}

const useStyles = themedStyles(palette => StyleSheet.create({
  card: {
    borderRadius: layout.cardRadius, borderWidth: 1, borderColor: palette.cardBorder,
    backgroundColor: palette.surface, padding: layout.cardPadding, gap: layout.spacing[1],
  },
  warm: { backgroundColor: palette.cream, borderColor: palette.warmBorder },
}));
