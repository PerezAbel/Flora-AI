import { useCallback, useRef, useState } from 'react';
import { Linking, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Button, Card, Field, Page, Pill, Text, s } from '@/components/agro/ui';
import { equipment } from '@/services/device-catalog';
import { hasSession } from '@/services/api';
import { bluetoothSetupUrl, createAccountFarm, loadFarmIntelligence, registerDevice, type AccountFarm, type DeviceConnection } from '@/services/farm-devices';
import { readFarms, saveFarm, type SavedFarm } from '@/services/saved-farms';

export default function DeviceSetupScreen() {
  const { farmId, deviceType, transport: initialTransport } = useLocalSearchParams<{ farmId?: string; deviceType?: string; transport?: string }>();
  const [signedIn, setSignedIn] = useState(hasSession);
  const [farms, setFarms] = useState<AccountFarm[]>([]);
  const [localFarms, setLocalFarms] = useState<SavedFarm[]>([]);
  const [selection, setSelection] = useState('');
  const [name, setName] = useState('');
  const [kind, setKind] = useState(() => equipment.find(item => item.name === deviceType));
  const [showEquipment, setShowEquipment] = useState(false);
  const [transport, setTransport] = useState<DeviceConnection['transport']>(initialTransport === 'bluetooth' ? 'bluetooth' : 'http');
  const [serviceUuid, setServiceUuid] = useState('');
  const [characteristicUuid, setCharacteristicUuid] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);

  useFocusEffect(useCallback(() => {
    const available = hasSession();
    setSignedIn(available);
    if (!available) return;
    setLoading(true);
    let active = true;
    void Promise.all([loadFarmIntelligence(), readFarms()]).then(([data, saved]) => {
      if (!active) return;
      const existing = data.farm_records;
      const local = saved.filter(farm => !existing.some(record => record.id === farm.serverFarmId));
      const preferred = saved.find(farm => farm.id === farmId);
      const preferredAccount = existing.find(farm => farm.id === preferred?.serverFarmId);
      setFarms(existing);
      setLocalFarms(local);
      setSelection(preferredAccount?.id ?? preferred?.id ?? existing[0]?.id ?? local[0]?.id ?? '');
    }).catch(() => { if (active) setError('Farm records could not be loaded.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [farmId, setError]));

  async function connect() {
    if (pending.current || !selection || !name.trim() || !kind) return;
    const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
    const service = serviceUuid.trim();
    const characteristic = characteristicUuid.trim();
    if (transport === 'bluetooth' && (!uuid.test(service) || !uuid.test(characteristic))) {
      setError('Enter the full service and notify characteristic UUIDs from your device documentation.');
      return;
    }
    const connection: DeviceConnection = transport === 'bluetooth'
      ? { transport, service_uuid: service.toLowerCase(), characteristic_uuid: characteristic.toLowerCase() }
      : { transport };
    pending.current = true;
    setSaving(true);
    setError('');
    try {
      let accountId = selection;
      const local = localFarms.find(farm => farm.id === selection);
      if (local) {
        const created = await createAccountFarm(local);
        accountId = created.id;
        setFarms(records => [...records, created]);
        setLocalFarms(records => records.filter(record => record.id !== local.id));
        setSelection(accountId);
        await saveFarm({ ...local, serverFarmId: accountId }, local);
      }
      const device = await registerDevice(accountId, name.trim(), kind.name, connection);
      router.replace({ pathname: '/farm-device', params: { id: device.id } });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not register this device.');
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  return <Page>
    <Card>
      <Text style={s.sectionTitle}>Connect a farm device</Text>
      <Button title={kind?.name ?? 'Choose equipment'} icon={kind?.icon ?? 'hardware-chip-outline'} secondary
        disabled={saving} onPress={() => setShowEquipment(open => !open)} />
      <Text style={s.sectionTitle}>Connection method</Text>
      <View style={s.row}>
        <Pill text="HTTP gateway" active={transport === 'http'} onPress={() => { if (!pending.current) setTransport('http'); }} />
        <Pill text="Bluetooth LE" active={transport === 'bluetooth'} onPress={() => { if (!pending.current) setTransport('bluetooth'); }} />
      </View>
      {transport === 'bluetooth' && <Text style={s.small}>Register your device here, then pair it in the Flora web portal using a Web Bluetooth browser on HTTPS or localhost.</Text>}
      {(showEquipment || !kind) && equipment.map(item => <Button key={item.name} title={item.name} icon={item.icon} secondary
        disabled={saving} onPress={() => { setKind(item); setShowEquipment(false); }} />)}
      {!signedIn && <Button title="Sign in to connect a device" icon="log-in-outline" onPress={() => router.push({ pathname: '/login', params: { from: 'plugins', farmId, deviceType: kind?.name, transport } })} />}
      {signedIn && loading && <Text style={s.small}>Loading farms…</Text>}
      {signedIn && !loading && (farms.length || localFarms.length ? <>
        <Text style={s.sectionTitle}>Farm</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {[...farms, ...localFarms].map(farm => <Pill key={farm.id} text={farm.name} active={selection === farm.id}
            onPress={() => { if (!pending.current) setSelection(farm.id); }} />)}
        </View>
        {localFarms.some(farm => farm.id === selection) && <Text style={s.small}>Registering this device also links the farm to your account.</Text>}
        <Field label="Device name" placeholder="e.g. North field drone" value={name} onChangeText={value => setName(value.slice(0, 120))} />
        {transport === 'bluetooth' && <>
          <Field label="Bluetooth service UUID" value={serviceUuid} onChangeText={setServiceUuid} autoCapitalize="none" />
          <Field label="Bluetooth notify characteristic UUID" value={characteristicUuid} onChangeText={setCharacteristicUuid} autoCapitalize="none" />
        </>}
        <Button title={saving ? 'Registering…' : 'Register device'} icon="add-circle-outline" disabled={saving || !name.trim() || !selection || !kind} onPress={() => void connect()} />
      </> : !error && <>
        <Text style={s.small}>Add a farm to assign the device to it.</Text>
        <Button title="Add a farm" icon="add-outline" onPress={() => router.push('/farm-form')} />
      </>)}
      {!!error && <Text accessibilityRole="alert">{error}</Text>}
    </Card>
    {transport === 'bluetooth' && <Card>
      <Text style={s.sectionTitle}>Pair registered equipment</Text>
      <Text style={s.small}>Open the Flora web portal for sensors with compatible BLE notifications.</Text>
      <Button title="Open Bluetooth setup" icon="bluetooth-outline" secondary onPress={() => {
        void Linking.openURL(bluetoothSetupUrl).catch(() => setError('Could not open the Flora web portal.'));
      }} />
    </Card>}
  </Page>;
}
