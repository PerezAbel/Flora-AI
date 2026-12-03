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
const money = (amount: number) => `KES ${amount.toFixed(2)}`;

export default function MarketplaceScreen({ seller }: { seller?: string } = {}) {
  const { colors } = useTheme();
  const { products, cart, setCart, shopPhotoUri } = useAgro();
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [showCart, setShowCart] = useState(false);
  const [detail, setDetail] = useState<Product>();

  const shopProducts = seller ? products.filter(product => product.seller === seller) : products;
  const localShopPhoto = seller && shopProducts.some(product => product.id.startsWith("local-")) ? shopPhotoUri : undefined;
  const availableCategories = seller
    ? categories.filter(name => name === "All" || shopProducts.some(product => product.category === name))
    : categories;
  const visible = shopProducts.filter(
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
  const featured = [...new Set([...distinctListings, ...visible])].slice(0, 10);
  const productGroups = new Map<string, Product[]>();
  for (const product of visible) {
    const group = productGroups.get(product.category);
    if (group) group.push(product);
    else productGroups.set(product.category, [product]);
  }
  const cartItems = products.filter((product) => Number.isInteger(cart[product.id]) && cart[product.id] > 0)
    .map((product) => {
      const quantity = cart[product.id];
      const unitPriceCents = Math.round(product.price * 100);
      return { product, quantity, unitPriceCents, lineTotalCents: unitPriceCents * quantity };
    });
  const total = cartItems.reduce((sum, item) => sum + item.lineTotalCents, 0) / 100;
  const count = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const cartCount = `${count} ${count === 1 ? "item" : "items"}`;
  const changeQuantity = (product: Product, change: 1 | -1) =>
    setCart((old) => ({ ...old, [product.id]: Math.max(0, (old[product.id] ?? 0) + change) }));
  const addToCart = (product: Product) => {
    changeQuantity(product, 1);
    setDetail(undefined);
    setShowCart(true);
  };
  const visitShop = (product: Product) => {
    setDetail(undefined);
    router.push({ pathname: "/farmer-shop", params: { seller: product.seller } });
  };

  const renderActions = (product: Product) => {
    const quantity = cart[product.id] ?? 0;
    return (
      <View style={styles.productActions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Add ${product.name} to cart`}
          accessibilityHint={quantity > 0 ? `${quantity} in cart` : undefined}
          onPress={() => addToCart(product)}
          style={({ pressed }) => [styles.productAction, { backgroundColor: colors.mint }, pressed && styles.pressed]}
        >
          <Icon name="cart-outline" color={colors.bg} size={14} />
          <View style={styles.productActionLabel}>
            <Text style={[styles.productActionText, { color: colors.bg }]}>Add to cart</Text>
            {quantity > 0 && (
              <Text accessibilityLiveRegion="polite" style={[styles.cartQuantity, { color: colors.bg }]}>
                {quantity} in cart
              </Text>
            )}
          </View>
        </Pressable>
        {!seller && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Visit shop for ${product.seller}`}
            onPress={() => visitShop(product)}
            style={({ pressed }) => [styles.productAction, { backgroundColor: colors.raised }, pressed && styles.pressed]}
          >
            <Icon name="storefront-outline" color={colors.mint} size={14} />
            <Text style={[styles.productActionText, { color: colors.mint }]}>Visit shop</Text>
          </Pressable>
        )}
      </View>
    );
  };

  const renderProduct = (p: Product) => (
    <View key={p.id} style={[styles.product, { backgroundColor: colors.card, borderColor: colors.line }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`View ${p.name}`}
        onPress={() => setDetail(p)}
        style={styles.productMain}
      >
        <Image
          source={p.imageUri ? { uri: p.imageUri } : imageSource(p.photo)}
          style={styles.productImage}
        />
        <View style={styles.productDetails}>
          <Text style={styles.productName}>{p.name}</Text>
          <Text style={s.small}>{p.seller}</Text>
          <Text style={{ color: colors.orange, fontSize: 10 }}>★ 4.8</Text>
          <Text style={{ color: colors.mint, fontSize: 12, fontWeight: "600" }}>
            KES {p.price.toFixed(2)}
          </Text>
        </View>
      </Pressable>
      {renderActions(p)}
    </View>
  );

  return (
    <Page>
      {seller ? (
        <>
          <Text accessibilityRole="header" style={s.title}>{seller}</Text>
          {localShopPhoto && <Image source={{ uri: localShopPhoto }} style={styles.shopPhoto} accessibilityLabel={`Shop photo for ${seller}`} />}
        </>
      ) : (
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
      )}
      <View style={s.between}><Text style={s.sectionTitle}>Shopping cart</Text><Pressable accessibilityRole="button" accessibilityLabel={`Cart, ${cartCount}`} onPress={() => setShowCart(true)} style={styles.cart}><Icon name="cart-outline" size={20} /><Text style={s.small}>{count || ""}</Text></Pressable></View>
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
        {availableCategories.map((c) => (
          <Pill
            key={c}
            text={c}
            active={category === c}
            onPress={() => setCategory(c)}
          />
        ))}
      </ScrollView>
      {!seller && featured.length > 0 && (
        <MarketplaceCarousel
          key={featured.map(product => product.id).join(",")}
          products={featured}
          onSelect={setDetail}
        />
      )}
      {Array.from(productGroups, ([name, listings]) => (
        <View key={name} style={styles.productGroup}>
          <Text accessibilityRole="header" style={s.sectionTitle}>{name}</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            directionalLockEnabled
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.productRow}
          >
            {listings.map(renderProduct)}
          </ScrollView>
        </View>
      ))}
      {seller && !shopProducts.length ? (
        <Card>
          <Text style={s.sectionTitle}>No listings in this shop</Text>
          <Button title="Browse marketplace" secondary onPress={() => router.replace("/(tabs)/shop")} />
        </Card>
      ) : !visible.length && (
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
      <Sheet visible={showFilters} title="Filter produce" onClose={() => setShowFilters(false)}><View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{availableCategories.map(item => <Pill key={item} text={item} active={category === item} onPress={() => { setCategory(item); setShowFilters(false); }} />)}</View></Sheet>
      <Sheet
        visible={showCart || !!detail}
        title={showCart ? `Your cart · ${cartCount}` : detail?.name ?? "Product"}
        onClose={() => { setShowCart(false); setDetail(undefined); }}
      >
        {showCart && cartItems.length === 0 && (
          <Text style={s.text}>Your cart is empty. Find something for your farm.</Text>
        )}
        {showCart && cartItems.length > 0 && (
          <>
            {cartItems.map(({ product, quantity, unitPriceCents, lineTotalCents }) => (
              <Card key={product.id}>
                <View style={s.row}>
                  <Image
                    source={product.imageUri ? { uri: product.imageUri } : imageSource(product.photo)}
                    style={[styles.cartThumbnail, { backgroundColor: colors.raised }]}
                    accessible={false}
                  />
                  <View style={styles.cartDetails}>
                    <Text style={s.sectionTitle}>{product.name}</Text>
                    <Text style={s.small}>{money(unitPriceCents / 100)} each</Text>
                  </View>
                </View>
                <View style={[s.between, styles.cartItemFooter]}>
                  <View style={s.row}>
                    <IconButton name="remove" label={`Remove one ${product.name}`} onPress={() => changeQuantity(product, -1)} />
                    <Text style={s.text} accessibilityLabel={`Quantity ${quantity}`}>{quantity}</Text>
                    <IconButton name="add" label={`Add one ${product.name}`} onPress={() => changeQuantity(product, 1)} />
                  </View>
                  <View style={styles.lineTotal}>
                    <Text style={s.small}>Item total</Text>
                    <Text style={s.sectionTitle}>{money(lineTotalCents / 100)}</Text>
                  </View>
                </View>
              </Card>
            ))}
            <View style={s.between}>
              <Text style={s.sectionTitle}>Cart total</Text>
              <Text style={s.value} accessibilityLiveRegion="polite">{money(total)}</Text>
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
        {!showCart && detail && (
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
              onPress={() => addToCart(detail)}
            />
            {!seller && <Button title="Visit shop" icon="storefront-outline" secondary onPress={() => visitShop(detail)} />}
          </>
        )}
      </Sheet>
    </Page>
  );
}
const styles = StyleSheet.create({
  shopPhoto: { width: "100%", height: 160, borderRadius: 12 },
  welcome: { width: "100%", aspectRatio: 2.5, minHeight: 214, borderRadius: 18, overflow: "hidden", backgroundColor: "#243C2A" },
  welcomePhoto: { width: "100%", height: "100%" },
  welcomeOverlay: { flex: 1, justifyContent: "center", gap: 10, padding: 20, backgroundColor: "rgba(10, 30, 18, 0.33)" },
  welcomeLogo: { alignSelf: "flex-start", padding: 6, borderRadius: 10, backgroundColor: "#EFF2DE" },
  welcomeTitle: { color: "#FFFFFF", fontSize: 30, lineHeight: 34, fontWeight: "800", maxWidth: "62%" },
  cart: { flexDirection: "row", gap: 3, alignItems: "center", minHeight: 44 },
  cartThumbnail: { width: 64, height: 64, borderRadius: 10 },
  cartDetails: { flex: 1, gap: 4 },
  cartItemFooter: { flexWrap: "wrap", gap: 8 },
  lineTotal: { alignItems: "flex-end", marginLeft: "auto" },
  search: {
    flexDirection: "row",
    gap: 9,
    alignItems: "center",
    paddingHorizontal: 14,
    backgroundColor: C.card,
    borderRadius: 11,
    borderWidth: 1,
  },
  productGroup: { gap: 8 },
  productRow: { gap: 12, paddingBottom: 4 },
  product: {
    width: 208,
    backgroundColor: C.card,
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
  },
  productMain: { flexGrow: 1 },
  productDetails: { flexGrow: 1, padding: 12, gap: 4 },
  productName: { fontWeight: "700", fontSize: 13, lineHeight: 18 },
  productImage: { width: "100%", height: 110, backgroundColor: C.raised },
  productActions: { flexDirection: "row", gap: 6, paddingHorizontal: 10, paddingBottom: 10 },
  productAction: { flex: 1, flexDirection: "row", gap: 4, minHeight: 44, padding: 4, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  productActionLabel: { flexShrink: 1, alignItems: "center" },
  productActionText: { flexShrink: 1, fontSize: 12, fontWeight: "700", textAlign: "center" },
  cartQuantity: { fontSize: 10, lineHeight: 12, textAlign: "center" },
  pressed: { opacity: 0.65 },
});
