import MarketplaceCarousel from "@/components/agro/marketplace-carousel";
import { FloraLogo } from "@/components/flora-logo";
import {
  Button,
  C,
  Card,
  Icon,
  IconButton,
  Page,
  Pill,
  Sheet,
  Text,
  s,
} from "@/components/agro/ui";
import { imageSource, productCategories, useAgro, type Product } from "@/contexts/agro-context";
import { router } from "expo-router";
import { useState } from "react";
import {
  Image,
  ImageBackground,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import { useTheme } from "@/contexts/theme-context";

const categories = ["All", ...productCategories];

export default function MarketplaceScreen() {
  const { colors } = useTheme();
  const { products, cart, setCart } = useAgro();
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [showCart, setShowCart] = useState(false);
  const [detail, setDetail] = useState<Product>();

  const visible = products.filter(
    (p) =>
      (category === "All" || p.category === category) &&
      `${p.name} ${p.seller}`.toLowerCase().includes(query.toLowerCase()),
  );
  const featuredSellers = new Set<string>();
  const distinctListings = visible.filter(product => {
    if (featuredSellers.has(product.seller)) return false;
    featuredSellers.add(product.seller);
    return true;
  });
  const featured = (distinctListings.length > 1 ? distinctListings : visible).slice(0, 6);
  const total = products.reduce(
    (sum, p) => sum + p.price * (cart[p.id] ?? 0),
    0,
  );
  const count = Object.values(cart).reduce((a, b) => a + b, 0);
  const add = (p: Product) =>
    setCart((old) => ({ ...old, [p.id]: (old[p.id] ?? 0) + 1 }));

  const renderProduct = (p: Product) => (
    <View key={p.id} style={[styles.product, { backgroundColor: colors.card, borderColor: colors.line }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`View ${p.name}`}
        onPress={() => setDetail(p)}
      >
        <Image
          source={
            p.imageUri ? { uri: p.imageUri } : imageSource(p.photo)
          }
          style={styles.productImage}
        />
        <Text style={[styles.productBadge, { backgroundColor: colors.raised, color: colors.mint }]}>{p.category}</Text>
        <View style={{ padding: 12, gap: 4 }}>
          <Text
            style={[
              s.text,
              { fontWeight: "700", fontSize: 13, lineHeight: 18 },
            ]}
          >
            {p.name}
          </Text>
          <Text style={[s.small, { fontSize: 10 }]}>{p.seller}</Text>
          <Text style={{ color: colors.orange, fontSize: 10 }}>
            ★ 4.8
          </Text>
        </View>
      </Pressable>
      <View
        style={[
          s.between,
          { paddingHorizontal: 12, paddingBottom: 10 },
        ]}
      >
        <Text
          style={{ color: colors.mint, fontSize: 12, fontWeight: "600" }}
        >
          KES {p.price.toFixed(2)}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Add ${p.name} to cart`}
          onPress={() => add(p)}
          style={[styles.add, { backgroundColor: colors.raised }]}
        >
          <Icon name="add" size={18} />
        </Pressable>
      </View>
    </View>
  );

  return (
    <Page>
      <ImageBackground
        source={require("@/assets/images/agro/marketplace-welcome.webp")}
        style={styles.welcome}
        imageStyle={styles.welcomePhoto}
      >
        <View style={styles.welcomeOverlay}>
          <View style={styles.welcomeLogo}><FloraLogo height={30} /></View>
          <Text accessibilityRole="header" style={styles.welcomeTitle}>Welcome to Flora Marketplace</Text>
        </View>
      </ImageBackground>
      <View style={s.between}><Text style={s.sectionTitle}>Shopping cart</Text><Pressable accessibilityRole="button" accessibilityLabel={`Cart, ${count} items`} onPress={() => setShowCart(true)} style={styles.cart}><Icon name="cart-outline" size={20} /><Text style={s.small}>{count || ""}</Text></Pressable></View>
      <View style={{ flexDirection: "row", gap: 8 }}><View style={[styles.search, { flex: 1 }, { backgroundColor: colors.card, borderColor: colors.line }]}>
        <Icon name="search" size={18} color={colors.muted} />
        <TextInput
          accessibilityLabel="Search products"
          placeholder="Search produce..."
          placeholderTextColor={colors.muted}
          value={query}
          onChangeText={setQuery}
          style={{
            flex: 1,
            color: colors.text,
            fontSize: 13,
            paddingVertical: 14,
          }}
        />
      </View><Pressable accessibilityRole="button" accessibilityLabel="Filter produce" onPress={() => setShowFilters(true)} style={{ backgroundColor: colors.mint, borderRadius: 12, width: 40, alignItems: "center", justifyContent: "center" }}><Icon name="filter-outline" color="#FFFFFF" size={20} /></Pressable></View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8 }}
      >
        {categories.map((c) => (
          <Pill
            key={c}
            text={c}
            active={category === c}
            onPress={() => setCategory(c)}
          />
        ))}
      </ScrollView>
      <View style={styles.grid}>{visible.slice(0, 2).map(renderProduct)}</View>
      {visible.length >= 2 && (
        <MarketplaceCarousel
          key={featured.map(product => product.id).join(",")}
          products={featured}
          onSelect={setDetail}
          blocked={showCart || showFilters || Boolean(detail)}
        />
      )}
      {visible.length > 2 && (
        <View style={styles.grid}>{visible.slice(2).map(renderProduct)}</View>
      )}
      {!visible.length && (
        <Card>
          <Text style={s.sectionTitle}>No products found</Text>
          <Text style={s.small}>Try another search or category.</Text>
          <Button
            title="Clear filters"
            secondary
            onPress={() => {
              setQuery("");
              setCategory("All");
            }}
          />
        </Card>
      )}
      <Sheet visible={showFilters} title="Filter produce" onClose={() => setShowFilters(false)}><View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{categories.map(item => <Pill key={item} text={item} active={category === item} onPress={() => { setCategory(item); setShowFilters(false); }} />)}</View></Sheet>
      <Sheet
        visible={showCart}
        title={`Your cart · ${count} items`}
        onClose={() => setShowCart(false)}
      >
        {products
          .filter((p) => cart[p.id])
          .map((p) => (
            <View style={s.card} key={p.id}>
              <Text style={s.sectionTitle}>{p.name}</Text>
              <View style={s.between}>
                <Text style={s.text}>KES {(p.price * cart[p.id]).toFixed(2)}</Text>
                <View style={s.row}>
                  <IconButton
                    name="remove"
                    label={`Remove one ${p.name}`}
                    onPress={() =>
                      setCart((old) => ({
                        ...old,
                        [p.id]: Math.max(0, old[p.id] - 1),
                      }))
                    }
                  />
                  <Text style={s.text}>{cart[p.id]}</Text>
                  <IconButton
                    name="add"
                    label={`Add one ${p.name}`}
                    onPress={() => add(p)}
                  />
                </View>
              </View>
            </View>
          ))}
        {!count ? (
          <Text style={s.text}>
            Your cart is empty. Find something for your farm.
          </Text>
        ) : (
          <>
            <View style={s.between}>
              <Text style={s.sectionTitle}>Total</Text>
              <Text style={s.value}>KES {total.toFixed(2)}</Text>
            </View>
            <Button
              title="Proceed to checkout"
              icon="arrow-forward"
              onPress={() => {
                setShowCart(false);
                router.push("/checkout");
              }}
            />
          </>
        )}
      </Sheet>
      <Sheet
        visible={!!detail}
        title={detail?.name ?? "Product"}
        onClose={() => setDetail(undefined)}
      >
        {detail && (
          <>
            <Image
              source={
                detail.imageUri
                  ? { uri: detail.imageUri }
                  : imageSource(detail.photo)
              }
              style={[styles.productImage, { height: 220, borderRadius: 14 }]}
            />
            <Text style={s.text}>Sold by {detail.seller}</Text>
            <Text style={s.value}>KES {detail.price.toFixed(2)}</Text>
            <Text style={s.small}>
              {detail.category} · Sample marketplace listing
            </Text>
            <Button
              title="Add to cart"
              icon="bag-add-outline"
              onPress={() => {
                add(detail);
                setDetail(undefined);
                setShowCart(true);
              }}
            />
          </>
        )}
      </Sheet>
    </Page>
  );
}
const styles = StyleSheet.create({
  welcome: { width: "100%", aspectRatio: 2.5, minHeight: 214, borderRadius: 18, overflow: "hidden", backgroundColor: "#243C2A" },
  welcomePhoto: { width: "100%", height: "100%" },
  welcomeOverlay: { flex: 1, justifyContent: "center", gap: 10, padding: 20, backgroundColor: "rgba(10, 30, 18, 0.33)" },
  welcomeLogo: { alignSelf: "flex-start", padding: 6, borderRadius: 10, backgroundColor: "#EFF2DE" },
  welcomeTitle: { color: "#FFFFFF", fontSize: 30, lineHeight: 34, fontWeight: "800", maxWidth: "62%" },
  cart: { flexDirection: "row", gap: 3, alignItems: "center", minHeight: 44 },
  search: {
    flexDirection: "row",
    gap: 9,
    alignItems: "center",
    paddingHorizontal: 14,
    backgroundColor: C.card,
    borderRadius: 11,
    borderWidth: 1,
  },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  product: {
    width: "47%",
    flexGrow: 1,
    backgroundColor: C.card,
    borderRadius: 16,
    overflow: "hidden",
    maxWidth: "49%",
    borderWidth: 1,
  },
  productImage: { width: "100%", height: 110, backgroundColor: C.raised },
  productBadge: {
    position: "absolute",
    top: 8,
    left: 8,
    backgroundColor: "#24553E",
    color: C.mint,
    fontSize: 10,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 10,
  },
  add: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#244D37",
    alignItems: "center",
    justifyContent: "center",
  },
});
