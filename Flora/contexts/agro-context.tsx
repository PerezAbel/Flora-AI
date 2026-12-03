import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type PropsWithChildren,
} from "react";
import { Platform, type ImageSourcePropType } from "react-native";
import * as FileSystem from "expo-file-system/legacy";
import type { SoilScan } from "@/services/soil-scan";
import type { VetListing } from '@/services/vet-directory';
import type { FarmerAvatar } from "@/constants/farmer-avatars";
import { onboardingRoles, type OnboardingRole } from "@/constants/onboarding-roles";
import { clearSession } from "@/services/api";

export type Post = {
  id: string;
  name: string;
  handle: string;
  avatar: number;
  image?: string;
  text: string;
  tag: string;
  likes: number;
  vote?: -1 | 0 | 1;
  title?: string;
  comments: string[];
  videoUri?: string;
};
export const communityTopics = ["All Posts", "Saved", "Crop Issues", "Animal Health", "Market"] as const;
type CommunityTopic = (typeof communityTopics)[number];
type LocalAccount = { name: string; email: string; role: OnboardingRole };
type LocalPreferences = { defaultFeedTopic: CommunityTopic; notifications: boolean[]; profileAvatar: FarmerAvatar; account?: LocalAccount };
const preferenceDefaults: LocalPreferences = {
  defaultFeedTopic: "All Posts",
  notifications: [true, true, false, true],
  profileAvatar: "male",
};
export type FarmVideo = {
  id: string;
  source: string | number;
  author: string;
  handle: string;
  avatar: number;
  caption: string;
  likes: number;
  liked?: boolean;
  comments: string[];
  sample?: boolean;
};
const initialVideos: FarmVideo[] = [
  {
    id: "sample-flowers",
    source: require("@/assets/images/agro/flower-short.mp4"),
    author: "AGRO AI",
    handle: "@agro_ai",
    avatar: 47,
    caption:
      "Small moments in the garden. Share what’s growing on your farm. #FarmLife #InBloom",
    likes: 0,
    comments: [],
    sample: true,
  },
];
export const productCategories = [
  "Vegetables", "Cereals", "Dairy", "Livestock", "Seeds",
  "Fertilizers", "Pesticides", "Equipment", "Produce",
] as const;

export type Product = {
  id: string;
  name: string;
  seller: string;
  price: number;
  category: string;
  photo: string | ImageSourcePropType;
  badge: string;
  imageUri?: string;
  stock?: number;
  sold?: number;
};
export const photos = {
  farm: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=1000&q=85&fit=crop",
  maize:
    "https://images.unsplash.com/photo-1601593768799-93e8ab7e5a96?w=900&q=85&fit=crop",
  seeds:
    "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=600&q=85&fit=crop",
  vegetables:
    "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=900&q=85&fit=crop",
  tools:
    "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=600&q=85&fit=crop",
  livestock:
    "https://images.unsplash.com/photo-1516467508483-a7212febe31a?w=900&q=85&fit=crop",
};
export const avatar = (id: number) => `https://i.pravatar.cc/100?img=${id}`;
const initialPosts: Post[] = [
  { id: "p1", name: "Samuel Oduya", handle: "Kakamega · 35m ago", avatar: 12, image: photos.maize, title: "What is causing yellow stripes on my maize?", text: "My maize leaves have yellow stripes — could this be Maize Streak Virus? The symptoms appeared 3 days ago after heavy rain.", tag: "Crop Issues", likes: 24, comments: [] },
  { id: "p2", name: "Agnes Mutua", handle: "Machakos · 2h ago", avatar: 47, title: "A goat has stopped eating", text: "My goat has been off-feed for 2 days, slightly bloated on left side. Has anyone experienced this? Looking for a local vet.", tag: "Animal Health", likes: 8, comments: [] },
];
const sampleCatalog: Record<(typeof productCategories)[number], {
  seller: string;
  photo: Product["photo"];
  listings: [name: string, price: number][];
}> = {
  Vegetables: {
    seller: "Nakuru Garden Shop · Nakuru",
    photo: photos.vegetables,
    listings: [
      ["Sukuma Wiki", 40],
      ["Fresh Spinach", 50],
      ["Red Onions", 110],
      ["Green Cabbage", 70],
      ["Carrots", 90],
      ["Green Peppers", 120],
      ["Cucumbers", 75],
      ["Garden Peas", 150],
    ],
  },
  Cereals: {
    seller: "Rift Valley Grain Store · Eldoret",
    photo: photos.maize,
    listings: [
      ["White Sorghum", 85],
      ["Finger Millet", 135],
      ["Pearl Millet", 105],
      ["Whole Wheat", 95],
      ["Barley Grain", 120],
      ["Pishori Rice", 220],
      ["Brown Rice", 180],
      ["Rolled Oats", 250],
      ["Yellow Maize", 65],
    ],
  },
  Dairy: {
    seller: "Kiambu Dairy Shop · Kiambu",
    photo: require("@/assets/images/agro/marketplace-milk.webp"),
    listings: [
      ["Pasteurized Whole Milk", 90],
      ["Low-Fat Milk", 95],
      ["Plain Yoghurt", 140],
      ["Vanilla Yoghurt", 155],
      ["Mala", 120],
      ["Unsalted Butter", 290],
      ["Cultured Buttermilk", 130],
      ["Fresh Cream", 190],
      ["Cheddar Cheese", 360],
    ],
  },
  Livestock: {
    seller: "Pasture Farm Shop · Kajiado",
    photo: photos.livestock,
    listings: [
      ["Dairy Goat", 14500],
      ["Galla Goat", 12000],
      ["Red Maasai Sheep", 10500],
      ["Dorper Lamb", 13500],
      ["Kienyeji Hen", 850],
      ["Kienyeji Rooster", 1100],
      ["Layer Pullet", 700],
      ["Muscovy Duck", 1600],
      ["Rabbit", 1800],
      ["Friesian Calf", 24000],
    ],
  },
  Seeds: {
    seller: "Meru Seed Shop · Meru",
    photo: photos.seeds,
    listings: [
      ["Maize Seeds", 480],
      ["Tomato Seeds", 320],
      ["Kale Seeds", 90],
      ["Spinach Seeds", 100],
      ["Red Onion Seeds", 260],
      ["Cabbage Seeds", 190],
      ["Carrot Seeds", 150],
      ["Pumpkin Seeds", 160],
      ["French Bean Seeds", 270],
      ["Coriander Seeds", 110],
    ],
  },
  Fertilizers: {
    seller: "Green Acres Farm Supply · Nyeri",
    photo: photos.farm,
    listings: [
      ["Organic Compost", 350],
      ["Worm Castings", 490],
      ["Poultry Manure Pellets", 550],
      ["Bone Meal", 430],
      ["Rock Phosphate", 520],
      ["Liquid Seaweed Fertilizer", 750],
      ["NPK Planting Fertilizer", 880],
      ["CAN Top-Dressing Fertilizer", 700],
      ["DAP Planting Fertilizer", 950],
      ["Potassium Sulphate Fertilizer", 870],
    ],
  },
  Pesticides: {
    seller: "Orchard Crop Care · Machakos",
    photo: photos.vegetables,
    listings: [
      ["Neem Oil Spray", 550],
      ["Insecticidal Soap", 490],
      ["Copper Fungicide", 680],
      ["Sulphur Fungicide", 580],
      ["Yellow Sticky Traps", 320],
      ["Blue Sticky Traps", 370],
      ["Fruit Fly Lure", 450],
      ["Fall Armyworm Monitoring Trap", 560],
      ["Insect Exclusion Netting", 1100],
      ["Orchard Fruit Protection Bags", 410],
    ],
  },
  Equipment: {
    seller: "Field Tools Shop · Thika",
    photo: photos.tools,
    listings: [
      ["Hand Hoe", 790],
      ["Pruning Shears", 850],
      ["Garden Trowel", 380],
      ["Watering Can", 640],
      ["Seedling Tray", 270],
      ["Knapsack Sprayer", 2850],
      ["Drip Irrigation Kit", 3100],
      ["Garden Fork", 990],
      ["Harvest Crate", 760],
      ["Soil Moisture Meter", 1450],
    ],
  },
  Produce: {
    seller: "Orchard Harvest Shop · Murang’a",
    photo: photos.farm,
    listings: [
      ["Hass Avocados", 150],
      ["Kent Mangoes", 160],
      ["Sweet Bananas", 95],
      ["Purple Passion Fruit", 180],
      ["Fresh Pineapple", 145],
      ["Watermelon", 230],
      ["Tree Tomatoes", 130],
      ["Sweet Potatoes", 110],
      ["Arrowroots", 125],
      ["Fresh Cassava", 90],
    ],
  },
};

const initialProducts: Product[] = [
  { id: "1", name: "Fresh Tomatoes", seller: "John Mwangi · Nakuru", price: 80, category: "Vegetables", photo: require("@/assets/images/agro/marketplace-tomatoes.webp"), badge: "Vegetables" },
  { id: "2", name: "Grade A Maize", seller: "Mary Wanjiku · Eldoret", price: 45, category: "Cereals", photo: photos.maize, badge: "Cereals" },
  { id: "3", name: "Fresh Milk (Raw)", seller: "Peter Njoroge · Kiambu", price: 60, category: "Dairy", photo: require("@/assets/images/agro/marketplace-milk.webp"), badge: "Dairy" },
  { id: "4", name: "French Beans", seller: "Grace Achieng · Meru", price: 120, category: "Vegetables", photo: require("@/assets/images/agro/marketplace-beans.webp"), badge: "Vegetables" },
  ...productCategories.flatMap(category => {
    const { seller, photo, listings } = sampleCatalog[category];
    return listings.map(([name, price]) => ({
      id: `sample-${category.toLowerCase()}-${name.toLowerCase().replaceAll(" ", "-")}`,
      name,
      seller,
      price,
      category,
      photo,
      badge: category,
    }));
  }),
];

const savedPostsKey = "flora-saved-posts-v1";
const preferencesKey = "flora-preferences-v1";

async function readLocal(key: string) {
  if (Platform.OS === "web") return localStorage.getItem(key);
  const path = `${FileSystem.documentDirectory ?? ""}${key}.json`;
  return (await FileSystem.getInfoAsync(path)).exists ? FileSystem.readAsStringAsync(path) : null;
}

async function writeLocal(key: string, value: unknown) {
  const data = JSON.stringify(value);
  if (Platform.OS === "web") localStorage.setItem(key, data);
  else await FileSystem.writeAsStringAsync(`${FileSystem.documentDirectory ?? ""}${key}.json`, data);
}

async function readSavedPosts(): Promise<string[]> {
  const raw = await readLocal(savedPostsKey);
  const data: unknown = raw ? JSON.parse(raw) : [];
  return Array.isArray(data) ? data.filter(id => typeof id === "string") : [];
}

async function readPreferences(): Promise<LocalPreferences> {
  const raw = await readLocal(preferencesKey);
  const stored = (raw ? JSON.parse(raw) : null) as Partial<LocalPreferences> | null;
  const account = stored?.account;
  return {
    defaultFeedTopic: communityTopics.find(topic => topic === stored?.defaultFeedTopic) ?? preferenceDefaults.defaultFeedTopic,
    notifications: preferenceDefaults.notifications.map((value, i) =>
      typeof stored?.notifications?.[i] === "boolean" ? stored.notifications[i] : value),
    profileAvatar: stored?.profileAvatar === "female" || stored?.profileAvatar === "male" ? stored.profileAvatar : preferenceDefaults.profileAvatar,
    account: account && typeof account.name === "string" && account.name.trim() && typeof account.email === "string" &&
      onboardingRoles.some(role => role.id === account.role) ? account : undefined,
  };
}

function accountProfile(name: string) {
  const handle = name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "_").replace(/^_+|_+$/g, "");
  return { name, handle: `@${handle || "flora_user"}`, location: "", description: "" };
}

const sampleProfile = {
  name: "Wisdom Mwamburi",
  handle: "@wisdom_mwamburi",
  location: "Kumasi, Ghana",
  description: "3rd generation farmer | Maize & Cassava specialist | Using tech to grow smarter",
};

function useAgroState() {
  const [soilScans, setSoilScans] = useState<SoilScan[]>([]);
  const [vetListings, setVetListings] = useState<VetListing[]>([]);
  const [posts, setPosts] = useState(initialPosts);
  const [videos, setVideos] = useState<FarmVideo[]>(initialVideos);
  const [products, setProducts] = useState(initialProducts);
  const [shopPhotoUri, setShopPhotoUri] = useState<string>();
  const [savedPostIds, setSavedPostIds] = useState<string[]>();
  const pendingSave = useRef(Promise.resolve());
  const [cart, setCart] = useState<Record<string, number>>({});
  const [profile, setProfile] = useState(sampleProfile);
  const [demo, setDemo] = useState<{ profile: typeof sampleProfile; avatar: FarmerAvatar }>();
  const [preferences, setPreferences] = useState<Partial<LocalPreferences>>({});
  const [preferencesReady, setPreferencesReady] = useState(false);
  const pendingPreferences = useRef(Promise.resolve());

  useEffect(() => {
    let mounted = true;
    void readSavedPosts().catch(() => []).then(ids => {
      if (mounted) setSavedPostIds(ids);
    });
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (!savedPostIds) return;
    pendingSave.current = pendingSave.current.then(() => writeLocal(savedPostsKey, savedPostIds)).catch(() => {});
  }, [savedPostIds]);

  useEffect(() => {
    let active = true;
    void readPreferences().catch(() => preferenceDefaults).then(stored => {
      if (!active) return;
      setPreferences(current => ({ ...stored, ...current }));
      if (stored.account) setProfile(accountProfile(stored.account.name));
      setPreferencesReady(true);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!preferencesReady) return;
    pendingPreferences.current = pendingPreferences.current.then(() => writeLocal(preferencesKey, preferences)).catch(() => {});
  }, [preferences, preferencesReady]);

  function setNotifications(update: (current: boolean[]) => boolean[]) {
    setPreferences(current => ({ ...current, notifications: update(current.notifications ?? preferenceDefaults.notifications) }));
  }

  function setDefaultFeedTopic(topic: CommunityTopic) {
    setPreferences(current => ({ ...current, defaultFeedTopic: topic }));
  }

  function setProfileAvatar(profileAvatar: FarmerAvatar) {
    if (demo) {
      setDemo(current => current && ({ ...current, avatar: profileAvatar }));
      return;
    }
    setPreferences(current => ({ ...current, profileAvatar }));
  }

  function setActiveProfile(next: typeof sampleProfile) {
    if (demo) setDemo(current => current && ({ ...current, profile: next }));
    else setProfile(next);
  }

  function startDemoSession() {
    clearSession();
    setDemo({
      profile: { ...sampleProfile, name: "Flora Demo", handle: "@flora_demo", description: "Sample farm profile" },
      avatar: preferenceDefaults.profileAvatar,
    });
  }

  function endDemoSession() {
    setDemo(undefined);
  }

  async function createLocalAccount(account: LocalAccount, profileAvatar: FarmerAvatar) {
    if (!preferencesReady) throw new Error("Profile settings are still loading.");
    const next = { ...preferenceDefaults, ...preferences, account, profileAvatar };
    const operation = pendingPreferences.current.then(() => writeLocal(preferencesKey, next));
    pendingPreferences.current = operation.catch(() => {});
    await operation;
    setPreferences(current => ({ ...current, account, profileAvatar }));
    setProfile(accountProfile(account.name));
    endDemoSession();
  }

  function toggleSavedPost(id: string) {
    setSavedPostIds(ids => ids?.includes(id) ? ids.filter(savedId => savedId !== id) : ids && [...ids, id]);
  }

  return {
    soilScans,
    setSoilScans,
    vetListings,
    setVetListings,
    posts,
    setPosts,
    videos,
    setVideos,
    products,
    setProducts,
    shopPhotoUri,
    setShopPhotoUri,
    savedPostIds,
    toggleSavedPost,
    cart,
    setCart,
    profile: demo?.profile ?? profile,
    setProfile: setActiveProfile,
    localAccount: preferences.account,
    preferencesReady,
    createLocalAccount,
    profileAvatar: demo?.avatar ?? preferences.profileAvatar ?? preferenceDefaults.profileAvatar,
    setProfileAvatar,
    startDemoSession,
    endDemoSession,
    notifications: preferences.notifications ?? preferenceDefaults.notifications,
    setNotifications,
    defaultFeedTopic: preferences.defaultFeedTopic ?? preferenceDefaults.defaultFeedTopic,
    setDefaultFeedTopic,
  };
}
const Context = createContext<ReturnType<typeof useAgroState> | null>(null);
export function AgroProvider({ children }: PropsWithChildren) {
  const value = useAgroState();
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useAgro() {
  const value = useContext(Context);
  if (!value) throw new Error("AgroProvider is required");
  return value;
}

const bundledPhotos: Record<string, number> = {
  [photos.farm]: require("@/assets/images/agro/farm.jpg"),
  [photos.maize]: require("@/assets/images/agro/maize.jpg"),
  [photos.tools]: require("@/assets/images/agro/tools.jpg"),
  [photos.seeds]: require("@/assets/images/agro/tools.jpg"),
  [photos.livestock]: require("@/assets/images/agro/livestock.jpg"),
  [photos.vegetables]: require("@/assets/images/agro/vegetables.jpg"),
  [avatar(12)]: require("@/assets/images/agro/avatar-12.jpg"),
  [avatar(47)]: require("@/assets/images/agro/avatar-47.jpg"),
  [avatar(11)]: require("@/assets/images/agro/avatar-11.jpg"),
  [avatar(44)]: require("@/assets/images/agro/avatar-44.jpg"),
  [avatar(13)]: require("@/assets/images/agro/avatar-13.jpg"),
};
export function imageSource(source: string | ImageSourcePropType): ImageSourcePropType {
  return typeof source === "string" ? bundledPhotos[source] ?? { uri: source } : source;
}
