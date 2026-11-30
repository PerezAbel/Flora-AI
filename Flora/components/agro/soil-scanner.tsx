import { Button, Card, Field, Pill, Text, s } from '@/components/agro/ui';
import { useAgro } from '@/contexts/agro-context';
import { useTheme } from '@/contexts/theme-context';
import { readSoilReport, soilChoices } from '@/services/farm-planner';
import { analyzeSoilPhoto, type SoilPhotoAnalysis } from '@/services/soil-scan';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Image, Platform, StyleSheet, View } from 'react-native';

export default function SoilScanner() {
  const { colors } = useTheme();
  const { setSoilScans } = useAgro();
  const [photo, setPhoto] = useState<ImagePicker.ImagePickerAsset>();
  const [analysis, setAnalysis] = useState<SoilPhotoAnalysis>();
  const [activity, setActivity] = useState('');
  const [ph, setPh] = useState('');
  const [moisture, setMoisture] = useState('');
  const [texture, setTexture] = useState('');
  const [error, setError] = useState('');
  const pending = useRef(false);

  async function pick(camera: boolean) {
    if (pending.current) return;
    pending.current = true;
    setActivity('Opening photos…');
    setError('');
    try {
      if (camera || Platform.OS !== 'web') {
        const permission = camera
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) {
          setError('Allow photo access or choose an image from your library.');
          return;
        }
      }
      const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.8 };
      const selected = camera ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
      if (!selected.canceled && selected.assets[0]) {
        setPhoto(selected.assets[0]);
        setAnalysis(undefined);
      }
    } catch {
      setError('Could not open the photo. Try uploading an image instead.');
    } finally {
      pending.current = false;
      setActivity('');
    }
  }

  async function analyze() {
    if (!photo || pending.current) return;
    pending.current = true;
    setActivity('Analyzing soil photo…');
    setError('');
    try {
      setAnalysis(await analyzeSoilPhoto(photo));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not analyze this photo.');
    } finally {
      pending.current = false;
      setActivity('');
    }
  }

  function save() {
    if (!photo || !analysis || pending.current) return;
    try {
      const measured = {
        ...(ph.trim() ? { ph: Number(ph) } : {}),
        ...(moisture.trim() ? { moisture: Number(moisture) } : {}),
        ...(texture ? { texture } : {}),
      };
      const readings = Object.keys(measured).length ? readSoilReport(JSON.stringify(measured)) : {};
      const capturedAt = Date.now();
      setSoilScans(previous => [{ id: String(capturedAt), capturedAt, imageUri: photo.uri, analysis, readings }, ...previous]);
      setPhoto(undefined);
      setAnalysis(undefined);
      setPh('');
      setMoisture('');
      setTexture('');
      router.navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Check your measured values.');
    }
  }

  return (
    <>
      <Card>
        <Text style={s.sectionTitle}>Scan a soil sample</Text>
        <Text style={s.text}>Fill the center of the frame with bare soil in even daylight. The scan describes visible color and contrast.</Text>
        <Button title="Choose soil photo" icon="image-outline" disabled={!!activity} onPress={() => void pick(false)} />
        {Platform.OS !== 'web' && <Button title="Take soil photo" icon="camera-outline" secondary disabled={!!activity} onPress={() => void pick(true)} />}
        {photo && <>
          <Image source={{ uri: photo.uri }} accessibilityLabel="Selected soil sample" style={styles.preview} />
          <Button title={activity || 'Analyze soil photo'} icon="scan-outline" disabled={!!activity} onPress={() => void analyze()} />
        </>}
      </Card>
      {analysis && <Card>
        <Text style={s.sectionTitle}>Soil photo observations</Text>
        <View style={s.row}>
          <View style={[styles.swatch, { backgroundColor: analysis.color_hex, borderColor: colors.line }]} />
          <Text style={s.text}>{analysis.color_label} · {analysis.contrast.toLowerCase()} contrast</Text>
        </View>
        {analysis.retake_suggested && <Text style={s.small}>Try another photo with bare soil centered and evenly lit.</Text>}
        <Text style={s.sectionTitle}>Measured readings (optional)</Text>
        <Text style={s.small}>Enter values from a soil test or sensor to use the scan in crop planning.</Text>
        <Field label="Measured soil pH" value={ph} numeric onChangeText={setPh} />
        <Field label="Measured soil moisture (%)" value={moisture} numeric onChangeText={setMoisture} />
        <View style={styles.choices}>
          {['', ...soilChoices.texture].map(value => (
            <Pill key={value} text={value || 'Texture unknown'} active={texture === value} onPress={() => setTexture(value)} />
          ))}
        </View>
        <Button title="Save soil scan" icon="checkmark-outline" disabled={!!activity} onPress={save} />
      </Card>}
      {!!error && <Text accessibilityRole="alert" style={{ color: colors.orange }}>{error}</Text>}
    </>
  );
}

const styles = StyleSheet.create({
  preview: { width: '100%', height: 210, borderRadius: 12 },
  swatch: { width: 24, height: 24, borderRadius: 6, borderWidth: 1 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
