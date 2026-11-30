import { apiRequest, publicApiRequest } from './api';

export const crops = [
  ['maize', 'Maize'], ['beans', 'Common beans'], ['sorghum', 'Sorghum'],
  ['cassava', 'Cassava'], ['sweet_potato', 'Sweet potato'],
] as const;
export const stages = ['Emergence', 'Flowering', 'Filling / bulking', 'Maturity'] as const;
export const sampleSoil = { ph: '6.2', texture: 'loam', drainage: 'good', nutrients: 'adequate',
  moisture: '21', moisture_target: '28', irrigated: false };
export const emptySoil = { ph: '', texture: '', drainage: '', nutrients: '',
  moisture: '', moisture_target: '', irrigated: false };
export const soilChoices = {
  texture: ['loam', 'sandy', 'clay', 'silt'],
  drainage: ['good', 'poor'],
  nutrients: ['adequate', 'low'],
};
export type Soil = typeof emptySoil;
type Forecast = { date: string; rain: number | null; chance: number | null; humidity: number | null; wind: number | null };
type Hour = Forecast & { temperature: number | null };
type Day = Forecast & { low: number | null; high: number | null };
export type Farm = { id: string; name: string; latitude: string | number | null; longitude: string | number | null };
export const emptyBudget = { yield_low: '', yield_high: '', price: '', cost: '' };

export type Plan = {
  sample: boolean;
  farm: string | null;
  timezone: string | null;
  elevation: number | null;
  current: Partial<Hour>;
  daily: Day[];
  hourly: Hour[];
  sensors: Record<string, { value: number; unit: string; recorded_at: string; stale: boolean }>;
  history: { date: string; rain: number; temperature: number }[];
  seasonal: { date: string; rain_anomaly: number | null; temperature_anomaly: number | null; probabilities: { drier: number; near: number; wetter: number } | null }[];
  crops: { id: string; name: string; score: number | null; matches: string[]; flags: string[] }[];
  windows: { planting: string[]; harvest: string[]; application: string[]; soil_note: string;
    deficit: number | null; alerts: { id: string; date: string; title: string; body: string }[] };
  harvest: { method: string; start: string; end: string; stages: { name: string; date: string }[];
    weather_days: number; normal_days: number; coverage_gap: boolean; dry_dates: string[] };
  budgets: { crop: string; yield_low: number; yield_high: number; profit_low: number; profit_high: number }[];
  answer: string | null;
  saved_alerts: number | null;
};

export async function getFarms(): Promise<Farm[]> {
  const response = await apiRequest('/farm-intelligence/');
  return response.farm_records.filter((farm: Farm) => farm.latitude != null && farm.longitude != null);
}

export async function getPlan(data: Record<string, unknown>): Promise<Plan> {
  return publicApiRequest('/farm-planner/', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
  });
}

export function readSoilReport(text: string): Partial<Soil> {
  let value: unknown;
  try { value = JSON.parse(text); } catch { throw new Error('Enter valid JSON for the soil report.'); }
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Enter a JSON object with soil values.');
  }
  const input = value as Record<string, unknown>;
  const soil: Partial<Soil> = {};
  for (const [name, maximum] of [['ph', 14], ['moisture', 100], ['moisture_target', 100]] as const) {
    if (!(name in input)) continue;
    const field = input[name];
    if (typeof field !== 'number' || !Number.isFinite(field) || field < 0 || field > maximum) {
      throw new Error(`Check the value for ${name.replace('_', ' ')}.`);
    }
    soil[name] = String(field);
  }
  for (const key of ['texture', 'drainage', 'nutrients'] as const) {
    if (!(key in input)) continue;
    const field = input[key];
    if (typeof field !== 'string' || !soilChoices[key].includes(field)) {
      throw new Error(`Choose a supported ${key} value.`);
    }
    soil[key] = field;
  }
  if ('irrigated' in input) {
    if (typeof input.irrigated !== 'boolean') throw new Error('Use true or false for irrigated.');
    soil.irrigated = input.irrigated;
  }
  if (!Object.keys(soil).length) throw new Error('Include at least one supported soil value.');
  return soil;
}
