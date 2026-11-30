import { useLanguage } from '@/contexts/language-context';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

export default function DiseaseAlertPreferencesScreen() {
  const { tr } = useLanguage();
  return (
    <ScrollView contentContainerStyle={styles.content} style={styles.screen}>

      <View style={styles.card}>
        <Text style={styles.section}>{tr('Risk Threshold')}</Text>
        <Text style={styles.row}>{tr('Current trigger: Medium and High risk')}</Text>
        <Text style={styles.row}>{tr('Critical outbreak alerts: Always on')}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.section}>{tr('Alert Channels')}</Text>
        <Text style={styles.row}>{tr('In-app: Enabled')}</Text>
        <Text style={styles.row}>{tr('SMS: Enabled')}</Text>
        <Text style={styles.row}>{tr('Email: Disabled')}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.section}>{tr('Quiet Hours')}</Text>
        <Text style={styles.row}>{tr('10:00 PM to 5:30 AM')}</Text>
        <Text style={styles.note}>{tr('Critical alerts will still be delivered during quiet hours.')}</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: '#F3F4F6', flex: 1 },
  content: { padding: 16, paddingBottom: 30 },
  card: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E5E7EB',
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 10,
    padding: 12,
  },
  section: { color: '#1E293B', fontSize: 16, fontWeight: '700', marginBottom: 8 },
  row: { color: '#334155', fontSize: 14, marginBottom: 4 },
  note: { color: '#64748B', fontSize: 13 },
});
