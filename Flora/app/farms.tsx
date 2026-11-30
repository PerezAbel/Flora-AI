import { useCallback, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { Button, Card, Page, Text, s } from '@/components/agro/ui';
import { demoFarm } from '@/components/agro/farm-analytics';
import { FarmPhotoCard } from '@/components/agro/farm-cards';
import { readFarms, type SavedFarm } from '@/services/saved-farms';

export default function FarmsScreen() {
  const [farms, setFarms] = useState<SavedFarm[]>();
  const [error, setError] = useState('');
  useFocusEffect(useCallback(() => {
    let active = true;
    void readFarms().then(records => {
      if (active) { setFarms(records); setError(''); }
    }).catch(() => { if (active) setError('Your saved farms could not be loaded.'); });
    return () => { active = false; };
  }, []));

  return <Page>
    <Button title="Create a new farm" icon="add-circle-outline"
      onPress={() => router.push({ pathname: '/farm-form', params: { returnTo: 'farms' } })} />
    {!!error && <Text accessibilityRole="alert">{error}</Text>}
    {!error && !farms && <Text style={s.small}>Loading farms…</Text>}
    {farms?.length === 0 && <Card><Text style={s.small}>Add a farm to save its location and field photo.</Text></Card>}
    {farms?.map(farm => <FarmPhotoCard key={farm.id} farm={farm} action="View farm"
      onPress={() => router.push({ pathname: '/farm-overview', params: { farmId: farm.id } })} />)}
    <FarmPhotoCard farm={demoFarm} action="View farm" onPress={() => router.push('/farm-overview')} />
  </Page>;
}
