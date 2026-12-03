import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import type { AgentMode, AlertLevel } from '@/contexts/agent-data-context';

export type LiveMonitoringNote = {
  id: string;
  sessionId: string;
  startedAt: number;
  capturedAt: number;
  mode: AgentMode;
  finding: string;
  confidence: number;
  severity?: AlertLevel;
  description?: string;
  recommendation?: string;
};

const webPrefix = 'flora-live-monitoring-note-v1:';
const notesDirectory = () => new Directory(Paths.document, 'live-monitoring-notes-v1');

export function saveLiveMonitoringNote(note: LiveMonitoringNote) {
  const data = JSON.stringify(note);
  if (Platform.OS === 'web') {
    localStorage.setItem(webPrefix + note.id, data);
    return;
  }
  const directory = notesDirectory();
  directory.create({ idempotent: true, intermediates: true });
  const file = new File(directory, `${note.id}.json`);
  const pending = new File(directory, `${note.id}.tmp`);
  pending.create({ overwrite: true });
  pending.write(data);
  pending.move(file);
}

export async function readLiveMonitoringNotes(): Promise<LiveMonitoringNote[]> {
  let records: (string | null)[];
  if (Platform.OS === 'web') {
    records = Object.keys(localStorage).filter(key => key.startsWith(webPrefix)).map(key => localStorage.getItem(key));
  } else {
    const directory = notesDirectory();
    if (!directory.exists) return [];
    const files = directory.list().filter((entry): entry is File => entry instanceof File && entry.name.endsWith('.json'));
    records = await Promise.all(files.map(file => file.text()));
  }

  return records.flatMap(raw => raw ? [JSON.parse(raw) as LiveMonitoringNote] : [])
    .sort((a, b) => b.capturedAt - a.capturedAt);
}
