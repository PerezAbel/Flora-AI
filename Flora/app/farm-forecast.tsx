import { useEffect, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import CropPlanner from '@/components/agro/crop-planner';
import { Page, Text } from '@/components/agro/ui';
import { readFarms, type SavedFarm } from '@/services/saved-farms';

export default function FarmForecastScreen() {
  const { farmId, scanId } = useLocalSearchParams<{ farmId?: string; scanId?: string }>();
  const [resolved, setResolved] = useState<{ id: string; farm?: SavedFarm }>();
  useEffect(() => {
    if (!farmId) return;
    let active = true;
    void readFarms().then(records => {
      if (active) setResolved({ id: farmId, farm: records.find(record => record.id === farmId) });
    }).catch(() => { if (active) setResolved({ id: farmId }); });
    return () => { active = false; };
  }, [farmId]);
  if (farmId && resolved?.id !== farmId) return <Page><Text>Loading farm forecast…</Text></Page>;
  return <Page><CropPlanner key={`${farmId ?? ''}:${scanId ?? ''}`} selectedFarm={resolved?.farm} scanId={scanId} /></Page>;
}
