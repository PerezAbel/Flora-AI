import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AccountPage } from '@/components/agro/account-page';
import { Card, Text, s } from '@/components/agro/ui';
import { readLiveMonitoringNotes, type LiveMonitoringNote } from '@/services/live-monitoring-notes';

const sessionDate = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const noteTime = new Intl.DateTimeFormat(undefined, { timeStyle: 'short' });

export default function MonitoringNotesScreen() {
  const [notes, setNotes] = useState<LiveMonitoringNote[]>();
  const [error, setError] = useState('');

  useFocusEffect(useCallback(() => {
    let active = true;
    setError('');
    void readLiveMonitoringNotes().then(saved => {
      if (active) setNotes(saved);
    }).catch(() => {
      if (active) setError('Could not load saved monitoring notes. Try reopening this page.');
    });
    return () => { active = false; };
  }, []));

  const sessions = new Map<string, LiveMonitoringNote[]>();
  for (const note of notes ?? []) {
    const entries = sessions.get(note.sessionId);
    if (entries) entries.push(note);
    else sessions.set(note.sessionId, [note]);
  }

  return (
    <AccountPage>
      {!!error && <Text accessibilityRole="alert" style={s.text}>{error}</Text>}
      {!error && !notes && <Text style={s.small}>Loading monitoring notes…</Text>}
      {!error && notes?.length === 0 && <Card>
        <Text style={s.sectionTitle}>No monitoring notes yet</Text>
        <Text style={s.text}>Start Live monitoring from the Home chat box to save your first notes.</Text>
      </Card>}
      {Array.from(sessions, ([id, entries]) => (
        <Card key={id}>
          <Text accessibilityRole="header" style={s.sectionTitle}>{entries[0].mode === 'animal' ? 'Animal monitoring' : 'Plant monitoring'}</Text>
          <Text style={s.small}>{sessionDate.format(entries[0].startedAt)} · {entries.length} {entries.length === 1 ? 'note' : 'notes'}</Text>
          {entries.map(note => <View key={note.id} style={styles.note}>
            <Text style={s.small}>{noteTime.format(note.capturedAt)} · Model finding</Text>
            <Text selectable style={s.sectionTitle}>{note.finding}</Text>
            <Text style={s.small}>Confidence {Math.round(note.confidence * 100)}% · Severity {note.severity ?? 'unassessed'}</Text>
            {!!note.description && <Text style={s.text}>{note.description}</Text>}
            {!!note.recommendation && <Text style={s.text}>{note.recommendation}</Text>}
          </View>)}
        </Card>
      ))}
    </AccountPage>
  );
}

const styles = StyleSheet.create({ note: { gap: 4, paddingVertical: 6 } });
