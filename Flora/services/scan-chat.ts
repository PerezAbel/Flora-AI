import type { ScanEntry } from '@/contexts/agent-data-context';
import { buildCareReply } from './care-guidance';

export function scanChatText(scan: ScanEntry) {
  const sections = [
    'Model classification — not a confirmed diagnosis.',
    scan.result,
    scan.description,
    scan.confidence !== 'Not assessed' ? `Model confidence: ${scan.confidence}` : undefined,
    scan.alternatives?.length ? `Top predictions\n${scan.alternatives.map(item => `• ${item.label}: ${item.confidence}`).join('\n')}` : undefined,
    scan.treatment?.length ? `Care guidance\n${scan.treatment.map(step => `• ${step}`).join('\n')}` : undefined,
    scan.prevention?.length ? `Prevention\n${scan.prevention.map(step => `• ${step}`).join('\n')}` : undefined,
    !scan.treatment?.length ? buildCareReply(scan.mode) : undefined,
  ];
  return sections.filter(Boolean).join('\n\n');
}
