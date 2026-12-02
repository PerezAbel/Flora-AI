import { publicApiRequest } from './api';

export const careCategories = [
  { id: 'vet', label: 'Vets', icon: 'paw-outline', query: 'veterinarian animal hospital' },
  { id: 'hospital', label: 'Animal hospitals', icon: 'medical-outline', query: 'emergency veterinary hospital' },
  { id: 'agronomist', label: 'Agronomists', icon: 'leaf-outline', query: 'agronomist plant clinic' },
  { id: 'pathologist', label: 'Plant pathologists', icon: 'leaf-outline', query: 'plant pathologist plant clinic' },
  { id: 'pharmacy', label: 'Vet pharmacies', icon: 'bag-add-outline', query: 'veterinary pharmacy' },
  { id: 'agrovet', label: 'Agrovets', icon: 'storefront-outline', query: 'agrovet' },
] as const;

export type CareCategory = typeof careCategories[number]['id'];
export type VetListing = {
  id: string;
  name: string;
  practitioner: string;
  category: CareCategory;
  town: string;
  address: string;
  phone: string;
  services: string[];
  description: string;
  hours: string;
  fees: string;
  farmVisits: boolean;
  photoUri?: string;
  sample: boolean;
  directory?: boolean;
  position?: CarePosition;
  distanceKm?: number;
};

export const sampleVetListings: VetListing[] = [
  {
    id: 'sample-vet', name: 'Farm Veterinary Practice', practitioner: 'Veterinary team',
    category: 'vet', town: '', address: '', phone: '',
    services: ['Livestock consultations', 'Vaccination', 'Poultry care', 'Farm visits'],
    description: 'A preview of a veterinary practice and the services it might offer.',
    hours: 'Hours provided by the practice', fees: 'Ask for a quote', farmVisits: true, sample: true,
  },
  {
    id: 'sample-herd', name: 'Herd Health Veterinary Clinic', practitioner: 'Livestock veterinary team',
    category: 'vet', town: '', address: '', phone: '',
    services: ['Herd health checks', 'Calving support', 'Farm visits'],
    description: 'A preview of a veterinary clinic that supports cattle, sheep and goat farmers.',
    hours: 'By appointment', fees: 'Ask for a quote', farmVisits: true, sample: true,
  },
  {
    id: 'sample-poultry', name: 'Poultry Veterinary Office', practitioner: 'Poultry veterinary team',
    category: 'vet', town: '', address: '', phone: '',
    services: ['Flock health checks', 'Vaccination planning', 'Biosecurity advice'],
    description: 'A preview of a veterinary office focused on poultry health.',
    hours: 'By appointment', fees: 'Ask for a quote', farmVisits: false, sample: true,
  },
  {
    id: 'sample-plant', name: 'Plant Health Clinic', practitioner: 'Crop specialist',
    category: 'agronomist', town: '', address: '', phone: '',
    services: ['Plant health assessment', 'Soil sampling', 'Pest management advice'],
    description: 'A preview of an agronomist or plant diagnostic service.',
    hours: 'By appointment', fees: 'Ask for a quote', farmVisits: false, sample: true,
  },
  {
    id: 'sample-soil', name: 'Soil and Crop Advisory Office', practitioner: 'Agronomy team',
    category: 'agronomist', town: '', address: '', phone: '',
    services: ['Soil testing', 'Crop nutrition advice', 'Farm visits'],
    description: 'A preview of an office that helps farmers understand soil test results and plan crop nutrition.',
    hours: 'By appointment', fees: 'Ask for a quote', farmVisits: true, sample: true,
  },
  {
    id: 'sample-field', name: 'Field Crop Advisory Centre', practitioner: 'Field crop specialists',
    category: 'agronomist', town: '', address: '', phone: '',
    services: ['Field assessments', 'Crop rotation planning', 'Irrigation advice'],
    description: 'A preview of an agronomy office that helps farmers plan and manage field crops.',
    hours: 'By appointment', fees: 'Ask for a quote', farmVisits: true, sample: true,
  },
];

export type CarePosition = { latitude: number; longitude: number };
export type ExpertPin = CarePosition & Pick<VetListing, 'id' | 'name' | 'category' | 'sample'>;
export type ExpertMapProps = {
  center: CarePosition | null;
  pins: ExpertPin[];
  onSelect: (id: string) => void;
};

type NearbyProvider = {
  id: string;
  name: string;
  category: CareCategory;
  town: string;
  address: string;
  phone: string;
  services: unknown;
  hours: string;
  latitude: number | null;
  longitude: number | null;
  distance_km: number | null;
};

export async function findPractices(location: CarePosition | { town: string }): Promise<VetListing[]> {
  const params = new URLSearchParams();
  if ('town' in location) params.set('town', location.town);
  else {
    params.set('latitude', location.latitude.toFixed(4));
    params.set('longitude', location.longitude.toFixed(4));
    params.set('radius_km', '30');
  }
  const providers: NearbyProvider[] = await publicApiRequest('/providers/nearby/?' + params);
  return providers.map(provider => ({
    id: provider.id, name: provider.name, category: provider.category, town: provider.town,
    address: provider.address, phone: provider.phone,
    services: Array.isArray(provider.services) ? provider.services.filter((name): name is string => typeof name === 'string') : [],
    hours: provider.hours, practitioner: '', description: '', fees: '', farmVisits: false, sample: false,
    directory: true,
    position: provider.latitude != null && provider.longitude != null
      ? { latitude: provider.latitude, longitude: provider.longitude } : undefined,
    distanceKm: provider.distance_km ?? undefined,
  }));
}
