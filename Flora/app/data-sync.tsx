import { useLanguage } from '@/contexts/language-context';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

export default function DataSyncScreen() {
  const { tr } = useLanguage();
  return (
    <ScrollView contentContainerStyle={styles.content} style={styles.screen}>

      <View style={styles.card}>
        <Text style={styles.section}>{tr('Sync Status')}</Text>
        <Text style={styles.row}>{tr('Last successful sync: Today, 10:12 AM')}</Text>
        <Text style={styles.row}>{tr('Pending offline records: 6')}</Text>
        <Text style={styles.row}>{tr('Queued photos: 14')}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.section}>{tr('Sync Rules')}</Text>
        <Text style={styles.row}>{tr('Auto-sync on Wi-Fi: Enabled')}</Text>
        <Text style={styles.row}>{tr('Auto-sync on mobile data: Disabled')}</Text>
        <Text style={styles.row}>{tr('Background sync: Enabled')}</Text>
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
});
