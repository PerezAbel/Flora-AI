import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { AccountPage } from '@/components/agro/account-page';
import { Button, Card, Field, Text, s } from '@/components/agro/ui';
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

  return <AccountPage><Card>
    {step === 'email' && <>
      <Text style={s.sectionTitle}>Reset your password</Text>
      <Field label="Account email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
      <Button title="Send reset instructions" disabled={busy} onPress={() => void submit()} />
      <Button title="I already have a reset code" secondary disabled={busy} onPress={() => { setError(''); setStep('code'); }} />
    </>}
    {step === 'code' && <>
      <Text style={s.sectionTitle}>Enter your reset details</Text>
      <Text style={s.small}>If the email matches a Flora account, check your inbox and spam folder for the account ID and reset code.</Text>
      <Field label="Account ID" value={account} onChangeText={setAccount} />
      <Field label="Reset code" value={token} onChangeText={setToken} autoCapitalize="none" />
      <Field label="New password" value={password} onChangeText={setPassword} secureTextEntry />
      <Field label="Confirm new password" value={confirmation} onChangeText={setConfirmation} secureTextEntry />
      <Button title="Set new password" disabled={busy} onPress={() => void submit()} />
      <Button title="Request a new code" secondary disabled={busy} onPress={() => { setError(''); setStep('email'); }} />
    </>}
    {step === 'done' && <>
      <Text style={s.sectionTitle}>Password updated</Text>
      <Button title="Sign in" onPress={() => router.replace({ pathname: '/login', params: { from: 'recovery' } })} />
    </>}
    {!!error && <Text accessibilityRole="alert" style={s.small}>{error}</Text>}
  </Card></AccountPage>;
}
