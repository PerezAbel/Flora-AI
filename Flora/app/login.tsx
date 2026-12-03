import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text } from 'react-native';
import { AuthButton, AuthField, AuthPage } from '@/components/onboarding/auth-page';
import { useAgro } from '@/contexts/agro-context';
import { useLanguage } from '@/contexts/language-context';
import { signIn } from '@/services/api';

export default function LoginPage() {
  const { tr } = useLanguage();
  const { localAccount, startDemoSession, endDemoSession } = useAgro();
  const { from, farmId, deviceType, transport } = useLocalSearchParams<{ from?: string; farmId?: string; deviceType?: string; transport?: string }>();
  const deviceSetup = from === 'plugins';
  const feedback = from === 'feedback';
  const fromLaunch = from === 'launch';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const login = async () => {
    if (busy) return;
    if (!email.trim() || !password) {
      Alert.alert('Sign in', 'Enter your email and password.');
      return;
    }
    setBusy(true);
    try {
      await signIn(email, password);
      endDemoSession();
      if (deviceSetup) router.dismissTo({ pathname: '/device-setup', params: { farmId, deviceType, transport } });
      else router.replace(feedback ? '/feedback' : '/home');
    } catch (error) {
      Alert.alert('Sign-in failed', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const back = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/home');
  };

  return (
    <AuthPage title={tr('Welcome back')} onBack={fromLaunch || from === 'signout' ? undefined : back}>
      <AuthField label={tr('Email')} autoComplete="email" keyboardType="email-address" autoCapitalize="none"
        placeholder="you@example.com" value={email} onChangeText={setEmail} editable={!busy} />
      <AuthField label={tr('Password')} autoComplete="current-password" autoCapitalize="none" secureTextEntry
        placeholder="••••••••" value={password} onChangeText={setPassword} editable={!busy}
        returnKeyType="go" onSubmitEditing={() => void login()} />
      <AuthButton label={tr(busy ? 'Signing in…' : 'Log in')} disabled={busy} onPress={() => void login()} />
      <Pressable accessibilityRole="button" disabled={busy} onPress={() => {
        startDemoSession();
        router.replace('/home');
      }} style={[styles.link, styles.demo]}>
        <Text style={styles.linkText}>{tr('Use demo account')}</Text>
      </Pressable>
      {fromLaunch && localAccount && (
        <Pressable accessibilityRole="button" disabled={busy} onPress={() => {
          endDemoSession();
          router.replace('/home');
        }} style={styles.link}>
          <Text style={styles.linkText}>{tr('Continue with local profile')}</Text>
        </Pressable>
      )}
      <Pressable accessibilityRole="link" disabled={busy} onPress={() => router.push('/reset-password')} style={styles.link}>
        <Text style={styles.linkText}>{tr('Forgot Password?')}</Text>
      </Pressable>
      <Pressable accessibilityRole="link" disabled={busy} onPress={() => router.push('/signup')} style={styles.link}>
        <Text style={styles.linkText}>{tr('Create an account')}</Text>
      </Pressable>
    </AuthPage>
  );
}

const styles = StyleSheet.create({
  link: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  demo: { borderWidth: 1, borderColor: '#9CB49A', borderRadius: 9, backgroundColor: '#EAF3E8' },
  linkText: { color: '#2F572D', fontSize: 14, fontWeight: '600', textAlign: 'center' },
});
