import { Icon, Text, type IconName } from "@/components/agro/ui";
import AppTopBar from "@/components/app-top-bar";
import { useTheme } from "@/contexts/theme-context";
import { FloraLogo } from "@/components/flora-logo";
import { Tabs } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { type ComponentProps } from "react";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

type FarmTabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>["tabBar"]>>[0];

function Header({ title }: { title: string }) {
  const { colors, mode } = useTheme();
  return (
    <SafeAreaView edges={["top"]} style={{ backgroundColor: colors.bg }}>
      <StatusBar style={mode === "dark" ? "light" : "dark"} />
      <View style={styles.header}>
        <AppTopBar title={title} dark={mode === "dark"} />
      </View>
    </SafeAreaView>
  );
}
const sections: { name: string; title: string; detail: string; icon?: IconName }[] = [
  { name: "home", title: "Flora AI", detail: "AI scanner for crops, livestock, weeds and pests" },
  { name: "dashboard", title: "Farm Dashboard", detail: "Manage, diagnose, protect and grow", icon: "grid-outline" },
  { name: "soil-intelligence", title: "Crop Planner", detail: "Soil, weather, planting and harvest", icon: "leaf-outline" },
  { name: "farm-health", title: "Farm Health", detail: "Treatment and follow-ups", icon: "heart-outline" },
  { name: "my-farm", title: "My Farm", detail: "Field and animal records", icon: "trail-sign-outline" },
  { name: "nearby-care", title: "Expert Care", detail: "Agronomists and veterinarians", icon: "medkit-outline" },
  { name: "shop", title: "Marketplace", detail: "Products and local services", icon: "bag-handle-outline" },
  { name: "community", title: "Community", detail: "Connect with fellow farmers", icon: "people-outline" },
];

function FarmTabBar({ state, emitter, navigateToTab }: FarmTabBarProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const compact = width - insets.left - insets.right < 400;
  const activeName = state.routes[state.index].name;
  return (
    <View style={[styles.tabBar, { backgroundColor: colors.card, borderTopColor: colors.line, paddingBottom: Math.max(insets.bottom, 10), paddingLeft: insets.left, paddingRight: insets.right }]}>
      <View style={styles.tabGrid}>
        {sections.map(section => {
          const route = state.routes.find(item => item.name === section.name);
          if (!route) return null;
          const selected = activeName === section.name;
          const color = selected ? colors.mint : colors.muted;
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              accessibilityLabel={`${section.title}: ${section.detail}`}
              onPress={() => {
                const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
                if (!selected && !event.defaultPrevented) navigateToTab(route.key);
              }}
              onLongPress={() => emitter.emit({ type: "tabLongPress", target: route.key })}
              style={styles.tab}
            >
              <View style={styles.tabIcon}>
                {section.icon ? (
                  <Icon name={selected ? section.icon.replace("-outline", "") as IconName : section.icon} size={compact ? 19 : 22} color={color} />
                ) : (
                  <FloraLogo />
                )}
              </View>
              <Text numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.7} style={[styles.tabLabel, { color, fontSize: compact ? 8 : 9, fontWeight: selected ? "700" : "500" }]}>{section.title.replace(/ /g, "\n")}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export const unstable_settings = { initialRouteName: "home" };

export default function TabLayout() {
  const { colors } = useTheme();
  return (
    <Tabs
      tabBar={props => <FarmTabBar {...props} />}
      screenOptions={{
        header: ({ options }) => <Header title={options.title ?? "Farm Intelligence"} />,
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      {sections.map(section => (
        <Tabs.Screen key={section.name} name={section.name} options={{ title: section.title, headerShown: true }} />
      ))}
      <Tabs.Screen name="profile" options={{ title: "Profile", headerShown: true, href: null }} />
      <Tabs.Screen name="current-updates" options={{ title: "Notifications", href: null }} />
    </Tabs>
  );
}
const styles = StyleSheet.create({
  tabBar: { borderTopWidth: StyleSheet.hairlineWidth, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  tabGrid: { flexDirection: "row", paddingTop: 6 },
  tab: { flex: 1, minWidth: 0, minHeight: 64, paddingHorizontal: 1, paddingVertical: 6, alignItems: "center", justifyContent: "center", gap: 5 },
  tabIcon: { width: 26, height: 22, alignItems: "center", justifyContent: "center" },
  tabLabel: { height: 24, lineHeight: 12, textAlign: "center", alignSelf: "stretch" },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    width: "100%",
    maxWidth: 760,
    alignSelf: "center",
  },
});
