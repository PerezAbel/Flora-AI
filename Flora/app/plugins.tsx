import { AccountPage } from "@/components/agro/account-page";
import { Image } from 'expo-image';
import { useCallback, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { Button, Card, Icon, Text, s } from '@/components/agro/ui';
import { useTheme } from '@/contexts/theme-context';
import { genericDeviceImage, pluginEquipment } from '@/services/device-catalog';
import { hasSession } from '@/services/api';
import { loadFarmIntelligence, type DeviceCard } from '@/services/farm-devices';

function DeviceRow({ name, image, status, onPress }: {
  name: string;
  image: number;
  status?: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={status ? `${name}, ${status}` : name}
      onPress={onPress}
      style={({ pressed }) => [styles.deviceRow, { backgroundColor: colors.raised }, pressed && styles.pressed]}
    >
      <Image source={image} style={styles.thumbnail} contentFit="cover" accessible={false} />
      <View style={styles.deviceDetails}>
        <Text style={styles.deviceName}>{name}</Text>
        {status && <Text style={s.small}>{status}</Text>}
      </View>
      <Icon name="chevron-forward" size={18} />
    </Pressable>
  );
}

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
    </Card>
    {signedIn && <Card>
      <Text style={s.sectionTitle}>Registered devices</Text>
      {!!error && <Text accessibilityRole="alert">{error}</Text>}
      {!devices && !error && <Text style={s.small}>Loading devices…</Text>}
      {devices?.length === 0 && <Text style={s.small}>Your connected equipment will appear here.</Text>}
      {devices?.map(device => {
        const kind = device.kind.trim().toLowerCase();
        const image = pluginEquipment.find(item => item.name.toLowerCase() === kind)?.image;
        return <DeviceRow key={device.id} name={device.name} image={image ?? genericDeviceImage}
          status={device.connected ? 'Receiving data' : 'Waiting for data'}
          onPress={() => router.push({ pathname: '/farm-device', params: { id: device.id } })} />;
      })}
    </Card>}
    <Card>
      <Text style={s.sectionTitle}>Equipment</Text>
      {pluginEquipment.map(device => <DeviceRow key={device.name} name={device.name} image={device.image}
        onPress={() => router.push({ pathname: '/device-setup', params: { deviceType: device.name } })} />)}
    </Card>
  </AccountPage>;
}

const styles = StyleSheet.create({
  deviceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 12,
    padding: 8,
    paddingRight: 12,
  },
  thumbnail: { width: 72, height: 72, borderRadius: 8, backgroundColor: '#E3EADF' },
  deviceDetails: { flex: 1, gap: 2 },
  deviceName: { fontSize: 14, fontWeight: '700' },
  pressed: { opacity: 0.65 },
});
