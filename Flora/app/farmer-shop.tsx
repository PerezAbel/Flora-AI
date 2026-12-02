import MarketplaceScreen from "@/components/agro/marketplace-screen";
import { Redirect, useLocalSearchParams } from "expo-router";

export default function FarmerShopScreen() {
  const { seller } = useLocalSearchParams<{ seller?: string }>();
  if (typeof seller !== "string" || !seller.trim()) return <Redirect href="/(tabs)/shop" />;

  return <MarketplaceScreen key={seller} seller={seller} />;
}
