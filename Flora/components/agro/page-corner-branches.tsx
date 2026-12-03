import { Image, StyleSheet, View } from 'react-native';
import { useTheme } from '@/contexts/theme-context';

const branch = require('@/assets/images/agro/page-corner-branch.webp');

export function PageCornerBranches({ allCorners = false, color }: { allCorners?: boolean; color?: string } = {}) {
  const { colors, mode } = useTheme();
  const ink = { tintColor: color ?? colors.mint, opacity: mode === 'dark' && !color ? 0.3 : 0.22 };

  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.backdrop}>
      <Image source={branch} accessible={false} resizeMode="contain" style={[styles.branch, styles.bottomLeft, ink]} />
      <Image source={branch} accessible={false} resizeMode="contain" style={[styles.branch, styles.topRight, ink]} />
      {allCorners && <>
        <Image source={branch} accessible={false} resizeMode="contain" style={[styles.branch, styles.topLeft, ink]} />
        <Image source={branch} accessible={false} resizeMode="contain" style={[styles.branch, styles.bottomRight, ink]} />
      </>}
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  branch: { position: 'absolute', width: 128, height: 100 },
  bottomLeft: { bottom: 0, left: 0 },
  bottomRight: { bottom: 0, right: 0, transform: [{ scaleX: -1 }] },
  topLeft: { top: 0, left: 0, transform: [{ scaleY: -1 }] },
  topRight: { top: 0, right: 0, transform: [{ rotate: '180deg' }] },
});
