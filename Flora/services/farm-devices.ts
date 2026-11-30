import { API_URL, apiRequest } from './api';
import type { SavedFarm } from './saved-farms';

export type FarmReading = { id: string; metric: string; value: number; unit: string; recorded_at: string };
export type DeviceCard = {
  id: string; name: string; kind: string; farm: string; connected: boolean;
  last_seen: string | null; battery: number | null; transport: string;
};
export type DeviceDetails = Omit<DeviceCard, 'connected' | 'battery'> & { token_hash?: string; enabled: boolean };
export type AccountFarm = { id: string; name: string; location: string };
export type FarmIntelligence = {
  farm_records: AccountFarm[];
  devices: DeviceCard[];
  metrics: Record<string, (Omit<FarmReading, 'id' | 'metric'> & { stale: boolean }) | null>;
  trend_end?: string;
  trends: { day: string; metric: string; value: number }[];
};
export const metricLabels: Record<string, string> = {
  health: 'Field health', soil_moisture: 'Soil moisture', temperature: 'Temperature',
  humidity: 'Humidity', rainfall: 'Rainfall', battery: 'Battery',
  soil_ph: 'Soil pH', soil_ec: 'Soil electrical conductivity', livestock_weight: 'Livestock weight',
  grain_moisture: 'Grain moisture', water_flow: 'Water flow',
};

export function jsonBody(data: object): RequestInit {
  return { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) };
}

export async function loadFarmIntelligence(farmId?: string): Promise<FarmIntelligence> {
  return apiRequest('/farm-intelligence/' + (farmId ? `?farm=${encodeURIComponent(farmId)}` : ''));
}

export async function createAccountFarm(local: SavedFarm): Promise<AccountFarm> {
  return apiRequest('/farms/', jsonBody({
    name: local.name,
    location: local.location,
    latitude: local.latitude,
    longitude: local.longitude,
  }));
}

export type DeviceConnection =
  | { transport: 'http' }
  | { transport: 'bluetooth'; service_uuid: string; characteristic_uuid: string };

export async function registerDevice(farm: string, name: string, kind: string, connection: DeviceConnection): Promise<DeviceDetails> {
  return apiRequest('/devices/', jsonBody({ farm, name, kind, ...connection }));
}

export async function readDevice(id: string): Promise<{ device: DeviceDetails; readings: FarmReading[] }> {
  const path = '/devices/' + encodeURIComponent(id) + '/';
  const [device, readings] = await Promise.all([apiRequest(path), apiRequest(path + 'readings/')]);
  return { device, readings: readings.results };
}

export async function issueConnectionToken(id: string): Promise<string> {
  const response = await apiRequest('/devices/' + encodeURIComponent(id) + '/rotate-token/', jsonBody({}));
  return response.token;
}

export const telemetryUrl = (id: string) => `${API_URL}/telemetry/${encodeURIComponent(id)}/`;
export const bluetoothSetupUrl = API_URL.replace(/\/api\/v1$/, '') + '/portal/plugins/#connect-device';
