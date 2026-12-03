export const onboardingRoles = [
  { id: 'veterinarian', label: 'Veterinarian' },
  { id: 'agronomist', label: 'Agronomist' },
  { id: 'farmer', label: 'Farmer' },
  { id: 'hybrid', label: 'Hybrid' },
] as const;

export type OnboardingRole = (typeof onboardingRoles)[number]['id'];
