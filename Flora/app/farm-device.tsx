import { Linking } from 'react-native';
import { useCallback, useState } from 'react';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Button, Card, Page, Text, s } from '@/components/agro/ui';
import { hasSession } from '@/services/api';
import { bluetoothSetupUrl, issueConnectionToken, metricLabels, readDevice, telemetryUrl } from '@/services/farm-devices';

const payload = {
  event_id: '<new UUID per reading>',
  metric: 'soil_moisture',
  value: 68,
  unit: '%',
  recorded_at: '<UTC timestamp in ISO 8601>',
};

export default function FarmDeviceScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [result, setResult] = useState<Awaited<ReturnType<typeof readDevice>> & { checkedAt: number }>();
  const [error, setError] = useState('');
  const [tokenError, setTokenError] = useState('');
  const [token, setToken] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [issuing, setIssuing] = useState(false);
  const [hasIssuedToken, setHasIssuedToken] = useState(false);
  const signedIn = hasSession();

  useFocusEffect(useCallback(() => {
    if (!id || id === 'demo' || !signedIn) return;
    let active = true;
    let loading = false;
    const refresh = async () => {
      if (loading) return;
      loading = true;
      try {
        const value = await readDevice(id);
        if (active) { setResult({ ...value, checkedAt: Date.now() }); setError(''); }
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Could not load the device.');
      } finally { loading = false; }
    };
    void refresh();
    const interval = setInterval(refresh, 10000);
    return () => { active = false; clearInterval(interval); };
  }, [id, signedIn]));

  async function generate() {
    if (!id || issuing) return;
    setIssuing(true);
    setTokenError('');
    try {
      setToken(await issueConnectionToken(id));
      setHasIssuedToken(true);
      setConfirm(false);
    } catch (cause) {
      setTokenError(cause instanceof Error ? cause.message : 'Could not create the device token.');
    } finally { setIssuing(false); }
  }

  if (id === 'demo') return <Page><Card>
    <Text style={s.badge}>Sample device</Text>
    <Text style={s.title}>Green Valley scouting drone</Text>
    <Text style={s.text}>Sample battery · 72%</Text>
    <Text style={s.text}>Sample field health · 87%</Text>
    <Button title="Connect your own device" icon="hardware-chip-outline" onPress={() => router.push('/device-setup')} />
  </Card></Page>;
  if (!signedIn) return <Page><Card><Text>Sign in to see your registered devices.</Text>
    <Button title="Sign in" onPress={() => router.push({ pathname: '/login', params: { from: 'plugins' } })} />
  </Card></Page>;
  if (!id || !result || result.device.id !== id) return <Page><Text>{error || (id ? 'Loading device…' : 'Choose a device from Plugins.')}</Text></Page>;

  const { device, readings, checkedAt } = result;
  const seen = device.last_seen ? Date.parse(device.last_seen) : 0;
  const status = !device.enabled ? 'Disabled' : checkedAt - seen <= 300000 ? 'Receiving data' : seen ? 'No recent readings' : 'Waiting for data';
  const storedToken = !!device.token_hash || hasIssuedToken;
  return <Page>
    <Card>
      <Text accessibilityRole="header" style={s.title}>{device.name}</Text>
      <Text style={s.small}>{device.kind} · {device.transport.toUpperCase()}</Text>
      <Text style={s.badge}>{status}</Text>
      {!!seen && <Text style={s.small}>Last seen {new Date(seen).toLocaleString()}</Text>}
      {!!error && <Text accessibilityRole="alert">{error}</Text>}
    </Card>
    <Card>
      <Text style={s.sectionTitle}>Recent readings</Text>
      {!readings.length && <Text style={s.small}>Readings will appear here when the device sends data.</Text>}
      {readings.slice(0, 12).map(reading => <Text key={reading.id} style={s.text}>
        {metricLabels[reading.metric] ?? reading.metric} · {reading.value}{reading.unit === '%' ? '%' : reading.unit === 'C' ? ' °C' : ` ${reading.unit}`} · {new Date(reading.recorded_at).toLocaleString()}
      </Text>)}
    </Card>
    {device.transport === 'bluetooth' && <Card>
      <Text style={s.sectionTitle}>Bluetooth pairing</Text>
      <Text style={s.small}>Open the Flora web portal and pair this device in a browser that supports Web Bluetooth.</Text>
      <Button title="Open Bluetooth pairing" icon="bluetooth-outline" onPress={() => {
        void Linking.openURL(bluetoothSetupUrl).catch(() => setTokenError('Could not open Bluetooth pairing.'));
      }} />
      {!!tokenError && <Text accessibilityRole="alert">{tokenError}</Text>}
    </Card>}
    {device.transport === 'http' && <Card>
      <Text style={s.sectionTitle}>Configure the device gateway</Text>
      <Text style={s.text}>Send an HTTP POST to this address from the device or gateway. Use an address reachable from the device.</Text>
      <Text selectable style={s.small}>{telemetryUrl(id)}</Text>
      <Text style={s.small}>Use a JSON body and set the Authorization header to Bearer followed by your device token. Assign each recorded reading a new UUID.</Text>
      <Text selectable style={s.small}>{JSON.stringify(payload, null, 2)}</Text>
      <Text style={s.small}>Accepted metric keys and units are temperature (C), humidity (%), soil_moisture (%), rainfall (mm), battery (%), health (%), soil_ph (pH), soil_ec (dS/m), livestock_weight (kg), grain_moisture (%), and water_flow (L/min).</Text>
      {token && <><Text style={s.small}>Save this token before leaving the page.</Text><Text selectable>{token}</Text></>}
      {confirm && <Text style={s.small}>Replacing the token disconnects gateways using the old one until you update them.</Text>}
      <Button title={issuing ? 'Working…' : confirm ? 'Confirm token replacement' : storedToken ? 'Replace device token' : 'Generate device token'}
        disabled={issuing} onPress={() => { if (storedToken && !confirm) setConfirm(true); else void generate(); }} />
      {confirm && <Button title="Cancel" secondary disabled={issuing} onPress={() => setConfirm(false)} />}
      {!!tokenError && <Text accessibilityRole="alert">{tokenError}</Text>}
    </Card>}
  </Page>;
}
