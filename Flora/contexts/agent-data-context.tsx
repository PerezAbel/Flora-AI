import { createContext, ReactNode, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { runInference } from '@/services/inference';

export type AgentMode = 'crop' | 'animal';
export type AlertLevel = 'High' | 'Medium' | 'Low';

export type AlertItem = {
  id: string;
  title: string;
  level: AlertLevel;
  detail: string;
  time: string;
  color: string;
  badgeBg: string;
  badgeText: string;
  summary: string;
  scanId: string;
  zone: string;
  confidence: string;
  recommendation: string;
  nextCheck: string;
  mode: AgentMode;
};

export type ScanEntry = {
  id: string;
  mode: AgentMode;
  item: string;
  result: string;
  confidence: string;
  time: string;
  imageUri?: string;
  description?: string;
  severity?: AlertLevel | 'unassessed';
  recommendation?: string;
  treatment?: string[];
  prevention?: string[];
  alternatives?: { label: string; confidence: string; description?: string }[];
};

type AgentDataContextValue = {
  alerts: AlertItem[];
  scanHistory: ScanEntry[];
  recordCareScan: (mode: AgentMode, imageUri: string, symptoms: string) => ScanEntry;
  addUploadedSnapshot: (mode: AgentMode, imageUri?: string) => Promise<ScanEntry>;
  addQuickScan: (mode: AgentMode) => Promise<ScanEntry>;
  addLiveMonitoringUpdate: (mode: AgentMode) => Promise<ScanEntry>;
};

const seedAlerts: AlertItem[] = [
  {
    id: 'a1',
    title: 'Maize Streak Virus',
    level: 'High',
    detail: 'High risk detected in next 7 days',
    time: 'Today, 9:30 AM',
    color: '#FF4D4F',
    badgeBg: '#FFE7E8',
    badgeText: '#CC1F24',
    summary: 'High risk detected in next 7 days',
    scanId: 'SCAN-MZ-1029',
    zone: 'Block A2',
    confidence: '91%',
    recommendation: 'Start preventive spray in Block A2 and monitor nearby plants daily.',
    nextCheck: 'Re-scan after 48 hours',
    mode: 'crop',
  },
  {
    id: 'a2',
    title: 'Leaf Rust',
    level: 'Medium',
    detail: 'Medium risk detected in next 10 days',
    time: 'Yesterday, 2:15 PM',
    color: '#F5A400',
    badgeBg: '#FFF5DE',
    badgeText: '#B77700',
    summary: 'Medium risk detected in next 10 days',
    scanId: 'SCAN-WH-1014',
    zone: 'Block B1',
    confidence: '86%',
    recommendation: 'Apply fungicide in affected rows and increase field inspections this week.',
    nextCheck: 'Re-scan after 72 hours',
    mode: 'crop',
  },
  {
    id: 'a3',
    title: 'Aphid Infestation',
    level: 'Low',
    detail: 'Low risk - monitoring recommended',
    time: '2 days ago',
    color: '#18B85A',
    badgeBg: '#E8F9EF',
    badgeText: '#0B8840',
    summary: 'Low risk - monitoring recommended',
    scanId: 'SCAN-CV-0988',
    zone: 'Block C1',
    confidence: '80%',
    recommendation: 'Continue monitoring and use biological control if aphid count increases.',
    nextCheck: 'Re-scan in 5 days',
    mode: 'crop',
  },
];

// Start with an empty history so no prediction appears until the user uploads or runs a scan.
const seedHistory: ScanEntry[] = [];

const AgentDataContext = createContext<AgentDataContextValue | undefined>(undefined);

function nowLabel() {
  return 'Just now';
}

export function AgentDataProvider({ children }: { children: ReactNode }) {
  const [alerts, setAlerts] = useState<AlertItem[]>(seedAlerts);
  const [scanHistory, setScanHistory] = useState<ScanEntry[]>(seedHistory);
  const counter = useRef(2000);

  const createGeneratedScan = useCallback(async (mode: AgentMode, source: 'upload' | 'scan' | 'live', imageUri?: string): Promise<ScanEntry> => {
    const newIdNum = ++counter.current;
    const scanId = `SCAN-${mode === 'crop' ? 'CP' : 'AN'}-${newIdNum}`;

    const inference = await runInference(mode, imageUri);
    const confidencePct = `${Math.round(inference.confidence * 100)}%`;
    const historyEntry: ScanEntry = {
      id: `h-${newIdNum}`,
      mode,
      item: inference.label,
      result: inference.label,
      confidence: confidencePct,
      time: nowLabel(),
      imageUri,
      description: inference.description,
      severity: inference.severity,
      recommendation: inference.recommendation,
      treatment: inference.treatment,
      prevention: inference.prevention,
      alternatives: inference.alternatives?.map((alt) => ({
        label: alt.label,
        confidence: `${Math.round(alt.confidence * 100)}%`,
        description: alt.description,
      })),
    };
    setScanHistory((prev) => [historyEntry, ...prev]);

    const level = inference.risk;
    // Classification confidence does not measure disease severity.
    if (level && level !== 'Low') {
      const alert: AlertItem = {
        id: `alert-${newIdNum}`,
        title: inference.label,
        level,
        detail: inference.description ?? `${level} risk detected from ${source} analysis`,
        time: nowLabel(),
        color: level === 'High' ? '#FF4D4F' : '#F5A400',
        badgeBg: level === 'High' ? '#FFE7E8' : '#FFF5DE',
        badgeText: level === 'High' ? '#CC1F24' : '#B77700',
        summary: inference.description ?? `${level} risk detected from ${source} analysis`,
        scanId,
        zone: mode === 'crop' ? 'Field Zone' : 'Livestock Pen',
        confidence: confidencePct,
        recommendation:
          inference.recommendation ??
          (mode === 'crop'
            ? 'Inspect affected plants and apply recommended treatment.'
            : 'Isolate affected animals and run follow-up checks.'),
        nextCheck: mode === 'crop' ? 'Re-scan after 48 hours' : 'Re-check after 24 hours',
        mode,
      };
      setAlerts((prev) => [alert, ...prev].slice(0, 12));
    }
    return historyEntry;
  }, []);

  const value = useMemo<AgentDataContextValue>(
    () => ({
      alerts,
      scanHistory,
      recordCareScan: (mode, imageUri, symptoms) => {
        const entry: ScanEntry = {
          id: `care-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          mode,
          item: mode === 'crop' ? 'Plant care preview' : 'Animal care preview',
          result: 'General guidance only — photo not analyzed',
          confidence: 'Not assessed',
          time: nowLabel(),
          imageUri,
          description: symptoms,
        };
        setScanHistory(previous => [entry, ...previous]);
        return entry;
      },
      addUploadedSnapshot: (mode: AgentMode, imageUri?: string) => createGeneratedScan(mode, 'upload', imageUri),
      addQuickScan: (mode: AgentMode) => createGeneratedScan(mode, 'scan'),
      addLiveMonitoringUpdate: (mode: AgentMode) => createGeneratedScan(mode, 'live'),
    }),
    [alerts, scanHistory, createGeneratedScan]
  );

  return <AgentDataContext.Provider value={value}>{children}</AgentDataContext.Provider>;
}

export function useAgentData() {
  const context = useContext(AgentDataContext);
  if (!context) throw new Error('useAgentData must be used within AgentDataProvider');
  return context;
}
