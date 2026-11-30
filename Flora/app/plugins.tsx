import { Button, Card, Page, Text, s } from '@/components/agro/ui';
import { router } from 'expo-router';

export default function PluginsScreen() {
  return (
    <Page>
      <Card>
        <Text style={s.sectionTitle}>Weather and climate</Text>
        <Text style={s.text}>Use Open-Meteo forecasts and climate history in the Crop Planner.</Text>
        <Button title="Open Crop Planner" icon="partly-sunny-outline" secondary onPress={() => router.navigate({ pathname: '/dashboard', params: { section: 'planner' } })} />
      </Card>
      <Card>
        <Text style={s.sectionTitle}>Farm devices</Text>
        <Text style={s.text}>Find device connection options in the Farm Dashboard.</Text>
        <Button title="Open Farm Dashboard" icon="radio-outline" secondary onPress={() => router.navigate('/dashboard')} />
      </Card>
    </Page>
  );
}
