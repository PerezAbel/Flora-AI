import { CameraView } from 'expo-camera';
import { StatusBar } from 'expo-status-bar';
import { useRef, useState, type PropsWithChildren, type ReactNode, type Ref } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon, Text } from './ui';

type Props = {
  mode: 'crop' | 'animal';
  onClose: () => void;
  onCapture: (uri: string) => void;
};

export function ScanCamera({ mode, onClose, onCapture }: Props) {
  const camera = useRef<CameraView>(null);
  const pending = useRef(false);
  const [ready, setReady] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [error, setError] = useState('');

  const close = () => {
    pending.current = false;
    onClose();
  };

  const capture = async () => {
    const view = camera.current;
    if (!ready || !view || pending.current) return;
    pending.current = true;
    setCapturing(true);
    setError('');
    try {
      const photo = await view.takePictureAsync({ quality: 0.85 });
      if (pending.current && camera.current === view) {
        if (!photo?.uri) throw new Error('Empty photo');
        onCapture(photo.uri);
      }
    } catch {
      if (pending.current && camera.current === view) setError('Could not capture a photo. Try again.');
    } finally {
      if (pending.current && camera.current === view) setCapturing(false);
      pending.current = false;
    }
  };

  return (
    <Modal visible animationType="fade" presentationStyle="fullScreen" statusBarTranslucent navigationBarTranslucent onRequestClose={close}>
      <CameraViewfinder camera={camera} active onReady={() => { setReady(true); setError(''); }}
        onError={() => { setReady(false); setError('Camera unavailable. Close the scanner to upload a photo instead.'); }}
        toolbar={
          <Pressable accessibilityRole="button" accessibilityLabel="Close scanner" onPress={close} style={styles.close}>
            <Icon name="close" color="#FFFFFF" size={24} />
          </Pressable>
        }>
        <Text accessibilityRole={error ? 'alert' : undefined} style={styles.hint}>
          {error || (ready ? `Frame the ${mode === 'animal' ? 'animal' : 'plant'} and hold steady.` : 'Starting camera…')}
        </Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Capture photo" disabled={!ready || capturing}
          onPress={() => void capture()} style={({ pressed }) => [styles.shutter, (!ready || pressed) && styles.dimmed]}>
          {capturing ? <ActivityIndicator color="#FFFFFF" /> : <View style={styles.shutterCenter} />}
        </Pressable>
      </CameraViewfinder>
    </Modal>
  );
}

export function CameraViewfinder({ camera, active, onReady, onError, toolbar, children }: PropsWithChildren<{
  camera: Ref<CameraView>;
  active: boolean;
  onReady: () => void;
  onError: () => void;
  toolbar: ReactNode;
}>) {
  return (
    <View style={styles.screen}>
      <StatusBar hidden />
      {active && <CameraView ref={camera} facing="back" style={StyleSheet.absoluteFill}
        onCameraReady={onReady} onMountError={onError} />}
      <SafeAreaView style={styles.overlay} pointerEvents="box-none">
        <View style={styles.toolbar}>{toolbar}</View>
        <View style={styles.guideArea} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <View style={styles.guide}>
            <View style={[styles.corner, styles.topLeft]} />
            <View style={[styles.corner, styles.topRight]} />
            <View style={[styles.corner, styles.bottomLeft]} />
            <View style={[styles.corner, styles.bottomRight]} />
          </View>
        </View>
        <View style={styles.controls}>{children}</View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0A0F16' },
  overlay: { flex: 1 },
  toolbar: { padding: 16 },
  close: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.58)' },
  guideArea: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  guide: { width: '78%', maxWidth: 520, height: '90%', maxHeight: 640 },
  corner: { position: 'absolute', width: 38, height: 38, borderColor: '#3988FF' },
  topLeft: { top: 0, left: 0, borderTopWidth: 5, borderLeftWidth: 5 },
  topRight: { top: 0, right: 0, borderTopWidth: 5, borderRightWidth: 5 },
  bottomLeft: { bottom: 0, left: 0, borderBottomWidth: 5, borderLeftWidth: 5 },
  bottomRight: { bottom: 0, right: 0, borderBottomWidth: 5, borderRightWidth: 5 },
  controls: { alignItems: 'center', gap: 14, paddingHorizontal: 24, paddingTop: 10, paddingBottom: 18, backgroundColor: 'rgba(0,0,0,0.58)' },
  hint: { color: '#FFFFFF', textAlign: 'center', fontSize: 14 },
  shutter: { width: 66, height: 66, borderRadius: 33, borderWidth: 3, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  shutterCenter: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#FFFFFF' },
  dimmed: { opacity: 0.55 },
});
