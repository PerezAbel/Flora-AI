import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { PageCornerBranches } from '@/components/agro/page-corner-branches';
import { useAgro } from '@/contexts/agro-context';

export default function LogoScreen() {
  const { localAccount, preferencesReady } = useAgro();
  const [artworkReady, setArtworkReady] = useState(false);

  useEffect(() => {
    if (!preferencesReady || !artworkReady) return;
    const timer = setTimeout(() => {
      if (localAccount) router.replace({ pathname: '/login', params: { from: 'launch' } });
      else router.replace('/welcome');
    }, 1500);
    return () => clearTimeout(timer);
  }, [artworkReady, localAccount, preferencesReady]);

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <Image source={require('@/assets/images/flora-onboarding-intro.png')} style={styles.artwork}
        contentFit="contain" onLoad={() => setArtworkReady(true)} onError={() => setArtworkReady(true)}
        accessibilityLabel="Flora AI. Agriculture done smarter. A product of NubyTech." accessible />
      <PageCornerBranches allCorners color="#1E6B3B" />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FDFDFD', alignItems: 'center', justifyContent: 'center' },
  artwork: { width: '100%', height: '100%', maxWidth: 480 },
});
