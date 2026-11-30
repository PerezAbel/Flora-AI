import { useLanguage } from '@/contexts/language-context';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

export default function WeatherUnitsScreen() {
  const { tr } = useLanguage();
  return (
    <ScrollView contentContainerStyle={styles.content} style={styles.screen}>

      <View style={styles.card}>
        <Text style={styles.section}>{tr('Current Units')}</Text>
        <Text style={styles.row}>{tr('Temperature: Celsius (C)')}</Text>
        <Text style={styles.row}>{tr('Rainfall: Millimeters (mm)')}</Text>
        <Text style={styles.row}>{tr('Wind Speed: km/h')}</Text>
        <Text style={styles.row}>{tr('Pressure: hPa')}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.section}>{tr('Display Preferences')}</Text>
        <Text style={styles.row}>{tr('Daily weather summary: Enabled')}</Text>
        <Text style={styles.row}>{tr('Severe weather warnings: Enabled')}</Text>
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
