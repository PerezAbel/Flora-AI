import { AccountPage } from "@/components/agro/account-page";
import { ListingPhotoPicker } from "@/components/agro/listing-photo-picker";
import { Button, C, Card, Field, Icon, Label, Pill, Sheet, Text, s } from "@/components/agro/ui";
import { imageSource, photos, productCategories, useAgro } from "@/contexts/agro-context";
import { useTheme } from "@/contexts/theme-context";
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, View } from "react-native";

export default function MyShopScreen() {
  const { colors } = useTheme();
  const { products, setProducts, profile, shopPhotoUri, setShopPhotoUri } = useAgro();
  const [showShopPhoto, setShowShopPhoto] = useState(false);
  const [shopPhotoDraft, setShopPhotoDraft] = useState<string>();
  const [showListing, setShowListing] = useState(false);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");
  const [listingCategory, setListingCategory] = useState("Seeds");
  const [imageUri, setImageUri] = useState<string>();
  const [notice, setNotice] = useState("");
  const [formError, setFormError] = useState("");

  const pickImage = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setFormError("Photo library permission is required to add an image.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });
    if (!result.canceled && result.assets?.[0]) {
      setImageUri(result.assets[0].uri);
      setFormError("");
    }
  };

  const clearImage = () => setImageUri(undefined);

  const save = () => {
    const amount = Number(price);
    const quantity = Number(stock);
    if (!name.trim() || !Number.isFinite(amount) || amount <= 0) {
      setFormError("Enter a product name and a price greater than zero.");
      return;
    }
    if (!Number.isSafeInteger(quantity) || quantity < 0) {
      setFormError("Enter stock as a whole number of units.");
      return;
    }
    setProducts((old) => [
      {
        id: `local-${Date.now()}`,
        name: name.trim(),
        price: amount,
        category: listingCategory,
        photo: listingCategory === "Produce" ? photos.vegetables : photos.tools,
        imageUri,
        stock: quantity,
        seller: profile.name,
        badge: "Your listing",
      },
      ...old,
    ]);
    setName("");
    setPrice("");
    setStock("");
    setImageUri(undefined);
    setShowListing(false);
    setNotice("Listing saved in this preview.");
  };

  const myListings = products.filter(
    (p) => p.id.startsWith("local-") || p.seller === profile.name,
  );
  const itemsSold = myListings.reduce((sum, p) => sum + (p.sold ?? 0), 0);
  const revenue = myListings.reduce(
    (sum, p) => sum + (p.sold ?? 0) * p.price,
    0,
  );

  return (
    <AccountPage>
      <Card>
        <Label>FARMER DASHBOARD</Label>
        <Text style={s.title}>{profile.name}&apos;s Shop</Text>
        {shopPhotoUri && <Image source={{ uri: shopPhotoUri }} style={styles.shopPhoto} accessibilityLabel="Shop photo" />}
        <Button title={shopPhotoUri ? "Edit shop photo" : "Add shop photo"} icon="image-outline" onPress={() => {
          setShopPhotoDraft(shopPhotoUri);
          setShowShopPhoto(true);
        }} />
        <View style={styles.statsRow}>
          <View style={[styles.stat, { backgroundColor: colors.raised }]}>
            <Text style={[styles.statValue, { color: colors.mint }]}>{myListings.length}</Text>
            <Text style={s.small}>Listings</Text>
          </View>
          <View style={[styles.stat, { backgroundColor: colors.raised }]}>
            <Text style={[styles.statValue, { color: colors.mint }]}>{itemsSold}</Text>
            <Text style={s.small}>Items sold</Text>
          </View>
          <View style={[styles.stat, { backgroundColor: colors.raised }]}>
            <Text style={[styles.statValue, { color: colors.mint }]}>KES {revenue.toFixed(2)}</Text>
            <Text style={s.small}>Revenue</Text>
          </View>
        </View>
      </Card>

      <Button
        title="Create a listing"
        icon="add"
        onPress={() => { setFormError(""); setNotice(""); setShowListing(true); }}
      />
      {!!notice && <Text accessibilityLiveRegion="polite" style={s.small}>{notice}</Text>}
      <Text style={s.sectionTitle}>All my items</Text>
      {myListings.length === 0 && (
        <Card><Text style={s.small}>You haven&apos;t listed anything yet.</Text></Card>
      )}
      {myListings.map((p) => {
        const soldCount = p.sold ?? 0;
        const stockLeft = p.stock ?? 0;
        return (
          <Card key={p.id}>
            <View style={s.between}>
              <View style={[s.row, { flex: 1 }]}>
                <Image
                  source={
                    p.imageUri ? { uri: p.imageUri } : imageSource(p.photo)
                  }
                  style={styles.thumb}
                />
                <View style={{ flex: 1 }}>
                  <Text style={s.text}>{p.name}</Text>
                  <Text style={s.small}>
                    {p.category} · KES {p.price.toFixed(2)}
                  </Text>
                  <View style={[s.row, { marginTop: 4, gap: 8 }]}>
                    <Pill text={`Stock ${stockLeft}`} />
                    <Pill text={`Sold ${soldCount}`} active />
                  </View>
                </View>
              </View>
            </View>
            <Button
              title="Record a sale"
              secondary
              icon="checkmark-circle-outline"
              disabled={stockLeft <= 0}
              onPress={() => {
                setProducts((old) =>
                  old.map((x) =>
                    x.id === p.id && (x.stock ?? 0) > 0
                      ? { ...x, stock: (x.stock ?? 0) - 1, sold: (x.sold ?? 0) + 1 }
                      : x,
                  ),
                );
              }}
            />
          </Card>
        );
      })}

      {showShopPhoto && (
        <Sheet visible title="Shop photo" onClose={() => setShowShopPhoto(false)}>
          <ListingPhotoPicker label="Shop photo" uri={shopPhotoDraft} primaryAction onChange={setShopPhotoDraft} />
          <Button title="Save shop photo" icon="checkmark-outline" onPress={() => {
            setShopPhotoUri(shopPhotoDraft);
            setShowShopPhoto(false);
          }} />
        </Sheet>
      )}

      <Sheet visible={showListing} title="Create a listing" onClose={() => setShowListing(false)}>
        <Text style={[s.small, { marginTop: 8 }]}>Product photo</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Pick product image"
          onPress={pickImage}
          style={[styles.imagePicker, { backgroundColor: colors.card, borderColor: colors.line }]}
        >
          {imageUri ? (
            <Image source={{ uri: imageUri }} style={styles.imagePreview} />
          ) : (
            <View style={styles.imagePlaceholder}>
              <Icon name="camera-outline" size={26} color={colors.muted} />
              <Text style={s.small}>Tap to choose from your gallery</Text>
            </View>
          )}
        </Pressable>
        {imageUri && (
          <View style={s.row}>
            <Button
              title="Change photo"
              secondary
              icon="image-outline"
              onPress={pickImage}
            />
            <Button
              title="Remove"
              secondary
              icon="trash-outline"
              onPress={clearImage}
            />
          </View>
        )}

        <Field
          label="Product name"
          value={name}
          onChangeText={setName}
          placeholder="e.g. Fresh maize · 10kg"
        />
        <Field
          label="Price (KES)"
          value={price}
          onChangeText={setPrice}
          numeric
          placeholder="0.00"
        />
        <Field
          label="Stock (units)"
          value={stock}
          onChangeText={setStock}
          numeric
          placeholder="e.g. 50"
        />
        <ScrollView horizontal contentContainerStyle={{ gap: 8 }}>
          {productCategories.map((c) => (
            <Pill
              key={c}
              text={c}
              active={listingCategory === c}
              onPress={() => setListingCategory(c)}
            />
          ))}
        </ScrollView>
        {!!formError && <Text accessibilityRole="alert" style={s.small}>{formError}</Text>}
        <Button title="Save listing" icon="add" onPress={save} />
      </Sheet>
    </AccountPage>
  );
}

const styles = StyleSheet.create({
  shopPhoto: { width: "100%", height: 160, borderRadius: 12 },
  imagePicker: {
    height: 170,
    borderRadius: 14,
    overflow: "hidden",
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: "#2A4636",
    marginVertical: 8,
  },
  imagePreview: { width: "100%", height: "100%" },
  imagePlaceholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  thumb: {
    width: 52,
    height: 52,
    borderRadius: 10,
    backgroundColor: C.raised,
    marginRight: 10,
  },
  statsRow: { flexDirection: "row", gap: 10, marginTop: 12 },
  stat: {
    flex: 1,
    alignItems: "center",
    padding: 12,
    borderRadius: 12,
  },
  statValue: { color: C.mint, fontSize: 20, fontWeight: "800" },
});
