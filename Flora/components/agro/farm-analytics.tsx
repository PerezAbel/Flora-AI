import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Card, Icon, Pill, Text, s, type IconName } from './ui';
import { useTheme } from '@/contexts/theme-context';
import type { FarmIntelligence } from '@/services/farm-devices';

export const demoFarm = {
  id: 'demo-farm', name: 'Green Valley Farm', location: 'Nairobi area · Sample data', createdAt: 0,
};

const metrics: { id: string; label: string; icon: IconName; sample: string }[] = [
  { id: 'health', label: 'Field health', icon: 'leaf-outline', sample: '87%' },
  { id: 'soil_moisture', label: 'Soil moisture', icon: 'water-outline', sample: '68%' },
  { id: 'temperature', label: 'Temperature', icon: 'thermometer-outline', sample: '27 °C' },
  { id: 'humidity', label: 'Humidity', icon: 'cloud-outline', sample: '74%' },
  { id: 'rainfall', label: 'Rainfall', icon: 'rainy-outline', sample: '12 mm' },
];

const trendChoices = [
  { id: 'health', label: 'Health', unit: '%', samples: [40, 28, 68, 53, 76, 80, 87] },
  { id: 'soil_moisture', label: 'Moisture', unit: '%', samples: [35, 42, 40, 53, 45, 62, 68] },
  { id: 'temperature', label: 'Temperature', unit: '°C', samples: [21, 24, 23, 26, 25, 29, 27] },
] as const;

type TrendDay = { label: string; name: string; value?: number };
const compactDate = new Intl.DateTimeFormat(undefined, { month: 'numeric', day: 'numeric', timeZone: 'UTC' });
const longDate = new Intl.DateTimeFormat(undefined, { month: 'long', day: 'numeric', timeZone: 'UTC' });

function Trend({ days, unit }: { days: TrendDay[]; unit: string }) {
  const { colors } = useTheme();
  const values = days.flatMap(day => day.value === undefined ? [] : [day.value]);
  const low = Math.min(0, ...values);
  const high = unit === '%' ? 100 : Math.max(0, ...values);
  const scale = 78 / (high - low || 1);
  return <View style={styles.chart}>
    {days.map(({ label, name, value }) => {
      const magnitude = value === undefined ? 0 : Math.max(2, Math.abs(value) * scale);
      const baseline = -low * scale;
      const formatted = value === undefined ? '—' : String(Number(value.toFixed(1)));
      return <View key={name} accessible accessibilityLabel={`${name}, ${value === undefined ? 'no reading' : formatted + ' ' + unit}`} style={styles.column}>
        <Text style={[s.small, styles.pointValue]} numberOfLines={1}>{formatted}</Text>
        <View style={styles.barArea}>
          <View style={[styles.baseline, { bottom: baseline, backgroundColor: colors.line }]} />
          {value !== undefined && <View style={[styles.bar, {
            height: magnitude, bottom: value < 0 ? Math.max(0, baseline - magnitude) : baseline,
            backgroundColor: colors.mint,
          }]} />}
        </View>
        <Text style={[s.small, styles.dayLabel]}>{label}</Text>
      </View>;
    })}
  </View>;
}

export function FarmAnalytics({ farmName, demo, data, linked }: {
  farmName: string; demo: boolean; data?: FarmIntelligence; linked: boolean;
}) {
  const { colors } = useTheme();
  const [metric, setMetric] = useState<(typeof trendChoices)[number]['id']>('soil_moisture');
  const [today] = useState(() => new Date().toISOString().slice(0, 10));
  const trend = trendChoices.find(item => item.id === metric) ?? trendChoices[0];
  const readings = new Map(data?.trends.filter(item => item.metric === metric).map(item => [item.day, item.value]));
  const end = new Date(`${data?.trend_end ?? today}T00:00:00Z`);
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(end);
    date.setUTCDate(end.getUTCDate() - 6 + index);
    const value = demo ? trend.samples[index] : readings.get(date.toISOString().slice(0, 10));
    return { label: compactDate.format(date), name: longDate.format(date), value };
  });
  return <>
    <View>
      <Text accessibilityRole="header" style={s.sectionTitle}>Farm analytics</Text>
      <Text style={s.small}>{farmName} · {demo ? 'Sample readings' : linked ? 'Connected farm readings' : 'No linked devices'}</Text>
    </View>
    <View style={styles.grid}>
      {metrics.map(item => {
        const reading = data?.metrics[item.id];
        const unit = reading?.unit === 'C' ? ' °C' : reading?.unit === '%' ? '%' : ` ${reading?.unit ?? ''}`;
        return <View key={item.id} style={[styles.metric, { backgroundColor: colors.card }]}>
          <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.metricDecoration}>
            <Icon name={item.icon} size={60} />
          </View>
          <Icon name={item.icon} />
          <Text style={s.value}>{demo ? item.sample : reading ? `${Number(reading.value.toFixed(1))}${unit}` : '—'}</Text>
          <Text style={s.small}>{item.label}{!demo && reading?.stale ? ' · Last reading' : ''}</Text>
        </View>;
      })}
    </View>
    <Card>
      <Text accessibilityRole="header" style={s.sectionTitle}>7-day trends</Text>
      <View style={styles.choices}>
        {trendChoices.map(item => <Pill key={item.id} text={item.label} active={metric === item.id} onPress={() => setMetric(item.id)} />)}
      </View>
      <Text style={s.small}>{trend.label} · Daily average ({trend.unit})</Text>
      <Trend days={days} unit={trend.unit} />
      {!days.some(day => day.value !== undefined) && <Text style={s.small}>No readings for this metric in the last seven days.</Text>}
    </Card>
  </>;
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  metric: { flexGrow: 1, width: '30%', borderRadius: 14, padding: 10, gap: 4, overflow: 'hidden' },
  metricDecoration: { position: 'absolute', top: 4, right: 3, opacity: 0.15 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chart: { flexDirection: 'row', gap: 2 },
  column: { flex: 1, minWidth: 0, gap: 4 },
  pointValue: { textAlign: 'center', fontWeight: '700' },
  dayLabel: { fontSize: 10, textAlign: 'center' },
  barArea: { height: 82, marginHorizontal: 3 },
  bar: { width: '65%', alignSelf: 'center', borderRadius: 3, position: 'absolute' },
  baseline: { height: StyleSheet.hairlineWidth, width: '100%', position: 'absolute' },
});
