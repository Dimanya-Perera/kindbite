import type { PropsWithChildren } from 'react';
import { AppText } from './AppText';
import { Screen } from './Screen';

export function ScreenHeading({ title, children }: PropsWithChildren<{ title: string }>) {
  return (
    <Screen>
      <AppText role="pageHeading" tone="brand" accessibilityRole="header">{title}</AppText>
      {children}
    </Screen>
  );
}
