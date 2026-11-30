import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';

export type SavedFarm = {
  id: string;
  name: string;
  location: string;
  latitude?: number;
  longitude?: number;
  photoUri?: string;
  serverFarmId?: string;
  createdAt: number;
};

export type FarmDraft = Pick<SavedFarm, 'name' | 'location' | 'latitude' | 'longitude' | 'serverFarmId'>;

const storageName = 'flora-saved-farms-v1';
const nativeFile = () => `${FileSystem.documentDirectory}${storageName}.json`;

async function webStorage<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>) {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(storageName, 1);
    request.onupgradeneeded = () => request.result.createObjectStore('farms', { keyPath: 'id' });
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = db.transaction('farms', mode);
      const request = run(transaction.objectStore('farms'));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

export async function readFarms(): Promise<SavedFarm[]> {
  if (Platform.OS === 'web') {
    const records = await webStorage<SavedFarm[]>('readonly', store => store.getAll());
    return records.sort((a, b) => b.createdAt - a.createdAt);
  }
  const path = nativeFile();
  if (!(await FileSystem.getInfoAsync(path)).exists) return [];
  const raw = JSON.parse(await FileSystem.readAsStringAsync(path));
  if (!Array.isArray(raw) || !raw.every(farm => farm?.id && farm.name && farm.location)) {
    throw new Error('Could not read your saved farms.');
  }
  return raw;
}

async function keepPhoto(uri: string, id: string) {
  if (Platform.OS === 'web') {
    if (uri.startsWith('data:')) return uri;
    const response = await fetch(uri);
    if (!response.ok) throw new Error('Could not read the farm photo.');
    const blob = await response.blob();
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(reader.error);
      reader.onload = () => resolve(String(reader.result));
      reader.readAsDataURL(blob);
    });
  }
  const extension = uri.split('?')[0].split('.').pop()?.toLowerCase();
  const suffix = extension && ['jpg', 'jpeg', 'png', 'webp', 'heic'].includes(extension) ? extension : 'jpg';
  const destination = `${FileSystem.documentDirectory}farm-${id}-${Date.now()}.${suffix}`;
  await FileSystem.copyAsync({ from: uri, to: destination });
  return destination;
}

export async function saveFarm(draft: FarmDraft, existing?: SavedFarm, pickedPhoto?: string): Promise<SavedFarm> {
  const createdAt = existing?.createdAt ?? Date.now();
  const id = existing?.id ?? `${createdAt}-${Math.random().toString(36).slice(2, 9)}`;
  const photoUri = pickedPhoto ? await keepPhoto(pickedPhoto, id) : existing?.photoUri;
  const farm = { ...existing, ...draft, id, createdAt, photoUri };
  try {
    if (Platform.OS === 'web') {
      await webStorage('readwrite', store => store.put(farm));
    } else {
      const current = await readFarms();
      const next = existing ? current.map(item => item.id === id ? farm : item) : [farm, ...current];
      await FileSystem.writeAsStringAsync(nativeFile(), JSON.stringify(next));
    }
  } catch (error) {
    if (Platform.OS !== 'web' && pickedPhoto && photoUri) {
      await FileSystem.deleteAsync(photoUri, { idempotent: true }).catch(() => {});
    }
    throw error;
  }
  const previousPhoto = existing?.photoUri;
  if (Platform.OS !== 'web' && pickedPhoto && previousPhoto?.startsWith(`${FileSystem.documentDirectory}farm-${id}-`)) {
    await FileSystem.deleteAsync(previousPhoto, { idempotent: true }).catch(() => {});
  }
  return farm;
}
