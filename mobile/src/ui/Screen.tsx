import { themedStyles } from '@/ui/ThemeProvider';
import type { PropsWithChildren } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { layout } from './theme';
import { ScreenBackdrop } from './ScreenBackdrop';

export function Screen({ children }: PropsWithChildren) {
  const styles = useStyles();
  return (
    <SafeAreaView style={styles.screen} edges={['left', 'right']}>
      <ScreenBackdrop />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = themedStyles(palette => StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.surface },
  content: {
    paddingHorizontal: layout.screenSideMargin,
    paddingTop: layout.contentTopMargin,
    paddingBottom: layout.contentBottomMargin,
    gap: layout.spacing[3],
  },
}));
