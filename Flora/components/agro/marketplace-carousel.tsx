import { Text } from "@/components/agro/ui";
import { imageSource, type Product } from "@/contexts/agro-context";
import { useTheme } from "@/contexts/theme-context";
import { type ComponentRef, useEffect, useRef, useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, View } from "react-native";

type Props = {
  products: Product[];
  onSelect: (product: Product) => void;
};

const photoHeight = 156;

export default function MarketplaceCarousel({ products, onSelect }: Props) {
  const { colors } = useTheme();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const active = useRef(0);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    if (width) scroll.current?.scrollTo({ x: width * active.current, animated: false });
  }, [width]);

  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.title}>From our farmers</Text>
      <View
        style={[styles.viewport, { backgroundColor: colors.card }]}
        onLayout={event => setWidth(event.nativeEvent.layout.width)}
      >
        {width > 0 && (
          <ScrollView
            ref={scroll}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            scrollEventThrottle={32}
            onScroll={event => {
              active.current = Math.min(products.length - 1, Math.max(0, Math.round(event.nativeEvent.contentOffset.x / width)));
            }}
          >
            {products.map(product => (
              <View key={product.id} style={{ width }}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`View featured product ${product.name} from ${product.seller}`}
                  onPress={() => onSelect(product)}
                  style={styles.slide}
                >
                  <Image
                    source={product.imageUri ? { uri: product.imageUri } : imageSource(product.photo)}
                    style={styles.slidePhoto}
                  />
                  <View style={styles.caption}>
                    <View style={styles.captionTitle}>
                      <Text numberOfLines={2} style={styles.productName}>{product.name}</Text>
                      <Text numberOfLines={2} style={styles.seller}>{product.seller}</Text>
                    </View>
                    <Text style={styles.price}>KES {product.price.toFixed(2)}</Text>
                  </View>
                </Pressable>
              </View>
            ))}
          </ScrollView>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 8 },
  title: { fontSize: 16, fontWeight: "800" },
  viewport: { minHeight: 208, borderRadius: 16, overflow: "hidden" },
  slide: { flexGrow: 1 },
  slidePhoto: { height: photoHeight, backgroundColor: "#213C2A" },
  caption: {
    flexGrow: 1,
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
    padding: 14,
    backgroundColor: "#142F21",
  },
  captionTitle: { flex: 1, gap: 2 },
  productName: { color: "#FFFFFF", fontSize: 17, fontWeight: "800" },
  seller: { color: "#E0EBDD", fontSize: 12 },
  price: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
});
