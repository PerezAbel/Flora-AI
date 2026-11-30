import { useEffect, useRef, useState } from 'react';
import { API_URL } from '@/services/api';
import type { ExpertMapProps } from '@/services/vet-directory';

const mapUrl = API_URL + '/expert-care-map/';
const mapOrigin = new URL(mapUrl).origin;

export default function ExpertMap({ center, pins, onSelect }: ExpertMapProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (ready) frame.current?.contentWindow?.postMessage({ type: 'flora-expert-map-data', center, pins }, mapOrigin);
  }, [ready, center, pins]);

  useEffect(() => {
    function receive(event: MessageEvent) {
      if (event.origin !== mapOrigin || event.source !== frame.current?.contentWindow) return;
      if (event.data?.type === 'flora-expert-map-select' && pins.some(pin => pin.id === event.data.id)) {
        onSelect(event.data.id);
      }
    }
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, [pins, onSelect]);

  return <iframe ref={frame} src={mapUrl} title="Expert Care map"
    onLoad={() => setReady(true)}
    style={{ display: 'block', width: '100%', height: 310, border: 0, borderRadius: 14, backgroundColor: '#e7eee9' }}
  />;
}
