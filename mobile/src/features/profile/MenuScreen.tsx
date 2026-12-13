import { usePreviewName } from '@/shared/previewIdentity';
import { useRecipientSession } from '@/shared/recipientSession';
import { roleLabels } from '@/shared/roles';
import { themedStyles } from '@/ui/ThemeProvider';
import { useRouter } from 'expo-router';
import { ScreenBackdrop } from '@/ui/ScreenBackdrop';
import { useEffect, useState } from 'react';
import { Animated, Easing, Image, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View, type ImageSourcePropType } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fontKey, layout } from '@/ui/theme';

type Destination = '/profile' | '/community/settings' | '/community/support';

interface SideNavigationProps {
  onClose: () => void;
  onNavigate: (destination: Destination) => void;
}

const icons = {
  chevron: require('./assets/chevron.png'),
  close: require('./assets/close.png'),
  confirmLogout: require('./assets/confirm-logout.png'),
  logout: require('./assets/logout.png'),
  settings: require('./assets/settings.png'),
  support: require('./assets/support.png'),
};

export function MenuScreen() {
  const router = useRouter();

  return (
    <SideNavigation
      onClose={() => (router.canGoBack() ? router.back() : router.replace('/home'))}
      onNavigate={(destination) => router.replace(destination)}
    />
  );
}

export function SideNavigation({ onClose, onNavigate }: SideNavigationProps) {
  const { role } = useRecipientSession();
  const name = usePreviewName(role);
  const router = useRouter();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const [confirmingLogout, setConfirmingLogout] = useState(false);
  const [drawerOffset] = useState(() => new Animated.Value(-300));

  useEffect(() => {
    const animation = Animated.timing(drawerOffset, {
      toValue: 0,
      duration: 250,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    });
    animation.start();
    return () => animation.stop();
  }, [drawerOffset]);

  const dismiss = () => {
    if (confirmingLogout) setConfirmingLogout(false);
    else onClose();
  };

  return (
    <Modal transparent statusBarTranslucent navigationBarTranslucent onRequestClose={dismiss}>
      <View style={styles.overlay}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss menu"
          aria-hidden={confirmingLogout}
          onPress={onClose}
          style={[StyleSheet.absoluteFill, styles.scrim]}
        />
        <Animated.View
          aria-hidden={confirmingLogout}
          importantForAccessibility={confirmingLogout ? 'no-hide-descendants' : 'auto'}
          style={[styles.drawer, { transform: [{ translateX: drawerOffset }] }]}
        >
          <ScreenBackdrop />
          <ScrollView
            contentContainerStyle={[
              styles.drawerContent,
              { paddingTop: Math.max(52, insets.top + 12), paddingBottom: Math.max(32, insets.bottom + 12) },
            ]}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.topStack}>
              <View style={styles.drawerHeader}>
                <View style={styles.brand}>
                  <View style={styles.logoCrop}>
                    <Image source={require('./assets/logo.png')} resizeMode="stretch" style={styles.logoImage} />
                  </View>
                  <Text style={styles.brandName}>KindBite</Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Close menu"
                  hitSlop={4}
                  onPress={onClose}
                  style={styles.close}
                >
                  <Image source={icons.close} style={styles.smallIcon} />
                </Pressable>
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Open profile"
                onPress={() => onNavigate('/profile')}
                style={styles.profile}
              >
                <Image source={require('./assets/avatar.png')} style={styles.avatar} />
                <View style={styles.profileDetails}>
                  <Text style={styles.profileName}>{name}</Text>
                  <Text style={styles.profileLevel}>{roleLabels[role]} • Level 5</Text>
                </View>
              </Pressable>

              <View style={styles.divider} />
              <View style={styles.menuItems}>
                <MenuItem label="Settings" icon={icons.settings} onPress={() => onNavigate('/community/settings')} />
                <MenuItem
                  label="Help and support"
                  icon={icons.support}
                  onPress={() => onNavigate('/community/support')}
                />
                <View style={styles.divider} />
                <MenuItem label="Logout" icon={icons.logout} danger onPress={() => setConfirmingLogout(true)} />
              </View>
            </View>
            <Text style={styles.footer}>KindBite • Sharing kindness together 💚</Text>
          </ScrollView>
        </Animated.View>

        {confirmingLogout && (
          <View
            accessibilityViewIsModal
            style={[StyleSheet.absoluteFill, styles.confirmOverlay, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Dismiss logout confirmation"
              onPress={dismiss}
              style={[StyleSheet.absoluteFill, styles.scrim]}
            />
            <View style={styles.dialog}>
              <View style={styles.dialogBadge}>
                <Image source={icons.confirmLogout} style={styles.dialogIcon} />
              </View>
              <View style={styles.dialogCopy}>
                <Text accessibilityRole="header" style={styles.dialogTitle}>Are you sure you want to log out?</Text>
                <Text style={styles.dialogMessage}>You can sign back in anytime to keep sharing kindness.</Text>
              </View>
              <View style={styles.dialogActions}>
                <Pressable accessibilityRole="button" onPress={dismiss} style={[styles.dialogAction, styles.cancel]}>
                  <Text style={styles.dialogActionLabel}>Cancel</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.replace('/account')}
                  style={[styles.dialogAction, styles.confirm]}
                >
                  <Text style={[styles.dialogActionLabel, styles.confirmLabel]}>Yes, Log Out</Text>
                </Pressable>
              </View>
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
}

function MenuItem({ label, icon, danger = false, onPress }: {
  label: string;
  icon: ImageSourcePropType;
  danger?: boolean;
  onPress: () => void;
}) {
  const styles = useStyles();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={[styles.item, danger && styles.dangerItem]}>
      <View style={[styles.itemBadge, danger && styles.dangerBadge]}>
        <Image source={icon} style={[styles.itemIcon, danger && styles.dangerIcon]} />
      </View>
      <Text style={[styles.itemLabel, danger && styles.dangerLabel]}>{label}</Text>
      {!danger && <Image source={icons.chevron} style={styles.smallIcon} />}
    </Pressable>
  );
}

const bold = fontKey('Playpen Sans', 700);
const semibold = fontKey('Playpen Sans', 600);
const medium = fontKey('Playpen Sans', 500);
const regular = fontKey('Playpen Sans', 400);

const useStyles = themedStyles(palette => StyleSheet.create({
  overlay: { flex: 1 },
  scrim: { backgroundColor: '#11182761' },
  drawer: {
    flex: 1, width: 300, maxWidth: '100%', backgroundColor: palette.surface,
    borderTopRightRadius: 24, borderBottomRightRadius: 24, overflow: 'hidden',
    boxShadow: '8px 0px 28px #1118272e',
  },
  drawerContent: {
    flexGrow: 1, justifyContent: 'space-between', gap: 24, paddingHorizontal: layout.screenSideMargin,
  },
  topStack: { gap: 18 },
  drawerHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandName: { fontFamily: bold, fontSize: 20, lineHeight: 28, color: palette.primaryText },
  logoCrop: { width: 28, height: 28, overflow: 'hidden' },
  logoImage: { position: 'absolute', left: -15.16, top: -15.75, width: 57.8, height: 59.98 },
  close: {
    width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center',
    backgroundColor: palette.softNeutral, borderWidth: 1, borderColor: palette.cardBorder,
  },
  smallIcon: { width: 16, height: 16, tintColor: palette.tealInk },
  profile: {
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12,
    borderRadius: layout.cardRadius, backgroundColor: palette.cream,
  },
  avatar: { width: 44, height: 44 },
  profileDetails: { flex: 1, gap: 2 },
  profileName: { fontFamily: bold, fontSize: 15, lineHeight: 22, color: palette.primaryText },
  profileLevel: { fontFamily: medium, fontSize: 11, lineHeight: 16, color: palette.mutedOlive },
  divider: { backgroundColor: palette.divider, height: 1 },
  menuItems: { gap: 8 },
  item: {
    minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingLeft: 10, paddingRight: 12, paddingVertical: 4, borderWidth: 1, borderRadius: 14,
    borderColor: palette.cardBorder, backgroundColor: palette.softNeutral,
  },
  itemBadge: {
    width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center',
    backgroundColor: palette.mint,
  },
  itemIcon: { width: 20, height: 20, tintColor: palette.primaryText },
  dangerIcon: { tintColor: palette.danger },
  itemLabel: { flex: 1, fontFamily: semibold, fontSize: 16, lineHeight: 24, color: palette.tealInk },
  dangerItem: { borderColor: palette.dangerBorder, backgroundColor: palette.dangerTint },
  dangerBadge: { backgroundColor: palette.surface },
  dangerLabel: { color: palette.danger },
  footer: { fontFamily: medium, fontSize: 12, lineHeight: 17, color: palette.captionSlate },
  confirmOverlay: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  dialog: {
    width: '100%', maxWidth: 360, gap: 16, alignItems: 'center',
    paddingHorizontal: 20, paddingTop: 24, paddingBottom: 20, borderRadius: 20,
    backgroundColor: palette.surface, borderWidth: 1.5, borderColor: palette.softBorder,
    boxShadow: '0px 10px 12px #15673024',
  },
  dialogBadge: {
    width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderColor: palette.mintBorder, backgroundColor: palette.mint,
  },
  dialogIcon: { width: 24, height: 24, tintColor: palette.primaryText },
  dialogCopy: { gap: 6, alignSelf: 'stretch' },
  dialogTitle: { fontFamily: bold, fontSize: 19, lineHeight: 30, color: palette.primaryText, textAlign: 'center' },
  dialogMessage: { fontFamily: regular, fontSize: 13, lineHeight: 20, color: palette.mutedOlive, textAlign: 'center' },
  dialogActions: { alignSelf: 'stretch', flexDirection: 'row', gap: 12 },
  dialogAction: {
    flex: 1, minHeight: layout.secondaryButtonHeight, borderRadius: layout.buttonRadius,
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12,
  },
  cancel: { borderWidth: 1.5, borderColor: palette.softBorder, backgroundColor: palette.softNeutral },
  confirm: { backgroundColor: palette.vibrant },
  dialogActionLabel: { fontFamily: semibold, fontSize: 15, lineHeight: 24, textAlign: 'center', color: palette.tealInk },
  confirmLabel: { color: palette.white },
}));
