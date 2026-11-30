import { useCallback, useState } from 'react';
import { Image, StyleSheet } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Button, Card, Page, Text, s } from '@/components/agro/ui';
import { demoFarm } from '@/components/agro/farm-analytics';
import { imageSource, photos } from '@/contexts/agro-context';
import { hasSession } from '@/services/api';
import { loadFarmIntelligence, type DeviceCard } from '@/services/farm-devices';
import { readFarms, type SavedFarm } from '@/services/saved-farms';

export default function FarmOverviewScreen() {
  const { farmId } = useLocalSearchParams<{ farmId?: string }>();
  const [farm, setFarm] = useState<SavedFarm>();
  const [ready, setReady] = useState(!farmId);
  const [devices, setDevices] = useState<DeviceCard[]>();
  const [error, setError] = useState('');
  useFocusEffect(useCallback(() => {
    if (!farmId) return;
    let active = true;
    async function load() {
      try {
        const record = (await readFarms()).find(item => item.id === farmId);
        if (!active) return;
        setFarm(record);
        setReady(true);
        setError('');
        const data = record?.serverFarmId && hasSession() ? await loadFarmIntelligence(record.serverFarmId) : undefined;
        if (active) setDevices(data?.devices);
      } catch {
        if (active) { setReady(true); setError('Farm details or device readings could not be loaded.'); }
      }
    }
    void load();
    return () => { active = false; };
  }, [farmId]));

  if (!ready || (farmId && !farm)) {
    return <Page><Text>{!ready ? 'Loading farm…' : error || 'This farm could not be found.'}</Text></Page>;
  }
  const selected = farm ?? demoFarm;
  const params = farm ? { farmId: farm.id } : {};
  const photo = farm?.photoUri ? { uri: farm.photoUri } : imageSource(photos.farm);

  return <Page>
    <Card>
      <Image source={photo} style={styles.photo} />
      <Text accessibilityRole="header" style={s.title}>{selected.name}</Text>
      <Text style={s.small}>{selected.location}</Text>
      <Button title="View analytics" icon="bar-chart-outline" secondary onPress={() =>
        router.dismissTo({ pathname: '/dashboard', params: { farmId: selected.id } })} />
      <Button title="View forecast" icon="partly-sunny-outline" onPress={() => router.push({ pathname: '/farm-forecast', params })} />
      {farm && <Button title="Edit farm" icon="create-outline" secondary onPress={() => router.push({ pathname: '/farm-form', params: { id: farm.id, returnTo: 'overview' } })} />}
    </Card>
    <Card>
      <Text style={s.sectionTitle}>Connected devices</Text>
      {!!error && <Text accessibilityRole="alert">{error}</Text>}
      {!farm && <Button title="View sample drone" icon="airplane-outline" secondary onPress={() => router.push({ pathname: '/farm-device', params: { id: 'demo' } })} />}
      {devices?.map(device => <Button key={device.id}
        title={`${device.name} · ${device.connected ? 'Receiving data' : 'Waiting for data'}`}
        icon="hardware-chip-outline" secondary onPress={() => router.push({ pathname: '/farm-device', params: { id: device.id } })} />)}
      <Button title="Connect device" icon="hardware-chip-outline" onPress={() => router.push({ pathname: '/device-setup', params })} />
    </Card>
  </Page>;
}
const styles = StyleSheet.create({ photo: { width: '100%', height: 190, borderRadius: 12 } });
