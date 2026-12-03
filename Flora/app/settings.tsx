import { AccountPage } from '@/components/agro/account-page';
import { ProfileSettings } from '@/components/agro/profile-settings';
import { Button, Icon, Sheet, Text, s, type IconName } from '@/components/agro/ui';
import { communityTopics, useAgro } from '@/contexts/agro-context';
import { useLanguage } from '@/contexts/language-context';
import { useTheme } from '@/contexts/theme-context';
import { clearSession } from '@/services/api';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Platform, Pressable, Share, StyleSheet, View } from 'react-native';

type SettingsPanel = 'Notifications' | 'Feed preferences' | 'Appearance' | 'Add business page' | 'Member agreement' | 'Log out';

export default function SettingsScreen() {
  const { colors, preference } = useTheme();
  const { tr } = useLanguage();
  const { defaultFeedTopic, setDefaultFeedTopic, endDemoSession } = useAgro();
  const [panel, setPanel] = useState<SettingsPanel>();
  const [notice, setNotice] = useState('');

  const main: { label: string; icon: IconName; description?: string; open: () => void }[] = [
    { label: 'Account settings', icon: 'person-outline', open: () => router.push('/profile') },
    { label: 'Privacy settings', icon: 'lock-closed-outline', open: () => router.push('/privacy-and-data') },
    { label: 'Notifications', icon: 'notifications-outline', open: () => setPanel('Notifications') },
    { label: 'Feed preferences', icon: 'newspaper-outline', open: () => setPanel('Feed preferences') },
    { label: 'Appearance', icon: 'moon-outline', description: tr(preference === 'default' ? 'Default' : preference === 'dark' ? 'Dark Mode' : 'Light Mode'), open: () => setPanel('Appearance') },
    { label: 'Add business page', icon: 'add-circle-outline', open: () => setPanel('Add business page') },
  ];

  async function openPolicy(url: string) {
    try {
      await Linking.openURL(url);
    } catch {
      setNotice('Could not open this page. Please try again.');
    }
  }

  async function shareApp() {
    const url = process.env.EXPO_PUBLIC_APP_URL?.trim() || (Platform.OS === 'web' ? new URL('/home', window.location.origin).href : 'flora://home');
    try {
      if (Platform.OS === 'web') {
        if (typeof navigator.share === 'function') await navigator.share({ title: 'Flora AI', url });
        else if (navigator.clipboard) {
          await navigator.clipboard.writeText(url);
          setNotice('Flora link copied.');
        } else setNotice(url);
      } else {
        await Share.share({ message: `Flora AI\n${url}` });
      }
    } catch (error) {
      if (!(error instanceof Error && error.name === 'AbortError')) setNotice('Could not share Flora. Please try again.');
    }
  }

  const secondary = [
    { label: 'Help center', open: () => router.push('/farmer-help-support') },
    { label: 'Privacy policy', open: () => {
      const url = process.env.EXPO_PUBLIC_PRIVACY_POLICY_URL?.trim();
      if (url) void openPolicy(url);
      else router.push('/privacy-and-data');
    } },
    { label: 'Member agreement', open: () => {
      const url = process.env.EXPO_PUBLIC_MEMBER_AGREEMENT_URL?.trim();
      if (url) void openPolicy(url);
      else setPanel('Member agreement');
    } },
    { label: 'Share this app', open: () => void shareApp() },
    { label: 'Log out', open: () => setPanel('Log out') },
  ];

  function open(action: () => void) {
    setNotice('');
    action();
  }

  return (
    <AccountPage>
      <View style={[styles.menu, { backgroundColor: colors.card, borderColor: colors.line }]}>
        <View style={[styles.group, { borderBottomColor: colors.line }]}>
          {main.map(({ label, icon, description, open: action }) => (
            <Pressable key={label} accessibilityRole="button" accessibilityLabel={tr(label)} accessibilityHint={description}
              onPress={() => open(action)} style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.raised }]}>
              <Icon name={icon} color={colors.text} size={19} />
              <View style={styles.rowText}>
                <Text style={styles.label}>{tr(label)}</Text>
                {description && <Text style={s.small}>{description}</Text>}
              </View>
              <Icon name="chevron-forward" color={colors.muted} size={16} />
            </Pressable>
          ))}
        </View>
        <View style={styles.links}>
          {secondary.map(({ label, open: action }) => (
            <Pressable key={label} accessibilityRole="button" accessibilityLabel={tr(label)} onPress={() => open(action)}
              style={({ pressed }) => [styles.link, pressed && { backgroundColor: colors.raised }]}>
              <Text style={styles.label}>{tr(label)}</Text>
            </Pressable>
          ))}
          {!!notice && <Text selectable accessibilityLiveRegion="polite" style={[s.small, styles.caption]}>{notice}</Text>}
          {Constants.expoConfig?.version && <Text style={[s.small, styles.caption]}>Version {Constants.expoConfig.version}</Text>}
        </View>
      </View>

      {panel && (
        <Sheet visible title={tr(panel)} onClose={() => setPanel(undefined)}>
          {panel === 'Appearance' && <ProfileSettings section="appearance" />}
          {panel === 'Notifications' && <ProfileSettings section="notifications" />}
          {panel === 'Feed preferences' && (
            <View accessibilityRole="radiogroup" accessibilityLabel="Default Community feed">
              <Text style={s.small}>Choose the feed to open by default in Community.</Text>
              {communityTopics.map(topic => (
                <Pressable key={topic} accessibilityRole="radio" accessibilityLabel={topic}
                  accessibilityState={{ checked: topic === defaultFeedTopic }} onPress={() => setDefaultFeedTopic(topic)}
                  style={styles.feedOption}>
                  <Icon name={topic === defaultFeedTopic ? 'radio-button-on-outline' : 'radio-button-off-outline'} size={20} />
                  <Text style={s.text}>{topic}</Text>
                </Pressable>
              ))}
            </View>
          )}
          {panel === 'Add business page' && (
            <>
              <Button title="Set up a shop" icon="storefront-outline" onPress={() => { setPanel(undefined); router.push('/my-shop'); }} />
              <Button title="List a practice" icon="medkit-outline" secondary onPress={() => { setPanel(undefined); router.push('/my-vets'); }} />
            </>
          )}
          {panel === 'Member agreement' && <Text style={s.text}>The member agreement is currently unavailable.</Text>}
          {panel === 'Log out' && (
            <>
              <Text style={s.text}>Log out of Flora on this device?</Text>
              <Button title="Confirm log out" onPress={() => {
                clearSession();
                endDemoSession();
                setPanel(undefined);
                router.replace({ pathname: '/login', params: { from: 'signout' } });
              }} />
              <Button title="Cancel" secondary onPress={() => setPanel(undefined)} />
            </>
          )}
        </Sheet>
      )}
    </AccountPage>
  );
}

const styles = StyleSheet.create({
  menu: { borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  group: { borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: 4 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 48, paddingHorizontal: 14, paddingVertical: 8, gap: 10 },
  rowText: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 6 },
  label: { fontSize: 14, fontWeight: '600' },
  links: { paddingVertical: 6 },
  link: { paddingHorizontal: 14, minHeight: 44, justifyContent: 'center' },
  caption: { paddingHorizontal: 14, paddingVertical: 7 },
  feedOption: { flexDirection: 'row', gap: 10, minHeight: 46, alignItems: 'center' },
});
