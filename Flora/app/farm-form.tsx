import { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { FarmForm } from '@/components/agro/farm-cards';
import { Page, Text } from '@/components/agro/ui';
import { readFarms, type SavedFarm } from '@/services/saved-farms';

export default function FarmFormScreen() {
  const { id, returnTo } = useLocalSearchParams<{ id?: string; returnTo?: string }>();
  const [farm, setFarm] = useState<SavedFarm>();
  const [error, setError] = useState('');
  useEffect(() => {
    if (!id) return;
    let active = true;
    void readFarms().then(farms => {
      if (!active) return;
      const found = farms.find(record => record.id === id);
      if (found) setFarm(found);
      else setError('This farm could not be found.');
    }).catch(() => { if (active) setError('Could not load this farm.'); });
    return () => { active = false; };
  }, [id]);

  if (id && !farm) return <Page><Text>{error || 'Loading farm…'}</Text></Page>;
  return <FarmForm farm={farm} onSave={saved => {
    if (returnTo === 'farms') router.dismissTo('/farms');
    else if (returnTo === 'overview') router.dismissTo({ pathname: '/farm-overview', params: { farmId: saved.id } });
    else router.dismissTo({ pathname: '/dashboard', params: { farmId: saved.id } });
  }} />;
}
