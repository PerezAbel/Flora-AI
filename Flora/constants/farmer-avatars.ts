export const farmerAvatarImages = {
  female: require("@/assets/images/agro/farmer-avatar-female-illustration.webp"),
  male: require("@/assets/images/agro/default-profile.webp"),
};

export type FarmerAvatar = keyof typeof farmerAvatarImages;
