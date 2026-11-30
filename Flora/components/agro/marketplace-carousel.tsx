import { Icon, Text } from "@/components/agro/ui";
import { imageSource, type Product } from "@/contexts/agro-context";
import { useTheme } from "@/contexts/theme-context";
import { useIsFocused } from "expo-router";
import { type ComponentRef, useEffect, useRef, useState } from "react";
import { AccessibilityInfo, ImageBackground, Pressable, ScrollView, StyleSheet, View } from "react-native";

type Props = { products: Product[]; onSelect: (product: Product) => void; blocked: boolean };

const rotationInterval = 5000;

export default function MarketplaceCarousel({ products, onSelect, blocked }: Props) {
  const { colors } = useTheme();
  const focused = useIsFocused();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const active = useRef(0);
  const [index, setIndex] = useState(0);
  const [width, setWidth] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(true);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [touching, setTouching] = useState(false);
  const canRotate = products.length > 1 && !reduceMotion;

  useEffect(() => {
    let mounted = true;
    function updatePreference(enabled: boolean) {
      if (mounted) setReduceMotion(enabled);
    }
    const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", updatePreference);
    void AccessibilityInfo.isReduceMotionEnabled().then(updatePreference, () => {});
    return () => {
      mounted = false;
      subscription?.remove();
    };
  }, []);

  useEffect(() => {
    if (!width || !focused || !canRotate || blocked || paused || hovered || touching) return;
    const timer = setTimeout(() => {
      const next = (index + 1) % products.length;
      scroll.current?.scrollTo({ x: width * next, animated: next !== 0 });
    }, rotationInterval);
    return () => clearTimeout(timer);
  }, [blocked, canRotate, focused, hovered, index, paused, products.length, touching, width]);

  useEffect(() => {
    if (width) scroll.current?.scrollTo({ x: width * active.current, animated: false });
  }, [width]);

  function moveTo(next: number) {
    if (!width || next < 0 || next >= products.length) return;
    scroll.current?.scrollTo({ x: width * next, animated: !reduceMotion });
  }

  return (
    <View style={styles.section}>
      <View
        style={[styles.viewport, { backgroundColor: colors.card }]}
        onLayout={event => setWidth(event.nativeEvent.layout.width)}
        onPointerEnter={event => { if (event.nativeEvent.pointerType === "mouse") setHovered(true); }}
        onPointerLeave={event => { if (event.nativeEvent.pointerType === "mouse") setHovered(false); }}
      >
        {width > 0 && (
          <ScrollView
            ref={scroll}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            scrollEventThrottle={32}
            onTouchStart={() => setTouching(true)}
            onTouchEnd={() => setTouching(false)}
            onTouchCancel={() => setTouching(false)}
            onScroll={event => {
              const next = Math.min(products.length - 1, Math.max(0, Math.round(event.nativeEvent.contentOffset.x / width)));
              if (next === active.current) return;
              active.current = next;
              setIndex(next);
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
                  <ImageBackground
                    source={product.imageUri ? { uri: product.imageUri } : imageSource(product.photo)}
                    style={styles.slidePhoto}
                    imageStyle={styles.slideImage}
                  >
                    <View style={styles.caption}>
                      <View style={styles.captionTitle}>
                        <Text numberOfLines={2} style={styles.productName}>{product.name}</Text>
                        <Text numberOfLines={2} style={styles.seller}>{product.seller}</Text>
                      </View>
                      <Text style={styles.price}>KES {product.price.toFixed(2)}</Text>
                    </View>
                  </ImageBackground>
                </Pressable>
              </View>
            ))}
          </ScrollView>
        )}
        <View pointerEvents="box-none" style={styles.overlay}>
          <View pointerEvents="none" style={styles.heading}>
            <Text accessibilityRole="header" style={styles.title}>From our farmers</Text>
          </View>
          {products.length > 1 && (
            <View pointerEvents="box-none" style={styles.controls}>
              {canRotate && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={paused ? "Play carousel" : "Pause carousel"}
                  onPress={() => setPaused(value => !value)}
                  style={styles.arrow}
                >
                  <Icon name={paused ? "play" : "pause"} color="#FFFFFF" size={17} />
                </Pressable>
              )}
              {([-1, 1] as const).map(direction => {
                const next = index + direction;
                const disabled = next < 0 || next >= products.length;
                return (
                  <Pressable
                    key={direction}
                    accessibilityRole="button"
                    accessibilityLabel={direction === -1 ? "Previous featured product" : "Next featured product"}
                    disabled={disabled}
                    onPress={() => moveTo(next)}
                    style={[styles.arrow, disabled && styles.disabled]}
                  >
                    <Icon name={direction === -1 ? "chevron-back" : "chevron-forward"} color="#FFFFFF" size={19} />
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>
      </View>
      {products.length > 1 && (
        <View style={styles.dots} accessible accessibilityLabel={`Featured product ${index + 1} of ${products.length}`}>
          {products.map((product, itemIndex) => (
            <View key={product.id} style={[styles.dot, { backgroundColor: itemIndex === index ? colors.mint : colors.line }]} />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 8 },
  overlay: {
    position: "absolute", top: 0, left: 0, right: 0,
    flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 6, padding: 8,
  },
  heading: { flexShrink: 1, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 9, backgroundColor: "rgba(10, 30, 18, 0.88)" },
  title: { color: "#FFFFFF", fontSize: 14, fontWeight: "800" },
  controls: { flexDirection: "row", gap: 4 },
  arrow: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(10, 30, 18, 0.88)" },
  disabled: { opacity: 0.55 },
  viewport: { height: 208, borderRadius: 16, overflow: "hidden" },
  slide: { height: 208 },
  slideImage: { width: "100%", height: "100%" },
  slidePhoto: { flex: 1, justifyContent: "flex-end", backgroundColor: "#213C2A" },
  caption: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 12,
    padding: 14,
    backgroundColor: "rgba(10, 30, 18, 0.9)",
  },
  captionTitle: { flex: 1, gap: 2 },
  productName: { color: "#FFFFFF", fontSize: 17, fontWeight: "800" },
  seller: { color: "#E0EBDD", fontSize: 12 },
  price: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
  dots: { flexDirection: "row", justifyContent: "center", gap: 6, paddingVertical: 2 },
  dot: { width: 7, height: 7, borderRadius: 4 },
});
