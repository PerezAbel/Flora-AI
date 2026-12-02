import { useLanguage } from '@/contexts/language-context';
import { useTheme } from '@/contexts/theme-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

export default function LiveMonitoringScreen() {
  const { tr } = useLanguage();
  const { colors, mode: themeMode } = useTheme();
  const params = useLocalSearchParams<{ mode?: string }>();
  const mode = params.mode === 'animal' ? 'animal' : 'crop';

  return (
    <View style={[styles.screen, { backgroundColor: themeMode === 'dark' ? '#010B24' : colors.bg }]}>

      <View style={styles.liveView}>
        <View style={styles.liveBadge}>
          <Text style={styles.liveBadgeText}>{tr('PHOTO SCANS')}</Text>
        </View>
        <Text style={styles.liveText}>
          {tr('Live camera frames are not connected. Use Scan to analyze a photo.')}
        </Text>
      </View>

      <View style={styles.actions}>
        <Pressable onPress={() => router.push({ pathname: "/upload-snapshot", params: { mode, capture: "1" } })} style={styles.primaryBtn}>
          <Text style={styles.primaryText}>{tr('Scan a photo')}</Text>
        </Pressable>
        <Pressable onPress={() => router.push('/dashboard')} style={styles.secondaryBtn}>
          <Text style={[styles.secondaryText, { color: colors.text }]}>{tr('Open Dashboard')}</Text>
        </Pressable>
        <Pressable onPress={() => router.push('/current-updates')} style={styles.secondaryBtn}>
          <Text style={[styles.secondaryText, { color: colors.text }]}>{tr('Open Alerts')}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: 16, paddingTop: 56 },
  liveView: {
    backgroundColor: '#112C5D',
    borderColor: '#2E5AA8',
    borderRadius: 14,
    borderWidth: 1,
    flex: 1,
    justifyContent: 'center',
    padding: 16,
  },
  liveBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#EF4444',
    borderRadius: 999,
    marginBottom: 10,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  liveBadgeText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  liveText: { color: '#D1E2FF', fontSize: 14, lineHeight: 21 },
  countText: { color: '#8DB0E8', fontSize: 13, marginTop: 10 },
  actions: { marginTop: 12, paddingBottom: 20, rowGap: 8 },
  primaryBtn: { alignItems: 'center', backgroundColor: '#2563EB', borderRadius: 10, paddingVertical: 12 },
  primaryText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  secondaryBtn: { alignItems: 'center', borderColor: '#2E5AA8', borderRadius: 10, borderWidth: 1, paddingVertical: 10 },
  secondaryText: { fontSize: 13, fontWeight: '700' },
});
