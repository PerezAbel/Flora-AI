import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import type { PropsWithChildren } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PageCornerBranches } from '@/components/agro/page-corner-branches';
import { Icon } from '@/components/agro/ui';
import { useLanguage } from '@/contexts/language-context';

export function AuthPage({ title, onBack, children }: PropsWithChildren<{ title: string; onBack?: () => void }>) {
  const { tr } = useLanguage();

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      <PageCornerBranches allCorners color="#1E6B3B" />
      <KeyboardAvoidingView style={styles.body} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          {onBack && <Pressable accessibilityRole="button" accessibilityLabel={tr('Back')} onPress={onBack} style={styles.back}>
            <Icon name="chevron-back" color="#1C6035" size={22} />
          </Pressable>}
          <Image source={require('@/assets/images/Flora AI leaf circuit logo.png')} accessible accessibilityLabel="Flora AI"
            contentFit="contain" style={styles.logo} />
          <Text accessibilityRole="header" style={styles.title}>{title}</Text>
          <View style={styles.form}>{children}</View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function AuthField({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput accessibilityLabel={label} placeholderTextColor="#555B53" style={styles.input} {...props} />
    </View>
  );
}

export function AuthButton({ label, disabled, onPress }: { label: string; disabled?: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.button, (pressed || disabled) && styles.dimmed]}>
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FDFDFD' },
  body: { flex: 1 },
  content: { width: '100%', maxWidth: 418, alignSelf: 'center', alignItems: 'center', paddingHorizontal: 26, paddingTop: 34, paddingBottom: 44 },
  back: { position: 'absolute', top: 12, left: 14, zIndex: 1, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  logo: { width: 156, height: 144 },
  title: { color: '#30451B', maxWidth: 250, fontSize: 23, fontWeight: '800', lineHeight: 26, textAlign: 'center', marginTop: 22, marginBottom: 36 },
  form: { width: '100%', maxWidth: 340, backgroundColor: '#FDFDFD', borderWidth: 1, borderColor: '#242824', borderRadius: 36, paddingHorizontal: 16, paddingVertical: 26, gap: 16 },
  field: { gap: 6 },
  label: { color: '#5C615A', fontSize: 13, letterSpacing: 1.6, textTransform: 'uppercase' },
  input: { minHeight: 56, borderRadius: 20, paddingHorizontal: 18, paddingVertical: 10, backgroundColor: '#D4D4D4', color: '#30342F', fontSize: 16 },
  button: { minHeight: 52, padding: 12, marginTop: 6, alignItems: 'center', justifyContent: 'center', borderRadius: 9, backgroundColor: '#1A2911' },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800', textAlign: 'center' },
  dimmed: { opacity: 0.56 },
});
