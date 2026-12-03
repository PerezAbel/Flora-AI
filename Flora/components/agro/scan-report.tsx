import { Link, router } from 'expo-router';
import { Image, StyleSheet, View } from 'react-native';
import type { ScanEntry } from '@/contexts/agent-data-context';
import type { CareMode } from '@/services/care-guidance';
import { scanCareDetails } from '@/services/scan-chat';
import { Button, Card, Text, s } from './ui';

export function ScanReport({ mode, imageUri, scan, error }: {
  mode: CareMode;
  imageUri: string;
  scan?: ScanEntry;
  error?: string;
}) {
  const care = scanCareDetails(mode, scan);

  return (
    <Card>
      <Text accessibilityRole="header" style={s.title}>Scan report</Text>
      <Image source={{ uri: imageUri }} resizeMode="contain" accessibilityLabel="Photo from this scan" style={styles.photo} />
      <View style={styles.section}>
        <Text accessibilityRole="header" style={s.sectionTitle}>Findings</Text>
        {scan ? <>
          <Text selectable style={styles.finding}>{scan.result}</Text>
          <Text style={s.small}>Model classification · {scan.confidence} confidence</Text>
          {scan.description && <Text selectable style={s.text}>{scan.description}</Text>}
          {!!scan.alternatives?.length && <Text style={s.sectionTitle}>Top predictions</Text>}
          {scan.alternatives?.map(prediction => (
            <Text key={prediction.label} style={s.small}>{prediction.label} · {prediction.confidence}</Text>
          ))}
        </> : <>
          <Text style={s.text}>Photo analysis unavailable. General guidance is shown below.</Text>
          {!!error && <Text accessibilityRole="alert" style={s.small}>{error}</Text>}
        </>}
        <Text style={s.text}>Severity · {care.severity}</Text>
        {care.severity === 'Unassessed' && <Text style={s.small}>A severity assessment needs an examination of the affected {mode === 'animal' ? 'animal' : 'plant'}.</Text>}
      </View>

      <View style={styles.section}>
        <Text accessibilityRole="header" style={s.sectionTitle}>When to act</Text>
        <Text style={s.text}>{care.guidance.urgency}</Text>
      </View>
      <View style={styles.section}>
        <Text accessibilityRole="header" style={s.sectionTitle}>Actions to take</Text>
        {care.steps.map((step, index) => <Text key={step} style={s.text}>{index + 1}. {step}</Text>)}
      </View>
      <View style={styles.section}>
        <Text accessibilityRole="header" style={s.sectionTitle}>Recommendations</Text>
        {care.suggestions.map((step, index) => <Text key={index} style={s.text}>• {step}</Text>)}
      </View>
      <View style={styles.section}>
        <Text accessibilityRole="header" style={s.sectionTitle}>Treatment duration and follow-up</Text>
        <Text style={s.text}>{care.guidance.timing}</Text>
      </View>
      {care.prevention.length > 0 && <View style={styles.section}>
        <Text accessibilityRole="header" style={s.sectionTitle}>Prevention</Text>
        {care.prevention.map((step, index) => <Text key={index} style={s.text}>• {step}</Text>)}
      </View>}
      <Link href={care.guidance.url as `https://${string}`} asChild>
        <Text accessibilityRole="link" style={s.small}>{care.guidance.source}</Text>
      </Link>
      <Button title={mode === 'animal' ? 'Find a veterinarian' : 'Find plant care'} icon="location-outline" secondary
        onPress={() => router.push({ pathname: '/nearby-care', params: { category: care.guidance.search } })} />
    </Card>
  );
}

const styles = StyleSheet.create({
  photo: { width: '100%', height: 220, borderRadius: 12 },
  section: { gap: 6 },
  finding: { fontSize: 19, fontWeight: '700' },
});
