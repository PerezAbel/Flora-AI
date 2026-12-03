import { useLanguage } from "@/contexts/language-context";
import { Icon, type IconName } from '@/components/agro/ui';
import { FloraLogo } from '@/components/flora-logo';
import { farmerAvatarImages } from '@/constants/farmer-avatars';
import { useAgro } from '@/contexts/agro-context';
import { darkNavigationIconColor, useTheme } from '@/contexts/theme-context';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const navigation: { label: string; route: Href; icon: IconName }[] = [
  { label: 'Profile', route: '/profile', icon: 'person-outline' },
  { label: 'Monitoring notes', route: '/monitoring-notes', icon: 'document-text-outline' },
  { label: 'My Vets', route: '/my-vets', icon: 'medkit-outline' },
  { label: 'My Shop', route: '/my-shop', icon: 'storefront-outline' },
  { label: 'Plugins', route: '/plugins', icon: 'extension-puzzle-outline' },
  { label: 'Feedback', route: '/feedback', icon: 'chatbox-ellipses-outline' },
  { label: 'Policies', route: '/privacy-and-data', icon: 'shield-checkmark-outline' },
  { label: 'Help', route: '/farmer-help-support', icon: 'help-circle-outline' },
];

export default function AppTopBar({ title = 'Flora AI', onBack }: { title?: string; onBack?: () => void }) {
  const { tr } = useLanguage();
  const { profileAvatar } = useAgro();
  const { colors, mode } = useTheme();
  const [open, setOpen] = useState(false);
  const dark = mode === 'dark';
  const foreground = dark ? '#FFFFFF' : colors.text;
  const iconColor = dark ? darkNavigationIconColor : foreground;

  function closeMenu() {
    setOpen(false);
  }

  return (
    <View style={styles.bar}>
      {onBack && <Pressable accessibilityRole="button" accessibilityLabel={tr('Back')} onPress={onBack}
        style={({ pressed }) => [styles.button, styles.returnButton, { backgroundColor: pressed ? (dark ? colors.line : colors.mint) : colors.raised }]}>
        {({ pressed }) => <Icon name="return-up-back-outline" color={pressed && !dark ? '#FFFFFF' : iconColor} size={22} />}
      </Pressable>}
      <View style={styles.button} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <FloraLogo height={34} tintColor={dark ? iconColor : undefined} />
      </View>
      <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.title, { color: foreground }]}>{title}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Notifications" onPress={() => router.navigate('/current-updates')} style={styles.button}>
        <Icon name="notifications-outline" color={iconColor} size={23} />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={tr("Account menu")}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(true)}
        style={styles.button}
      >
        <Image
          source={farmerAvatarImages[profileAvatar]}
          style={[styles.avatar, { borderColor: dark ? foreground : colors.mint }]}
          accessible={false}
        />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={closeMenu}>
        <View style={styles.overlay}>
          <Pressable accessibilityRole="button" accessibilityLabel="Dismiss account menu" onPress={closeMenu} style={StyleSheet.absoluteFill} />
          <SafeAreaView accessibilityViewIsModal style={[styles.drawer, { backgroundColor: colors.bg }]}>
            <View style={[styles.drawerHeader, { borderBottomColor: colors.line }]}>
              <FloraLogo height={36} />
              <Text accessibilityRole="header" style={[styles.brand, { color: colors.text }]}>Flora AI</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Close account menu" onPress={closeMenu} style={styles.button}>
                <Icon name="close" />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={styles.links}>
              {navigation.map(item => (
                <Pressable
                  key={item.label}
                  accessibilityRole="button"
                  accessibilityLabel={tr(item.label)}
                  onPress={() => { closeMenu(); router.navigate(item.route); }}
                  style={({ pressed }) => [styles.link, pressed && { backgroundColor: colors.raised }]}
                >
                  <Icon name={item.icon} size={21} />
                  <Text style={[styles.linkText, { color: colors.text }]}>{tr(item.label)}</Text>
                  <Icon name="chevron-forward" size={16} color={colors.muted} />
                </Pressable>
              ))}
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: { width: 32, height: 32, borderRadius: 16, borderWidth: 1.5 },
  returnButton: { borderRadius: 15, marginRight: 3 },
  title: { flex: 1, fontSize: 19, fontWeight: '700', marginHorizontal: 8 },
  bar: { flexDirection: 'row', alignItems: 'center', minHeight: 48 },
  button: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  brand: { flex: 1, fontSize: 19, fontWeight: '700' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)' },
  drawer: { alignSelf: 'flex-end', width: '86%', maxWidth: 340, height: '100%', paddingHorizontal: 16 },
  drawerHeader: { minHeight: 65, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  links: { paddingVertical: 8 },
  link: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 54, paddingHorizontal: 8, borderRadius: 8 },
  linkText: { fontSize: 15, fontWeight: '600', flex: 1 },
});
