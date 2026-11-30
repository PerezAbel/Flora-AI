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
  sample: boolean;
  directory?: boolean;
  position?: CarePosition;
  distanceKm?: number;
};

export const sampleVetListings: VetListing[] = [
  {
    id: 'sample-vet', name: 'Example Farm Veterinary Practice', practitioner: 'Example veterinary team',
    category: 'vet', town: 'Nairobi example', position: { latitude: -1.306, longitude: 36.799 }, address: '', phone: '',
    services: ['Livestock consultations', 'Vaccination', 'Poultry care', 'Farm visits'],
    description: 'An example of how a veterinary practice and its services appear to farmers.',
    hours: 'Hours provided by the practice', fees: 'Ask for a quote', farmVisits: true, sample: true,
  },
  {
    id: 'sample-plant', name: 'Example Plant Health Clinic', practitioner: 'Example crop specialist',
    category: 'agronomist', town: 'Nairobi example', position: { latitude: -1.263, longitude: 36.826 }, address: '', phone: '',
    services: ['Plant health assessment', 'Soil sampling', 'Pest management advice'],
    description: 'An example listing for an agronomist or plant diagnostic service.',
    hours: 'By appointment', fees: 'Ask for a quote', farmVisits: false, sample: true,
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
