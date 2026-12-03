import { Camera, type CameraView } from 'expo-camera';
import { deleteAsync } from 'expo-file-system/legacy';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform, StyleSheet, View } from 'react-native';
import { CameraViewfinder } from '@/components/agro/scan-camera';
import { Button, IconButton, Text } from '@/components/agro/ui';
import { runInference } from '@/services/inference';
import { saveLiveMonitoringNote, type LiveMonitoringNote } from '@/services/live-monitoring-notes';

const intervalSeconds = 30;
type Session = { id: string; startedAt: number; controller: AbortController };

export default function LiveMonitoringScreen() {
  const params = useLocalSearchParams<{ mode?: string }>();
  const mode = params.mode === 'animal' ? 'animal' : 'crop';
  const camera = useRef<CameraView>(null);
  const controller = useRef<AbortController | null>(null);
  const [session, setSession] = useState<Session>();
  const [starting, setStarting] = useState(false);
  const [ready, setReady] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');
  const [latest, setLatest] = useState<LiveMonitoringNote>();
  const [count, setCount] = useState(0);

  const stop = useCallback(() => {
    controller.current?.abort();
    controller.current = null;
    setSession(undefined);
    setStarting(false);
    setReady(false);
    setAnalyzing(false);
  }, []);

  useFocusEffect(useCallback(() => stop, [stop]));
  useEffect(() => {
    const subscription = AppState.addEventListener('change', next => {
      if (next === 'background') stop();
    });
    return () => subscription.remove();
  }, [stop]);

  const start = async () => {
    if (controller.current) return;
    const request = new AbortController();
    controller.current = request;
    setStarting(true);
    setError('');
    try {
      const permission = await Camera.requestCameraPermissionsAsync();
      if (request.signal.aborted) return;
      if (!permission.granted) {
        setError('Allow camera access in your device or browser settings to start monitoring.');
        stop();
        return;
      }
      const startedAt = Date.now();
      setLatest(undefined);
      setCount(0);
      setSession({ id: `${startedAt}-${Math.random().toString(36).slice(2, 10)}`, startedAt, controller: request });
    } catch {
      if (!request.signal.aborted) {
        setError('Could not open the camera. Try again.');
        stop();
      }
    } finally {
      if (!request.signal.aborted) setStarting(false);
    }
  };

  useEffect(() => {
    if (!session || !ready) return;
    const { id, startedAt, controller: { signal } } = session;
    let timer: ReturnType<typeof setTimeout>;
    let sampleNumber = 0;

    async function takeNote() {
      if (signal.aborted) return;
      const view = camera.current;
      if (!view || (AppState.currentState && AppState.currentState !== 'active')) {
        timer = setTimeout(() => void takeNote(), intervalSeconds * 1000);
        return;
      }
      setAnalyzing(true);
      let uri: string | undefined;
      try {
        const photo = await view.takePictureAsync({ quality: 0.6 });
        uri = photo?.uri;
        if (signal.aborted) return;
        if (!uri) throw new Error('The camera did not capture a frame.');
        const capturedAt = Date.now();
        const result = await runInference(mode, uri, signal);
        if (signal.aborted) return;
        const note: LiveMonitoringNote = {
          id: `${id}-${++sampleNumber}`,
          sessionId: id,
          startedAt,
          capturedAt,
          mode,
          finding: result.label,
          confidence: result.confidence,
          severity: result.severity === 'unassessed' ? undefined : result.severity,
          description: result.description,
          recommendation: result.recommendation,
        };
        try {
          saveLiveMonitoringNote(note);
        } catch {
          throw new Error('Could not save the monitoring note on this device.');
        }
        setLatest(note);
        setCount(sampleNumber);
        timer = setTimeout(() => void takeNote(), intervalSeconds * 1000);
      } catch (cause) {
        if (!signal.aborted) {
          setError(cause instanceof Error ? cause.message : 'Could not analyze the monitoring frame.');
          stop();
        }
      } finally {
        if (uri && Platform.OS !== 'web') void deleteAsync(uri, { idempotent: true }).catch(() => {});
        if (!signal.aborted) setAnalyzing(false);
      }
    }

    timer = setTimeout(() => void takeNote(), 0);
    return () => clearTimeout(timer);
  }, [mode, ready, session, stop]);

  const end = () => {
    stop();
    router.replace('/monitoring-notes');
  };

  return (
    <CameraViewfinder camera={camera} active={!!session} onReady={() => {
      if (session && controller.current === session.controller) setReady(true);
    }} onError={() => {
      if (!session || controller.current !== session.controller) return;
      setError('Camera unavailable. Close any other app using the camera and try again.');
      stop();
    }}
      toolbar={<View style={styles.toolbar}>
        <Text accessibilityRole="header" style={styles.title}>Live monitoring</Text>
        {!session && <IconButton name="close" label="Close live monitoring" onPress={() => {
          stop();
          if (router.canGoBack()) router.back();
          else router.replace('/home');
        }} />}
      </View>}>
      {session ? <>
        <Text style={styles.text} accessibilityLiveRegion="polite">
          {!ready ? 'Starting camera…' : analyzing ? 'Analyzing a frame…' : `${count} ${count === 1 ? 'note' : 'notes'} saved · Waiting for next frame`}
        </Text>
        {latest && <Text style={styles.text} numberOfLines={2}>Latest finding · {latest.finding}</Text>}
        <Button title="End monitoring session" icon="stop-circle-outline" onPress={end} />
      </> : <>
        <Text style={styles.text}>Frame the {mode === 'animal' ? 'animal' : 'plants'}. Flora sends a frame for analysis about every {intervalSeconds} seconds and saves the model findings as notes on this device.</Text>
        {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
        <Button title={starting ? 'Opening camera…' : 'Start monitoring'} icon="videocam-outline" disabled={starting} onPress={() => void start()} />
        {count > 0 && <Button title="View saved notes" icon="document-text-outline" secondary onPress={end} />}
      </>}
    </CameraViewfinder>
  );
}

const styles = StyleSheet.create({
  toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { color: '#FFFFFF', backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, fontSize: 18, fontWeight: '700' },
  text: { color: '#FFFFFF', textAlign: 'center', fontSize: 14 },
  error: { color: '#FFD0C7', textAlign: 'center', fontSize: 14 },
});
