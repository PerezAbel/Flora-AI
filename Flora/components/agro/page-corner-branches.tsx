import { Image, StyleSheet, View } from 'react-native';
import { useTheme } from '@/contexts/theme-context';

const branch = require('@/assets/images/agro/page-corner-branch.webp');

export function PageCornerBranches() {
  const { colors, mode } = useTheme();
  const ink = { tintColor: colors.mint, opacity: mode === 'dark' ? 0.3 : 0.22 };

  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.backdrop}>
      <Image source={branch} accessible={false} resizeMode="contain" style={[styles.branch, styles.bottomLeft, ink]} />
      <Image source={branch} accessible={false} resizeMode="contain" style={[styles.branch, styles.topRight, ink]} />
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  branch: { position: 'absolute', width: 128, height: 100 },
  bottomLeft: { bottom: 0, left: 0 },
  topRight: { top: 0, right: 0, transform: [{ rotate: '180deg' }] },
});
