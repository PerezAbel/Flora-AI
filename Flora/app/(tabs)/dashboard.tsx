import { useCallback, useState } from 'react';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { demoFarm, FarmAnalytics } from '@/components/agro/farm-analytics';
import { FarmPhotoCard } from '@/components/agro/farm-cards';
import { MonitoringDashboard, MonitoringReminders } from '@/components/agro/monitoring';
import { Page, Text, s } from '@/components/agro/ui';
import { hasSession } from '@/services/api';
import { loadFarmIntelligence, type FarmIntelligence } from '@/services/farm-devices';
import { readFarms, type SavedFarm } from '@/services/saved-farms';

export default function DashboardTab() {
  const { farmId, forecast } = useLocalSearchParams<{ farmId?: string; forecast?: string }>();
  const [farms, setFarms] = useState<SavedFarm[]>([]);
  const [farmError, setFarmError] = useState('');
  const [live, setLive] = useState<{ id: string; data?: FarmIntelligence; error?: string }>();
  const farm = farms.find(record => record.id === farmId);
  const selected = farm ?? demoFarm;
  const data = farm?.serverFarmId === live?.id ? live?.data : undefined;

  useFocusEffect(useCallback(() => {
    let active = true;
    void readFarms().then(records => {
      if (active) { setFarms(records); setFarmError(''); }
    }).catch(() => {
      if (active) setFarmError('Saved farms could not be loaded.');
    });
    return () => { active = false; };
  }, []));

  useFocusEffect(useCallback(() => {
    if (forecast !== '1') return;
    router.setParams({ forecast: '' });
    router.push({ pathname: '/farm-forecast', params: farmId ? { farmId } : {} });
  }, [forecast, farmId]));

  useFocusEffect(useCallback(() => {
    const id = farm?.serverFarmId;
    if (!id) return;
    let active = true;
    let loading = false;
    const refresh = async () => {
      if (loading) return;
      loading = true;
      try {
        const result = await hasSession() ? await loadFarmIntelligence(id) : undefined;
        if (active) setLive({ id, data: result });
      } catch {
        if (active) setLive({ id, error: 'Connected farm readings could not be loaded.' });
      } finally { loading = false; }
    };
    void refresh();
    const interval = setInterval(refresh, 15000);
    return () => { active = false; clearInterval(interval); };
  }, [farm?.serverFarmId]));

  return <Page>
    <FarmPhotoCard farm={selected} action="View farms" onPress={() => router.push('/farms')} />
    {!!farmError && <Text accessibilityRole="alert" style={s.small}>{farmError}</Text>}
    <FarmAnalytics key={selected.id} farmName={selected.name} demo={!farm} data={data} linked={!!farm?.serverFarmId} />
    {live?.id === farm?.serverFarmId && !!live?.error && <Text accessibilityRole="alert">{live.error}</Text>}
    <MonitoringReminders />
    <MonitoringDashboard />
  </Page>;
}
