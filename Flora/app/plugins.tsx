import { AccountPage } from "@/components/agro/account-page";
import { useCallback, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { Button, Card, Text, s } from '@/components/agro/ui';
import { equipment } from '@/services/device-catalog';
import { hasSession } from '@/services/api';
import { loadFarmIntelligence, type DeviceCard } from '@/services/farm-devices';

export default function PluginsScreen() {
  const [devices, setDevices] = useState<DeviceCard[]>();
  const [error, setError] = useState('');
  const [signedIn, setSignedIn] = useState(hasSession);
  useFocusEffect(useCallback(() => {
    const available = hasSession();
    setSignedIn(available);
    if (!available) return;
    let active = true;
    void loadFarmIntelligence().then(data => {
      if (active) { setDevices(data.devices); setError(''); }
    }).catch(() => { if (active) setError('Could not load registered devices.'); });
    return () => { active = false; };
  }, []));

  return <AccountPage>
    <Card>
      <Text style={s.sectionTitle}>Farm devices</Text>
      <Text style={s.text}>Choose your equipment to set up an HTTP gateway or a compatible Bluetooth LE device.</Text>
      <Button title="Connect with Bluetooth" icon="bluetooth-outline" onPress={() => router.push({ pathname: '/device-setup', params: { transport: 'bluetooth' } })} />
      <Button title="View sample drone" icon="airplane-outline" secondary onPress={() => router.push({ pathname: '/farm-device', params: { id: 'demo' } })} />
    </Card>
    {signedIn && <Card>
      <Text style={s.sectionTitle}>Registered devices</Text>
      {!!error && <Text accessibilityRole="alert">{error}</Text>}
      {!devices && !error && <Text style={s.small}>Loading devices…</Text>}
      {devices?.length === 0 && <Text style={s.small}>Your connected equipment will appear here.</Text>}
      {devices?.map(device => <Button key={device.id} secondary
        title={`${device.name} · ${device.connected ? 'Receiving data' : 'Waiting for data'}`}
        onPress={() => router.push({ pathname: '/farm-device', params: { id: device.id } })} />)}
    </Card>}
    <Card>
      <Text style={s.sectionTitle}>Equipment</Text>
      {equipment.map(device => <Button key={device.name} title={device.name} icon={device.icon} secondary
        onPress={() => router.push({ pathname: '/device-setup', params: { deviceType: device.name } })} />)}
    </Card>
    <Card>
      <Text style={s.sectionTitle}>Weather and climate</Text>
      <Text style={s.text}>Use Open-Meteo forecasts and climate history in the Crop Planner.</Text>
      <Button title="Open Crop Planner" icon="partly-sunny-outline" secondary onPress={() => router.push('/farm-forecast')} />
    </Card>
  </AccountPage>;
}
