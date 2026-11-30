import AppTopBar from '@/components/app-top-bar';
import { useLanguage } from '@/contexts/language-context';
import { useTheme } from '@/contexts/theme-context';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export function FloraPageHeader({ title, onBack }: { title: string; onBack?: () => void }) {
  const { colors, mode } = useTheme();
  const { tr } = useLanguage();
  return <SafeAreaView edges={['top']} style={{ backgroundColor: colors.bg }}>
    <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
    <View style={styles.inner}>
      <AppTopBar title={tr(title)} dark={mode === 'dark'} onBack={onBack} />
    </View>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  inner: { paddingHorizontal: 16, paddingVertical: 6, width: '100%', maxWidth: 760, alignSelf: 'center' },
});
