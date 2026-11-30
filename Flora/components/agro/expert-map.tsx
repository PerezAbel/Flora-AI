import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';
import { API_URL } from '@/services/api';
import type { ExpertMapProps } from '@/services/vet-directory';

const mapUrl = API_URL + '/expert-care-map/';

export default function ExpertMap({ center, pins, onSelect }: ExpertMapProps) {
  const map = useRef<WebView<object>>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!ready) return;
    const data = JSON.stringify({ type: 'flora-expert-map-data', center, pins });
    map.current?.injectJavaScript(`window.floraSetExpertMap?.(${data}); true;`);
  }, [ready, center, pins]);

  return (
    <View style={{ height: 310, borderRadius: 14, overflow: 'hidden' }}>
      <WebView<object>
        ref={map}
        source={{ uri: mapUrl }}
        originWhitelist={[new URL(mapUrl).origin]}
        onShouldStartLoadWithRequest={request => request.url === mapUrl}
        onLoadStart={() => setReady(false)}
        onLoadEnd={() => setReady(true)}
        onMessage={({ nativeEvent }) => {
          try {
            const message = JSON.parse(nativeEvent.data);
            if (message.type === 'flora-expert-map-select' && pins.some(pin => pin.id === message.id)) {
              onSelect(message.id);
            }
          } catch {
            // Ignore messages outside the map protocol.
          }
        }}
      />
    </View>
  );
}
