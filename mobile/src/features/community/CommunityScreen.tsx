import type { PropsWithChildren } from 'react';
import { AppText, Screen } from '@/ui';

export function CommunityScreen({ title, children }: PropsWithChildren<{ title: string }>) {
  return (
    <Screen>
      <AppText role="pageHeading" tone="brand" accessibilityRole="header">{title}</AppText>
      {children}
    </Screen>
  );
}
