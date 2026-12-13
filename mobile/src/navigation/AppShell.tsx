import { ProfileAvatar } from '@/features/profile/ProfileAvatar';
import { enterRolePreview, useRecipientSession } from '@/shared/recipientSession';
import { ThemeSwitch } from '@/ui/ThemeSwitch';
import { NotificationBell } from '@/ui/NotificationBell';
import { BackButton } from '@/ui/BackButton';
import { themedStyles, useTheme } from '@/ui/ThemeProvider';
import { Stack, useGlobalSearchParams, usePathname, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SideNavigation } from '@/features/profile/MenuScreen';
import { ProfileFooter } from '@/features/profile/ProfileFooter';
import { RoleHomeHeader } from '@/features/home/RoleHomeChrome';
import { isRole } from '@/shared/roles';
import { AppText } from '@/ui';
import { layout } from '@/ui/theme';

export function AppShell() {
  const styles = useStyles();
  const { isDark, colors } = useTheme();
  const pathname = usePathname();
  const { pet, adopt } = useGlobalSearchParams<{ pet?: string; adopt?: string }>();
  const router = useRouter();
  const { role, ready } = useRecipientSession();
  const [menuOpen, setMenuOpen] = useState(false);
  const isProfile = pathname === '/profile';
  const isPet = pathname === '/pet' || pathname === '/pet/shop';
  const isLeaderboard = pathname === '/community/leaderboard';
  // Frame 16 carries its own header, so the shared header steps aside there.
  const isSettings = pathname === '/community/settings';
  const isCompletion = pathname === '/completion';
  const isRecipient = pathname === '/recipient' || pathname.startsWith('/recipient/');
  const roleFromPath = pathname.startsWith('/home/') ? pathname.slice('/home/'.length) : null;
  const isRoleHome = isRole(roleFromPath);
  const withoutPet = roleFromPath === 'recipient' && pet === 'none';
  const choosingPet = withoutPet && adopt === '1';
  const [returnToNoPetHome, setReturnToNoPetHome] = useState(false);
  useEffect(() => {
    if (isRole(roleFromPath)) {
      enterRolePreview(roleFromPath);
      setReturnToNoPetHome(withoutPet);
    }
  }, [roleFromPath, withoutPet]);

  function openHome() {
    if (choosingPet) {
      router.setParams({ adopt: '' });
      return;
    }
    if (isRoleHome) return;
    if (!ready) {
      router.navigate('/home');
      return;
    }
    router.dismissTo({
      pathname: '/home/[role]',
      params: {
        role,
        ...(role === 'recipient' && returnToNoPetHome ? { pet: 'none' } : {}),
      },
    });
  }

  function openPetAdoption() {
    if (withoutPet) {
      router.setParams({ adopt: '1' });
      return;
    }
    router.navigate({
      pathname: '/home/[role]',
      params: { role: 'recipient', pet: 'none', adopt: '1' },
    });
  }
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/home'));

  return (
    <View style={styles.frame}>
      {!isSettings && (
        <SafeAreaView edges={['top', 'left', 'right']} style={styles.header}>
          {isRoleHome ? (
            <RoleHomeHeader onHome={openHome} onMenu={() => setMenuOpen(true)} onProfile={() => router.navigate('/profile')} />
          ) : (
            <View style={styles.headerRow}>
              {(pathname === '/home' || isLeaderboard || isPet || isRecipient || isCompletion)
                ? (
                  <Pressable accessibilityRole="button" accessibilityLabel="Open menu"
                    onPress={() => setMenuOpen(true)} style={styles.action}>
                    <Image source={require('@/features/profile/assets/menu.png')} style={[styles.menuIcon, isDark && { tintColor: colors.tealInk }]} />
                  </Pressable>
                )
                : <BackButton onPress={goBack} />}
              {isLeaderboard ? (
                <View style={styles.titleSlot}>
                  <AppText role="pageHeading" tone="brand">Leaderboard</AppText>
                </View>
              ) : isPet ? (
                <View style={styles.content}>
                  <AppText role="subheading" tone="brand">Pet</AppText>
                </View>
              ) : (
                <Pressable accessibilityRole="button" accessibilityLabel="KindBite Home" onPress={openHome} style={styles.brand}>
                  <AppText numberOfLines={1} role="subheading" tone="brand">KindBite</AppText>
                </Pressable>
              )}
              <View style={styles.headerActions}>
                <ThemeSwitch />
                <NotificationBell source={require('./bell.png')} size={22} />
                {!isProfile && <ProfileAvatar onPress={() => router.navigate('/profile')} />}
              </View>
            </View>
          )}
        </SafeAreaView>
      )}
      <View style={styles.content}>
        <Stack screenOptions={{ headerShown: false, contentStyle: styles.frame }} />
      </View>
      <SafeAreaView edges={['bottom', 'left', 'right']} style={styles.footer}>
        <ProfileFooter
          activeTab={isLeaderboard ? '/community/leaderboard' : isPet || choosingPet ? '/pet' : '/home'}
          onHomePress={openHome}
          onPetPress={withoutPet || (role === 'recipient' && returnToNoPetHome) ? openPetAdoption : undefined}
        />
      </SafeAreaView>
      {menuOpen && (
        <SideNavigation
          onClose={() => setMenuOpen(false)}
          onNavigate={(destination) => {
            setMenuOpen(false);
            router.push(destination);
          }}
        />
      )}
    </View>
  );
}

const useStyles = themedStyles(palette => StyleSheet.create({
  frame: { flex: 1, backgroundColor: palette.surface },
  content: { flex: 1 },
  header: { backgroundColor: palette.surface, borderBottomWidth: 1, borderColor: palette.chromeBorder },
  headerRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 12, gap: 6, minHeight: 52,
  },
  titleSlot: { flex: 1, minWidth: 0, justifyContent: 'center' },
  action: {
    alignItems: 'center', justifyContent: 'center',
    minWidth: layout.minimumTouchTarget, minHeight: layout.minimumTouchTarget,
  },
  brand: { flex: 1, minWidth: 0, alignItems: 'center', justifyContent: 'center', minHeight: 44 },
  headerActions: { flexShrink: 0, flexDirection: 'row', alignItems: 'center' },
  menuIcon: { width: 20, height: 20 },
  footer: { backgroundColor: palette.surface },
}));
