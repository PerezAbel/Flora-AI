import type { ScanEntry } from '@/contexts/agent-data-context';
import { careGuidance, type CareMode } from './care-guidance';

export function scanCareDetails(mode: CareMode, scan?: ScanEntry) {
  const guidance = careGuidance[mode];
  const severity = scan?.severity;
  return {
    guidance,
    severity: severity === 'Low' || severity === 'Medium' || severity === 'High' ? severity : 'Unassessed',
    steps: guidance.steps,
    suggestions: [scan?.recommendation, ...(scan?.treatment ?? []), guidance.medicines]
      .filter((step): step is string => !!step?.trim()),
    prevention: scan?.prevention ?? [],
  };
}

export function scanChatText(scan: ScanEntry) {
  const care = scanCareDetails(scan.mode, scan);
  const bullets = (items: string[]) => items.map(item => `• ${item}`).join('\n');
  const sections = [
    `${scan.confidence === 'Not assessed' ? 'Findings' : 'Model findings'}\n${scan.result}`,
    scan.description,
    scan.confidence !== 'Not assessed' ? `Model confidence: ${scan.confidence}` : undefined,
    `Severity: ${care.severity}`,
    scan.alternatives?.length ? `Top predictions\n${scan.alternatives.map(item => `• ${item.label}: ${item.confidence}`).join('\n')}` : undefined,
    `When to act\n${care.guidance.urgency}`,
    `Actions to take\n${bullets(care.steps)}`,
    `Recommendations\n${bullets(care.suggestions)}`,
    `Treatment duration and follow-up\n${care.guidance.timing}`,
    care.prevention.length ? `Prevention\n${bullets(care.prevention)}` : undefined,
  ];
  return sections.filter(Boolean).join('\n\n');
}
