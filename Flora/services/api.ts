import Constants from 'expo-constants';
import { Platform } from 'react-native';

const devHost = Constants.expoConfig?.hostUri?.split(':')[0];
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ||
  `http://${Platform.OS === 'web' ? 'localhost' : devHost || (Platform.OS === 'android' ? '10.0.2.2' : 'localhost')}:8000/api/v1`).replace(/\/$/, '');

// Session credentials stay in memory. Restarting the app requires signing in.
let accessToken: string | undefined;
let refreshToken: string | undefined;
let refreshing: Promise<void> | undefined;

export function hasSession() {
  return Boolean(accessToken);
}

export function clearSession() {
  accessToken = undefined;
  refreshToken = undefined;
}

async function request(path: string, init: RequestInit = {}, token?: string) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);
  const cancel = () => controller.abort();
  init.signal?.addEventListener('abort', cancel, { once: true });
  if (init.signal?.aborted) cancel();
  try {
    const headers = new Headers(init.headers);
    if (token) headers.set('Authorization', `Bearer ${token}`);
    return await fetch(`${API_URL}${path}`, { ...init, headers, signal: controller.signal });
  } catch (error) {
    if (init.signal?.aborted) throw error;
    if (error instanceof Error && error.name === 'AbortError') throw new Error('The server took too long to respond. Please try again.');
    throw new Error('Cannot reach Flora. Check the API address and your connection.');
  } finally {
    clearTimeout(timeout);
    init.signal?.removeEventListener('abort', cancel);
  }
}

function errorMessages(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  return value && typeof value === 'object' ? Object.values(value).flatMap(errorMessages) : [];
}

async function responseData(response: Response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = typeof data.detail === 'string' ? data.detail : errorMessages(data).join(' ');
    throw new Error(message || `Flora request failed (${response.status}).`);
  }
  return data;
}

export async function signIn(email: string, password: string) {
  const data = await responseData(await request('/auth/login/', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
  }));
  if (typeof data.access !== 'string' || typeof data.refresh !== 'string') throw new Error('Invalid sign-in response.');
  accessToken = data.access;
  refreshToken = data.refresh;
}

async function refreshSession() {
  const currentRefresh = refreshToken;
  if (!currentRefresh) throw new Error('Please sign in to analyze photos.');
  try {
    const data = await responseData(await request('/auth/refresh/', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh: currentRefresh }),
    }));
    // A sign-out or a newer login must not be overwritten by an older refresh.
    if (refreshToken !== currentRefresh) throw new Error('Your session changed. Please try again.');
    if (typeof data.access !== 'string') throw new Error('Invalid session response.');
    accessToken = data.access;
    if (typeof data.refresh === 'string') refreshToken = data.refresh;
  } catch (error) {
    if (refreshToken === currentRefresh) clearSession();
    throw error;
  }
}

export async function publicApiRequest(path: string, init: RequestInit = {}) {
  if (accessToken) return apiRequest(path, init);
  return responseData(await request(path, init));
}

export async function apiRequest(path: string, init: RequestInit = {}) {
  if (!accessToken) throw new Error('Please sign in to analyze photos.');
  let response = await request(path, init, accessToken);
  if (response.status === 401 && !init.signal?.aborted) {
    if (!refreshing) refreshing = refreshSession().finally(() => { refreshing = undefined; });
    await refreshing;
    response = await request(path, init, accessToken);
  }
  return responseData(response);
}
