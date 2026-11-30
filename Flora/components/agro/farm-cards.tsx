import { Button, Card, Field, Icon, Page, Text, s } from '@/components/agro/ui';
import { imageSource, photos } from '@/contexts/agro-context';
import { useTheme } from '@/contexts/theme-context';
import { saveFarm, type SavedFarm } from '@/services/saved-farms';
import * as ImagePicker from 'expo-image-picker';
import { useRef, useState } from 'react';
import { Image, ImageBackground, Platform, Pressable, StyleSheet, View } from 'react-native';

export function FarmPhotoCard({ farm, action, onPress }: {
  farm: Pick<SavedFarm, 'name' | 'location' | 'photoUri'>;
  action: string;
  onPress: () => void;
}) {
  const photo = farm.photoUri ? { uri: farm.photoUri } : imageSource(photos.farm);
  return <ImageBackground source={photo} style={styles.photoCard} imageStyle={styles.cover}>
    <View style={styles.scrim}>
      <Pressable accessibilityRole="button" accessibilityLabel={action === 'View farm' ? `${action} ${farm.name}` : action}
        onPress={onPress} style={({ pressed }) => [styles.photoButton, pressed && styles.pressed]}>
        <Text style={styles.action}>{action}</Text>
        <Icon name="arrow-forward" size={16} color="#172A1A" />
      </Pressable>
      <View style={styles.photoCaption}>
        <Text accessibilityRole="header" style={styles.name}>{farm.name}</Text>
        <Text style={styles.location}>{farm.location}</Text>
      </View>
    </View>
  </ImageBackground>;
}

export function FarmForm({ farm, onSave }: {
  farm?: SavedFarm;
  onSave: (farm: SavedFarm) => void;
}) {
  const { colors } = useTheme();
  const [name, setName] = useState(farm?.name ?? '');
  const [location, setLocation] = useState(farm?.location ?? '');
  const [latitude, setLatitude] = useState(farm?.latitude?.toString() ?? '');
  const [longitude, setLongitude] = useState(farm?.longitude?.toString() ?? '');
  const [photo, setPhoto] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);
  const preview = photo ?? farm?.photoUri;

  async function pick(camera: boolean) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      if (Platform.OS !== 'web' && camera) {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) { setError('Allow camera access or choose a photo instead.'); return; }
      }
      const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.7 };
      const result = camera ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
      if (!result.canceled && result.assets[0]) setPhoto(result.assets[0].uri);
    } catch {
      setError('Could not open photos. Try choosing an image from your library.');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  async function submit() {
    if (pending.current) return;
    if (!name.trim() || !location.trim()) {
      setError('Enter a farm name and its town or county.');
      return;
    }
    const lat = latitude.trim() ? Number(latitude) : undefined;
    const lng = longitude.trim() ? Number(longitude) : undefined;
    if ((lat === undefined) !== (lng === undefined) ||
        (lat !== undefined && (!Number.isFinite(lat) || Math.abs(lat) > 90)) ||
        (lng !== undefined && (!Number.isFinite(lng) || Math.abs(lng) > 180))) {
      setError('Enter a valid latitude and longitude together, or leave both blank.');
      return;
    }
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      onSave(await saveFarm({ name: name.trim(), location: location.trim(), latitude: lat, longitude: lng }, farm, photo));
    } catch {
      setError('Could not save the farm. Check the available storage and try again.');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return (
    <Page><Card>
      <Text accessibilityRole="header" style={s.sectionTitle}>{farm ? 'Edit farm' : 'Add a farm'}</Text>
      <Field label="Farm name" value={name} onChangeText={value => setName(value.slice(0, 120))} placeholder="e.g. Lakeview Farm" />
      <Field label="Town or county" value={location} onChangeText={value => setLocation(value.slice(0, 200))} placeholder="e.g. Kisumu or Taita Taveta" />
      {preview && <Image source={{ uri: preview }} accessibilityLabel="Farm photo preview" style={styles.preview} />}
      <Button title="Take farm photo" icon="camera-outline" secondary disabled={busy} onPress={() => void pick(true)} />
      <Button title="Choose farm photo" icon="image-outline" secondary disabled={busy} onPress={() => void pick(false)} />
      <Text style={s.small}>Optional coordinates for a local forecast.</Text>
      <Field label="Farm latitude" value={latitude} onChangeText={setLatitude} placeholder="e.g. -0.1022" />
      <Field label="Farm longitude" value={longitude} onChangeText={setLongitude} placeholder="e.g. 34.7617" />
      {!!error && <Text accessibilityRole="alert" style={{ color: colors.orange }}>{error}</Text>}
      <Button title={busy ? 'Working…' : 'Save farm'} icon="checkmark-outline" disabled={busy} onPress={() => void submit()} />
    </Card></Page>
  );
}

const styles = StyleSheet.create({
  photoCard: { minHeight: 224, borderRadius: 20, overflow: 'hidden', backgroundColor: '#183820' },
  cover: { width: "100%", height: "100%" },
  scrim: { flex: 1, justifyContent: 'space-between', gap: 36, padding: 14, backgroundColor: 'rgba(6,22,13,0.16)' },
  photoButton: { alignSelf: 'flex-end', minHeight: 42, flexDirection: 'row', gap: 8, alignItems: 'center', paddingHorizontal: 14, backgroundColor: '#F1F8E9', borderRadius: 99 },
  pressed: { opacity: 0.8 },
  action: { color: '#172A1A', fontSize: 13, fontWeight: '800' },
  photoCaption: { backgroundColor: 'rgba(11,32,18,0.82)', alignSelf: 'flex-start', maxWidth: '100%', borderRadius: 12, paddingHorizontal: 13, paddingVertical: 9, gap: 3 },
  name: { color: '#FFFFFF', fontSize: 24, fontWeight: '800' },
  location: { color: '#F2F9E9', fontSize: 13 },
  preview: { width: '100%', height: 160, borderRadius: 12 },
});
