import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { AuthButton, AuthField, AuthPage } from '@/components/onboarding/auth-page';
import { publicApiRequest } from '@/services/api';

export default function ResetPasswordScreen() {
  const [step, setStep] = useState<'email' | 'code' | 'done'>('email');
  const [email, setEmail] = useState('');
  const [account, setAccount] = useState('');
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);

  async function submit() {
    if (pending.current || step === 'done') return;
    if (step === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    if (step === 'code' && (!account.trim() || !token.trim() || !password || password !== confirmation)) {
      setError('Enter the account ID and reset code from your email, and make sure both passwords match.');
      return;
    }
    pending.current = true;
    setBusy(true);
    setError('');
    const path = step === 'email' ? '/auth/password-reset/' : '/auth/password-reset-confirm/';
    const data = step === 'email' ? { email: email.trim() } : { user_id: account.trim(), token: token.trim(), password };
    try {
      await publicApiRequest(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      setStep(step === 'email' ? 'code' : 'done');
      if (step === 'code') { setPassword(''); setConfirmation(''); setToken(''); }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Try again in a moment.');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  const signIn = () => router.replace({ pathname: '/login', params: { from: 'recovery' } });
  const goBack = () => {
    if (router.canGoBack()) router.back();
    else signIn();
  };
  const title = step === 'email' ? 'Reset your password' : step === 'code' ? 'Enter your reset code' : 'Password updated';

  return (
    <AuthPage title={title} onBack={busy ? undefined : goBack}>
      {step === 'email' && <>
        <AuthField label="Account email" value={email} onChangeText={setEmail} keyboardType="email-address"
          autoComplete="email" autoCapitalize="none" editable={!busy} placeholder="you@example.com" />
        <AuthButton label={busy ? 'Requesting code…' : 'Send reset code'} disabled={busy} onPress={() => void submit()} />
        <Pressable accessibilityRole="button" disabled={busy} style={styles.link} onPress={() => { setError(''); setStep('code'); }}>
          <Text style={styles.linkText}>I already have a reset code</Text>
        </Pressable>
      </>}
      {step === 'code' && <>
        <Text style={styles.hint}>If the email matches a Flora account, check your inbox and spam folder for the account ID and reset code.</Text>
        <AuthField label="Account ID" value={account} onChangeText={setAccount} autoCapitalize="none" editable={!busy} />
        <AuthField label="Reset code" value={token} onChangeText={setToken} autoCapitalize="none" autoComplete="one-time-code" editable={!busy} />
        <AuthField label="New password" value={password} onChangeText={setPassword} autoComplete="new-password" secureTextEntry editable={!busy} />
        <AuthField label="Confirm new password" value={confirmation} onChangeText={setConfirmation} autoComplete="new-password" secureTextEntry editable={!busy} />
        <AuthButton label={busy ? 'Updating password…' : 'Set new password'} disabled={busy} onPress={() => void submit()} />
        <Pressable accessibilityRole="button" disabled={busy} style={styles.link} onPress={() => { setError(''); setStep('email'); }}>
          <Text style={styles.linkText}>Request a new code</Text>
        </Pressable>
      </>}
      {step === 'done' && <AuthButton label="Sign in" onPress={signIn} />}
      {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
    </AuthPage>
  );
}

const styles = StyleSheet.create({
  hint: { color: '#4B594C', fontSize: 13, lineHeight: 19 },
  link: { minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  linkText: { color: '#2F572D', fontSize: 14, fontWeight: '600', textAlign: 'center' },
  error: { color: '#9C2D24', fontSize: 13 },
});
