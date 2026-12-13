import { themedStyles } from '@/ui/ThemeProvider';
import { StyleSheet, View } from 'react-native';
import { AppText } from './AppText';
import { layout } from './theme';

export function StatusBadge({ children }: { children: string }) {
  const styles = useStyles();
  return <View style={styles.badge}><AppText role="caption" tone="brand">{children}</AppText></View>;
}

const useStyles = themedStyles(palette => StyleSheet.create({
  badge: {
    alignSelf: 'flex-start', borderRadius: layout.badgeRadius, borderWidth: 1,
    borderColor: palette.mintBorder, backgroundColor: palette.mint,
    paddingHorizontal: layout.spacing[1], paddingVertical: layout.spacing[0],
  },
}));
