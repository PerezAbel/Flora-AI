import { useState } from 'react';
import { ImageBackground, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Button, Card, Field, Icon, Page, Pill, Sheet, Text, s } from './ui';
import { useMonitoring, type MonitoredProfile, type ProfileDraft } from '@/contexts/monitoring-context';
import type { ScanEntry } from '@/contexts/agent-data-context';
import { imageSource, photos } from '@/contexts/agro-context';
import { useTheme } from '@/contexts/theme-context';

export function validCheckDate(value: string) {
  return !value || (/^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value);
}
export function ProfileForm({ scan, onClose, page }: { scan?: ScanEntry; onClose?: () => void; page?: boolean }) {
  const { createProfile, ready } = useMonitoring();
  const [draft, setDraft] = useState<ProfileDraft>({ name: '', kind: scan?.mode ?? 'animal', species: '', location: '', identity: '', status: 'Monitoring', nextCheck: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const save = async () => {
    if (busy) return;
    if (!validCheckDate(draft.nextCheck)) { setError('Use a valid date in YYYY-MM-DD format.'); return; }
    setBusy(true); setError('');
    try {
      const id = await createProfile(draft, scan);
      const route = { pathname: '/monitor-profile' as const, params: { id } };
      if (page) router.replace(route);
      else { onClose?.(); router.push(route); }
    }
    catch { setError('Could not save the profile. Check the fields and available device storage, then try again.'); }
    finally { setBusy(false); }
  };
  const fields = <>
    <Text style={s.small}>Give this plant or animal an identity to track its progress over time.</Text>
    {!scan && <View style={s.row}><Pill text="Animal" active={draft.kind === 'animal'} onPress={() => setDraft({ ...draft, kind: 'animal' })} /><Pill text="Plant" active={draft.kind === 'crop'} onPress={() => setDraft({ ...draft, kind: 'crop' })} /></View>}
    <Field label="Name *" placeholder={draft.kind === 'animal' ? 'e.g. Daisy' : 'e.g. Tomato plant 12'} value={draft.name} onChangeText={name => setDraft({ ...draft, name })} />
    <Field label={draft.kind === 'animal' ? 'Species / breed *' : 'Crop / variety *'} value={draft.species} onChangeText={species => setDraft({ ...draft, species })} />
    <Field label={draft.kind === 'animal' ? 'Tag number / age' : 'Plant ID / planting date'} value={draft.identity} onChangeText={identity => setDraft({ ...draft, identity })} />
    <Field label="Location / pen / field" value={draft.location} onChangeText={location => setDraft({ ...draft, location })} />
    <Field label="Next check (YYYY-MM-DD, optional)" value={draft.nextCheck} onChangeText={nextCheck => setDraft({ ...draft, nextCheck })} />
    {!!error && <Text accessibilityRole="alert" style={s.small}>{error}</Text>}
    <Button title={busy ? 'Saving…' : 'Create profile'} disabled={!ready || busy || !draft.name.trim() || !draft.species.trim()} onPress={() => void save()} />
  </>;
  return page ? <Page><Card>{fields}</Card></Page>
    : <Sheet visible title="Create a monitoring profile" onClose={() => onClose?.()}>{fields}</Sheet>;
}
export function ScanProfilePrompt({ scan }: { scan: ScanEntry }) {
  const { profiles, linkScan, ready } = useMonitoring();
  const [create, setCreate] = useState(false);
  const [choose, setChoose] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const linked = profiles.find(p => p.entries.some(e => e.scan?.id === scan.id));
  const matches = profiles.filter(p => p.kind === scan.mode);
  const attach = async (id: string) => {
    setBusy(true); setError('');
    try { await linkScan(id, scan); setChoose(false); }
    catch { setError('Could not save this check. Please try again.'); }
    finally { setBusy(false); }
  };
  return <Card><Text style={s.sectionTitle}>{linked ? `Saved to ${linked.name}` : `Keep an eye on this ${scan.mode === 'animal' ? 'animal' : 'plant'}`}</Text>
    <Text style={s.small}>{linked ? 'This check is part of its monitoring history.' : 'Create a profile to keep photos, observations and follow-up checks together. You can also add this check to an existing profile.'}</Text>
    {linked ? <Button title="View profile" secondary onPress={() => router.push({ pathname: '/monitor-profile', params: { id: linked.id } })} /> : <><Button title="Create profile" icon="add" disabled={!ready} onPress={() => setCreate(true)} />{!!matches.length && <Button title="Add to existing profile" secondary disabled={!ready} onPress={() => setChoose(true)} />}</>}
    {create && <ProfileForm scan={scan} onClose={() => setCreate(false)} />}
    <Sheet visible={choose} title="Choose a profile" onClose={() => setChoose(false)}>{matches.map(p => <Button key={p.id} title={`${p.name} · ${p.species}`} secondary disabled={busy} onPress={() => void attach(p.id)} />)}{!!error && <Text accessibilityRole="alert">{error}</Text>}</Sheet>
  </Card>;
}
function openProfile(id: string) {
  router.push({ pathname: '/monitor-profile', params: { id } });
}

function checkLabel(nextCheck: string, today: string) {
  if (!nextCheck) return 'No check scheduled';
  const day = new Date(`${nextCheck}T00:00:00Z`).toLocaleDateString(undefined, {
    month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
  });
  if (nextCheck === today) return 'Due today';
  return `${nextCheck < today ? 'Overdue' : 'Next check'} · ${day}`;
}

export function MonitoringReminders() {
  const { profiles, ready, error } = useMonitoring();
  const [today] = useState(localDay);
  const reminders = profiles.filter(profile => profile.nextCheck).sort((a, b) => a.nextCheck.localeCompare(b.nextCheck));

  return <View style={monitorStyles.section}>
    <View style={s.between}>
      <Text accessibilityRole="header" style={s.sectionTitle}>Reminders</Text>
      <Pill text="Notifications" onPress={() => router.navigate('/current-updates')} />
    </View>
    {!!error && <Text accessibilityRole="alert" style={s.small}>{error}</Text>}
    {!error && !reminders.length && <Card><Text style={s.small}>{ready ? 'Scheduled plant and animal checks will appear here.' : 'Loading reminders…'}</Text></Card>}
    {!!reminders.length && <ScrollView horizontal showsHorizontalScrollIndicator={false}
      accessibilityLabel="Upcoming and overdue checks" contentContainerStyle={monitorStyles.rail}>
      {reminders.map(profile => <MonitoringCard key={profile.id} profile={profile} today={today} reminder />)}
    </ScrollView>}
  </View>;
}

function localDay() {
  const today = new Date();
  return [today.getFullYear(), String(today.getMonth() + 1).padStart(2, '0'), String(today.getDate()).padStart(2, '0')].join('-');
}

function MonitoringCard({ profile, today, reminder = false }: { profile: MonitoredProfile; today: string; reminder?: boolean }) {
  const { colors } = useTheme();
  const imageUri = profile.entries.find(entry => entry.scan?.imageUri)?.scan?.imageUri;
  const photo = imageUri ? { uri: imageUri } : imageSource(profile.kind === 'animal' ? photos.livestock : photos.maize);
  const badge = reminder ? (profile.nextCheck < today ? 'Overdue' : profile.nextCheck === today ? 'Due today' : 'Upcoming')
    : profile.kind === 'animal' ? 'Animal' : 'Plant';
  const urgent = reminder && profile.nextCheck <= today;
  return <View style={[monitorStyles.card, { backgroundColor: colors.card }]}>
    <ImageBackground source={photo} style={monitorStyles.photo} imageStyle={monitorStyles.cover}>
      <View style={[monitorStyles.badge, urgent && monitorStyles.urgentBadge]}>
        <Icon name={reminder ? 'calendar-outline' : profile.kind === 'animal' ? 'paw-outline' : 'leaf-outline'}
          size={13} color={urgent ? '#562E12' : '#FFFFFF'} />
        <Text style={[monitorStyles.badgeText, urgent && monitorStyles.urgentText]}>{badge}</Text>
      </View>
    </ImageBackground>
    <View style={monitorStyles.content}>
      <Text numberOfLines={1} style={s.sectionTitle}>{profile.name}</Text>
      <Text numberOfLines={1} style={s.small}>{[profile.species, profile.location].filter(Boolean).join(' · ')}</Text>
      {!reminder && <Text style={[s.small, { color: profile.status === 'Needs attention' ? colors.orange : colors.mint }]}>{profile.status}</Text>}
      {(!reminder || profile.nextCheck !== today) && <Text numberOfLines={2} style={s.small}>{checkLabel(profile.nextCheck, today)}</Text>}
      <View style={monitorStyles.action}>
        <Button title={reminder ? 'View check' : 'View profile'}
          accessibilityLabel={`${reminder ? 'View check for' : 'View profile for'} ${profile.name}`}
          icon={reminder ? 'calendar-outline' : 'arrow-forward-outline'} secondary={!reminder}
          onPress={() => openProfile(profile.id)} />
      </View>
    </View>
  </View>;
}

export function MonitoringDashboard() {
  const { profiles, ready, error } = useMonitoring();
  const [today] = useState(localDay);
  return <View style={monitorStyles.section}>
    <View style={s.between}>
      <Text accessibilityRole="header" style={[s.sectionTitle, { flexShrink: 1 }]}>Monitored plants & animals</Text>
      <Pill text="Add profile" onPress={ready ? () => router.push('/monitor-new') : undefined} />
    </View>
    {!ready && !error && <Text style={s.small}>Loading profiles…</Text>}
    {ready && !profiles.length && <Card><Text style={s.small}>Add a plant or animal to track its health and schedule checks.</Text></Card>}
    {!!profiles.length && <ScrollView horizontal showsHorizontalScrollIndicator={false}
      accessibilityLabel="Monitored plants and animals" contentContainerStyle={monitorStyles.rail}>
      {profiles.map(profile => <MonitoringCard key={profile.id} profile={profile} today={today} />)}
    </ScrollView>}
  </View>;
}

const monitorStyles = StyleSheet.create({
  section: { gap: 10 },
  rail: { gap: 12, paddingBottom: 6 },
  card: { width: 215, overflow: 'hidden', borderRadius: 17 },
  photo: { width: '100%', height: 116, padding: 9, backgroundColor: '#254530' },
  cover: { width: "100%", height: "100%" },
  badge: { backgroundColor: 'rgba(12,35,20,0.90)', borderRadius: 20, paddingHorizontal: 8, paddingVertical: 5, alignSelf: 'flex-start', flexDirection: 'row', gap: 5, alignItems: 'center' },
  badgeText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  urgentBadge: { backgroundColor: '#FFDBAF' },
  urgentText: { color: '#562E12' },
  content: { flex: 1, gap: 5, padding: 11 },
  action: { marginTop: 'auto', paddingTop: 5 },
});
