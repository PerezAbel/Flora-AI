import { Image } from 'expo-image';
import { Redirect, router, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useRef, useState } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@/components/agro/ui';
import { AuthButton, AuthField, AuthPage } from '@/components/onboarding/auth-page';
import { farmerAvatarImages, type FarmerAvatar } from '@/constants/farmer-avatars';
import { onboardingRoles, type OnboardingRole } from '@/constants/onboarding-roles';
import { useAgro } from '@/contexts/agro-context';
import { languageOptions, useLanguage } from '@/contexts/language-context';

type Step = 'language' | 'role' | 'account';

const roleArt: Record<OnboardingRole, { avatar: FarmerAvatar; icon: IconName; background: string }> = {
  veterinarian: { avatar: 'female', icon: 'medkit-outline', background: '#E9F4F3' },
  agronomist: { avatar: 'male', icon: 'leaf-outline', background: '#E9F2E2' },
  farmer: { avatar: 'male', icon: 'sunny-outline', background: '#F5EFDF' },
  hybrid: { avatar: 'female', icon: 'people-outline', background: '#EFECE3' },
};

const avatars = [
  { id: 'male', label: 'Male farmer' },
  { id: 'female', label: 'Female farmer' },
] as const;

export function OnboardingScreen({ directSignup = false }: { directSignup?: boolean } = {}) {
  const { language, setLanguage, tr } = useLanguage();
  const { preferencesReady, localAccount, profileAvatar, createLocalAccount, startDemoSession } = useAgro();
  const [step, setStep] = useState<Step>(directSignup ? 'account' : 'language');
  const [role, setRole] = useState<OnboardingRole>();
  const [avatar, setAvatar] = useState<FarmerAvatar>('male');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);
  const accountRole = directSignup ? localAccount?.role ?? 'farmer' : role;
  const accountAvatar = directSignup ? profileAvatar : avatar;

  const back = useCallback(() => {
    if (pending.current) return true;
    if (directSignup) return false;
    if (step === 'language') return false;
    setError('');
    setStep(step === 'account' ? 'role' : 'language');
    return true;
  }, [directSignup, step]);

  useFocusEffect(useCallback(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', back);
    return () => subscription.remove();
  }, [back]));

  if (localAccount && !directSignup) return <Redirect href="/home" />;

  async function signUp() {
    if (pending.current || !accountRole || !preferencesReady) return;
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || password.length < 8) {
      setError('Enter your name, a valid email, and a sample password with at least 8 characters.');
      return;
    }
    pending.current = true;
    setSaving(true);
    setError('');
    try {
      await createLocalAccount({ name: cleanName, email: cleanEmail, role: accountRole }, accountAvatar);
      setPassword('');
      if (directSignup) router.dismissTo('/home');
    } catch {
      setError('Could not save your profile on this device. Try again.');
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  if (step === 'account') {
    const goBack = directSignup ? () => {
      if (router.canGoBack()) router.back();
      else router.replace({ pathname: '/login', params: { from: 'signup' } });
    } : back;
    return (
      <AuthPage title={tr('Create an account to get started!')} onBack={saving ? undefined : goBack}>
        <AuthField label={tr('Name')} autoComplete="name" autoCapitalize="words" editable={!saving}
          maxLength={100} placeholder="Jiara Martins" value={name} onChangeText={setName} />
        <AuthField label={tr('Email')} autoComplete="email" autoCapitalize="none" keyboardType="email-address" editable={!saving}
          maxLength={254} placeholder="hello@example.com" value={email} onChangeText={setEmail} />
        <AuthField label={tr('Password')} autoComplete="off" textContentType="none" autoCapitalize="none" secureTextEntry editable={!saving}
          maxLength={128} placeholder="••••••••" value={password} onChangeText={setPassword} />
        <Text style={styles.help}>{tr('Your profile is saved on this device. Use a sample password, which will not be saved.')}</Text>
        {directSignup && !!localAccount && <Text style={styles.help}>{tr('Creating an account replaces the profile saved on this device.')}</Text>}
        {!!error && <Text accessibilityRole="alert" style={styles.error}>{tr(error)}</Text>}
        <AuthButton label={tr(saving ? 'Saving…' : 'Sign up')} disabled={saving || !preferencesReady || !accountRole} onPress={() => void signUp()} />
      </AuthPage>
    );
  }

  const title = step === 'language' ? 'What language do you speak?' : 'Who are you signing up as?';

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      <ScrollView key={step} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        {step !== 'language' && (
          <Pressable accessibilityRole="button" accessibilityLabel={tr('Back')} disabled={saving} onPress={back} style={styles.back}>
            <Icon name="chevron-back" color="#1C6035" size={21} />
            <Text style={styles.backText}>{tr('Back')}</Text>
          </Pressable>
        )}
        <Text accessibilityRole="header" style={styles.title}>{tr(title)}</Text>

        {step === 'language' && <>
          <View accessibilityRole="radiogroup" accessibilityLabel={tr(title)} style={styles.languageList}>
            {languageOptions.map(option => {
              const selected = option.code === language;
              return (
                <Pressable key={option.code} accessibilityRole="radio" accessibilityLabel={option.label}
                  accessibilityState={{ checked: selected }} onPress={() => setLanguage(option.code)}
                  style={[styles.languageRow, selected && styles.selected]}>
                  <Text style={styles.flag} accessible={false}>{option.flag}</Text>
                  <Text style={styles.languageLabel}>{option.label}</Text>
                  <Icon name={selected ? 'radio-button-on-outline' : 'radio-button-off-outline'} color="#1C6035" size={20} />
                </Pressable>
              );
            })}
          </View>
          <AuthButton label={tr('Continue')} onPress={() => setStep('role')} />
          <Pressable accessibilityRole="button" onPress={() => {
            startDemoSession();
            router.replace('/home');
          }} style={styles.demo}>
            <Text style={styles.backText}>{tr('Use demo account')}</Text>
          </Pressable>
        </>}

        {step === 'role' && <>
          <View accessibilityRole="radiogroup" accessibilityLabel={tr(title)} style={styles.roleGrid}>
            {onboardingRoles.map(option => {
              const selected = option.id === role;
              const art = roleArt[option.id];
              return (
                <Pressable key={option.id} accessibilityRole="radio" accessibilityLabel={tr(option.label)}
                  accessibilityState={{ checked: selected }} onPress={() => setRole(option.id)}
                  style={[styles.roleCard, { backgroundColor: art.background }, selected && styles.selected]}>
                  <Image source={farmerAvatarImages[art.avatar]} style={styles.roleAvatar} accessible={false} />
                  <View style={styles.roleLabel}>
                    <Icon name={art.icon} color="#1C6035" size={17} />
                    <Text style={styles.roleText}>{tr(option.label)}</Text>
                  </View>
                  {selected && <View style={styles.roleCheck}><Icon name="checkmark-circle" color="#1C6035" size={20} /></View>}
                </Pressable>
              );
            })}
          </View>
          <Text style={styles.label}>{tr('Choose an avatar')}</Text>
          <View accessibilityRole="radiogroup" accessibilityLabel={tr('Choose an avatar')} style={styles.avatarOptions}>
            {avatars.map(option => (
              <Pressable key={option.id} accessibilityRole="radio" accessibilityLabel={tr(option.label)}
                accessibilityState={{ checked: avatar === option.id }} onPress={() => setAvatar(option.id)}
                style={[styles.avatarOption, avatar === option.id && styles.selected]}>
                <Image source={farmerAvatarImages[option.id]} style={styles.avatar} accessible={false} />
                <Text style={styles.avatarLabel}>{tr(option.label)}</Text>
              </Pressable>
            ))}
          </View>
          <AuthButton label={tr('Continue')} disabled={!role} onPress={() => setStep('account')} />
        </>}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FDFDFD' },
  content: { width: '100%', maxWidth: 480, alignSelf: 'center', paddingHorizontal: 22, paddingTop: 24, paddingBottom: 32, gap: 18 },
  title: { color: '#253E1B', fontSize: 25, fontWeight: '800', textAlign: 'center', marginVertical: 8 },
  back: { flexDirection: 'row', gap: 4, alignItems: 'center', alignSelf: 'flex-start', minHeight: 44, paddingRight: 12 },
  backText: { color: '#1C6035', fontSize: 14, fontWeight: '600' },
  demo: { alignItems: 'center', justifyContent: 'center', minHeight: 44, borderRadius: 9, borderWidth: 1, borderColor: '#9CB49A', backgroundColor: '#EAF3E8' },
  languageList: { gap: 10 },
  languageRow: { flexDirection: 'row', alignItems: 'center', minHeight: 58, paddingHorizontal: 14, gap: 12, backgroundColor: '#FFFFFF', borderRadius: 14, borderWidth: 1, borderColor: '#D9E1D7' },
  selected: { borderColor: '#1C6035', backgroundColor: '#E5F2E7' },
  flag: { fontSize: 24 },
  languageLabel: { flex: 1, color: '#263A28', fontSize: 16, fontWeight: '600' },
  roleGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  roleCard: { flexBasis: '46%', flexGrow: 1, minHeight: 175, padding: 12, alignItems: 'center', justifyContent: 'center', gap: 14, borderWidth: 1, borderColor: '#D9E1D7', borderRadius: 18 },
  roleAvatar: { width: 88, height: 88, borderRadius: 44 },
  roleCheck: { position: 'absolute', top: 8, right: 8 },
  roleLabel: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  roleText: { flexShrink: 1, textAlign: 'center', color: '#263A28', fontSize: 15, fontWeight: '700' },
  help: { color: '#4B594C', fontSize: 13, lineHeight: 18 },
  label: { color: '#4D5C4D', fontSize: 12, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase', marginTop: 4 },
  avatarOptions: { flexDirection: 'row', gap: 10 },
  avatarOption: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6, padding: 8, borderRadius: 14, borderWidth: 1, borderColor: '#D9E1D7' },
  avatar: { width: 48, height: 48, borderRadius: 24 },
  avatarLabel: { color: '#263A28', textAlign: 'center', fontSize: 12 },
  error: { color: '#9C2D24', fontSize: 13 },
});
