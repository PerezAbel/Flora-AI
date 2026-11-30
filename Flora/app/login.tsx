import { LOCAL_MODEL_URL } from '@/services/inference';
import { signIn } from '@/services/api';
import { ReferenceScreen } from '@/components/onboarding/reference-screen';
import { useLanguage } from '@/contexts/language-context';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

export default function LoginPage() {
  const { tr } = useLanguage();
  const { method, from, farmId, deviceType, transport } = useLocalSearchParams<{ method?: string; from?: string; farmId?: string; deviceType?: string; transport?: string }>();
  const deviceSetup = from === 'plugins';
  const feedback = from === 'feedback';
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const phone = method === 'phone';
  const [busy, setBusy] = useState(false);
  const login = async () => {
    if (busy) return;
    if (phone) { Alert.alert('Email sign-in required', 'Use your registered email address to sign in.'); return; }
    if (!name.trim() || !password) { Alert.alert('Sign in', 'Enter your email and password.'); return; }
    setBusy(true);
    try {
      await signIn(name, password);
      if (deviceSetup) router.dismissTo({ pathname: '/device-setup', params: { farmId, deviceType, transport } });
      else router.replace(feedback ? '/feedback' : '/home');
    }
    catch (error) { Alert.alert('Sign-in failed', error instanceof Error ? error.message : 'Please try again.'); }
    finally { setBusy(false); }
  };

  if (LOCAL_MODEL_URL && !deviceSetup && !feedback && from !== 'recovery') return <Redirect href="/home" />;

  return (
    <ReferenceScreen belowHeader source={require('@/assets/images/4.png')}>
      <View accessible accessibilityRole="image" accessibilityLabel="Agro Farm Kenya" style={styles.brand} />
      <View style={styles.card}>
        <Text accessibilityRole="header" style={styles.title}>{tr('Login')}</Text>
        <Text style={styles.subtitle}>{tr('Sign in to continue.')}</Text>
        <View style={[styles.field, { top: 140 }]}>
          <Text style={styles.label}>{tr(phone ? 'PHONE' : 'EMAIL')}</Text>
          <TextInput accessibilityLabel={tr(phone ? 'Phone' : 'Email')} autoComplete={phone ? 'tel' : 'email'} keyboardType={phone ? 'phone-pad' : 'email-address'} autoCapitalize="none" placeholder={phone ? '+254' : 'you@example.com'} placeholderTextColor="#545454" value={name} onChangeText={setName} style={styles.input} />
        </View>
        <View style={[styles.field, { top: 235 }]}>
          <Text style={styles.label}>{tr('PASSWORD')}</Text>
          <TextInput accessibilityLabel={tr('Password')} autoComplete="current-password" autoCapitalize="none" secureTextEntry placeholder="******" placeholderTextColor="#545454" value={password} onChangeText={setPassword} style={styles.input} />
        </View>
        <Pressable accessibilityRole="button" disabled={busy} onPress={() => void login()} style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
          <Text style={styles.buttonText}>{tr(busy ? 'Signing in…' : 'Log in')}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => router.push('/reset-password')} style={styles.forgot}>
          <Text style={styles.linkText}>{tr('Forgot Password?')}</Text>
        </Pressable>
        <Pressable accessibilityRole="link" onPress={() => router.push('/signup')} style={styles.signup}>
          <Text style={styles.linkText}>{tr('Signup !')}</Text>
        </Pressable>
      </View>
    </ReferenceScreen>
  );
}

const styles = StyleSheet.create({
  brand: { position: 'absolute', left: 100, top: 40, width: 210, height: 290 },
  card: { position: 'absolute', left: 0, top: 407, width: 414, height: 489, backgroundColor: '#FFFFFF', borderTopLeftRadius: 16, borderTopRightRadius: 90 },
  title: { position: 'absolute', top: 25, width: '100%', textAlign: 'center', color: '#314916', fontSize: 48, lineHeight: 64, fontFamily: 'PoppinsBold' },
  subtitle: { fontFamily: 'Poppins', position: 'absolute', top: 96, width: '100%', textAlign: 'center', color: '#909090', fontSize: 14 },
  field: { position: 'absolute', left: 54, right: 68 },
  label: { fontFamily: 'Poppins', color: '#909090', fontSize: 12, letterSpacing: 1.7, lineHeight: 20, marginLeft: 10, marginBottom: 3 },
  input: { height: 56, borderRadius: 20, backgroundColor: '#D4D3D3', paddingHorizontal: 30, color: '#545454', fontFamily: 'Poppins', fontSize: 15 },
  button: { position: 'absolute', left: 65, top: 325, width: 267, height: 48, borderRadius: 8, backgroundColor: '#314916', alignItems: 'center', justifyContent: 'center' },
  buttonText: { color: '#FFFFFF', fontSize: 15, fontFamily: 'PoppinsBold' },
  forgot: { position: 'absolute', left: 105, top: 373, width: 204, height: 44, alignItems: 'center', justifyContent: 'center' },
  signup: { position: 'absolute', left: 137, top: 411, width: 140, height: 44, alignItems: 'center', justifyContent: 'center' },
  linkText: { fontFamily: 'Poppins', color: '#909090', fontSize: 13 },
  pressed: { opacity: 0.75 },
});
