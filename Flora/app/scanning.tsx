import { useLanguage } from '@/contexts/language-context';
import { useTheme } from '@/contexts/theme-context';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

export default function ScanningScreen() {
  const { tr } = useLanguage();
  const { colors, mode: themeMode } = useTheme();
  const params = useLocalSearchParams<{ mode?: string }>();
  const mode = params.mode === 'animal' ? 'animal' : 'crop';
  const [busy, setBusy] = useState(false);

  const runScan = () => {
    if (busy) return;
    setBusy(true);
    router.replace({ pathname: '/upload-snapshot', params: { mode, capture: '1' } });
  };

  return (
    <ScrollView style={{ backgroundColor: themeMode === 'dark' ? '#010B24' : colors.bg }} contentContainerStyle={styles.screen}>

      <View style={styles.scanFrame}>
        <View style={styles.corner} />
        <View style={[styles.corner, styles.cornerTopRight]} />
        <View style={[styles.corner, styles.cornerBottomLeft]} />
        <View style={[styles.corner, styles.cornerBottomRight]} />
      </View>

      <Text style={[styles.hint, { color: colors.muted }]}>
        {mode === 'crop'
          ? tr('Point camera at crop leaves/stem and keep it steady.')
          : tr('Point camera at the animal and keep it steady for health cues.')}
      </Text>

      <Pressable disabled={busy} onPress={runScan} style={styles.scanBtn}>
        <Text style={styles.scanBtnText}>{tr('Analyze Current Frame')}</Text>
      </Pressable>

      <Text style={[styles.doneText, { color: colors.mint }]}>Photo classification will appear in the Flora AI chat.</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { alignItems: 'center', flexGrow: 1, paddingBottom: 30, paddingHorizontal: 16, paddingTop: 56 },
  scanFrame: {
    borderColor: '#2E5AA8',
    borderRadius: 16,
    borderWidth: 1,
    height: 340,
    marginTop: 8,
    position: 'relative',
    width: '100%',
  },
  corner: {
    borderColor: '#51A2FF',
    borderLeftWidth: 3,
    borderTopWidth: 3,
    height: 38,
    left: 10,
    position: 'absolute',
    top: 10,
    width: 38,
  },
  cornerTopRight: { borderLeftWidth: 0, borderRightWidth: 3, left: undefined, right: 10 },
  cornerBottomLeft: { borderTopWidth: 0, borderBottomWidth: 3, top: undefined, bottom: 10 },
  cornerBottomRight: {
    borderBottomWidth: 3,
    borderLeftWidth: 0,
    borderRightWidth: 3,
    borderTopWidth: 0,
    bottom: 10,
    left: undefined,
    right: 10,
    top: undefined,
  },
  hint: { fontSize: 13, marginTop: 16, textAlign: 'center' },
  scanBtn: {
    alignItems: 'center',
    backgroundColor: '#2563EB',
    borderRadius: 10,
    marginTop: 16,
    paddingHorizontal: 18,
    paddingVertical: 11,
  },
  scanBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  doneText: { fontSize: 13, marginTop: 10, textAlign: 'center' },
});
