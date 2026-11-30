import type { ImagePickerAsset } from 'expo-image-picker';
import { Platform } from 'react-native';
import { publicApiRequest } from './api';
import type { Soil } from './farm-planner';

export type SoilPhotoAnalysis = {
  color_label: string;
  color_hex: string;
  contrast: string;
  retake_suggested: boolean;
};

export type SoilScan = {
  id: string;
  capturedAt: number;
  imageUri: string;
  analysis: SoilPhotoAnalysis;
  readings: Partial<Soil>;
};

export async function analyzeSoilPhoto(asset: ImagePickerAsset): Promise<SoilPhotoAnalysis> {
  const data = new FormData();
  if (Platform.OS === 'web') {
    const response = await fetch(asset.uri);
    if (!response.ok) throw new Error('Could not read the selected photo.');
    const blob = await response.blob();
    data.append('file', blob, asset.fileName ?? 'soil-photo.jpg');
  } else {
    data.append('file', {
      uri: asset.uri,
      name: asset.fileName ?? 'soil-photo.jpg',
      type: asset.mimeType ?? 'image/jpeg',
    } as unknown as Blob);
  }
  return publicApiRequest('/soil-scans/preview/', { method: 'POST', body: data });
}
