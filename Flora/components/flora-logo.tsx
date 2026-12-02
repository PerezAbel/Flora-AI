import { Image } from 'expo-image';
import { View } from 'react-native';

const artworkScale = 34 / 1312;

export function FloraLogo({ height = 22, tintColor }: { height?: number; tintColor?: string }) {
  const scale = artworkScale * height / 22;
  const width = height * 24 / 22;
  const imageWidth = 1312 * scale;

  return (
    <View style={{ width, height, overflow: 'hidden' }} pointerEvents="none">
      <Image
        accessible={false}
        tintColor={tintColor}
        source={require('@/assets/images/Flora AI leaf circuit logo.png')}
        contentFit="fill"
        style={{
          position: 'absolute',
          width: imageWidth,
          height: 1199 * scale,
          left: (width - imageWidth) / 2,
          top: -1.65 * height / 22,
        }}
      />
    </View>
  );
}
