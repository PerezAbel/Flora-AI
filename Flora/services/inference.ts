import type { AgentMode, AlertLevel } from '@/contexts/agent-data-context';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { apiRequest } from './api';

export type InferenceResult = {
  label: string;
  confidence: number;
  description?: string;
  risk?: AlertLevel;
  recommendation?: string;
  treatment?: string[];
  prevention?: string[];
  alternatives?: { label: string; confidence: number; description?: string }[];
};

const expoHost = Constants.expoConfig?.hostUri?.split(':')[0];
const modelHost = Platform.OS === 'web' ? 'localhost'
  : expoHost || (Platform.OS === 'android' ? '10.0.2.2' : 'localhost');

// Scan first during development; authenticated jobs can be enabled when ready.
export const LOCAL_MODEL_URL = typeof __DEV__ !== 'undefined' && __DEV__ &&
  process.env.EXPO_PUBLIC_USE_DJANGO_SCANS !== 'true'
  ? (process.env.EXPO_PUBLIC_MODEL_URL || `http://${modelHost}:8001`).replace(/\/$/, '')
  : undefined;

function validateResult(result: InferenceResult): InferenceResult {
  if (!result || typeof result.label !== 'string' || typeof result.confidence !== 'number' ||
    !Number.isFinite(result.confidence) || result.confidence < 0 || result.confidence > 1) {
    throw new Error('The model returned an invalid result.');
  }
  return result;
}

async function runLocalModel(form: FormData): Promise<InferenceResult> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 120000);
  try {
    const response = await fetch(`${LOCAL_MODEL_URL}/predict/plant`, {
      method: 'POST', body: form, signal: controller.signal,
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(typeof data.detail === 'string' ? data.detail : `Model request failed (${response.status}).`);
    return validateResult(data);
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') throw new Error('The model took too long. Please retry.');
    if (error instanceof TypeError) throw new Error('Cannot reach the model. Check the model server address and your Wi-Fi connection.');
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

export async function runInference(mode: AgentMode, imageUri?: string): Promise<InferenceResult> {
  if (!imageUri) throw new Error('Take or upload a photo before starting analysis.');
  if (LOCAL_MODEL_URL && mode !== 'crop') throw new Error('The local model supports plant photos only. Choose Plants.');
  const form = new FormData();
  if (Platform.OS === 'web') {
    const photo = await fetch(imageUri);
    if (!photo.ok) throw new Error('Could not read the selected photo.');
    const blob = await photo.blob();
    const extension = blob.type === 'image/png' ? 'png' : blob.type === 'image/webp' ? 'webp' : 'jpg';
    form.append('file', blob, `scan.${extension}`);
  } else {
    const extension = imageUri.split('?')[0].split('.').pop()?.toLowerCase();
    const type = extension === 'png' ? 'image/png' : extension === 'webp' ? 'image/webp' : 'image/jpeg';
    form.append('file', { uri: imageUri, name: `scan.${extension || 'jpg'}`, type } as unknown as Blob);
  }
  if (LOCAL_MODEL_URL) return runLocalModel(form);
  const media = await apiRequest('/media/', { method: 'POST', body: form });
  const scan = await apiRequest('/scans/', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ kind: mode, media: media.id }),
  });
  const deadline = Date.now() + 120000;
  let job = scan;
  while (job.status === 'queued' || job.status === 'processing') {
    if (Date.now() >= deadline) throw new Error('Analysis is still pending. Check that the scan worker and model server are running.');
    await new Promise(resolve => setTimeout(resolve, 1000));
    job = await apiRequest(`/scans/${scan.id}/`);
  }
  if (job.status !== 'completed') throw new Error(job.error || 'Photo analysis failed. Please try again.');
  return validateResult(job.result);
}
