import type { PropsWithChildren } from "react";
import { Pressable, StyleSheet, Switch, View } from "react-native";
import { Icon, Text } from "@/components/agro/ui";
import { LanguagePicker } from "@/components/agro/language-picker";
import { useAgro } from "@/contexts/agro-context";
import { useLanguage } from "@/contexts/language-context";
import { useTheme } from "@/contexts/theme-context";

const notificationOptions = [
  ["Disease Alerts", "Crop and animal health warnings"],
  ["Care Reminders", "Farm checks and consultation updates"],
  ["Market Updates", "Marketplace activity"],
  ["Community Replies", "Responses to your posts"],
];
const themeOptions = [
  { value: "light", label: "Light Mode", icon: "sunny-outline" },
  { value: "dark", label: "Dark Mode", icon: "moon-outline" },
  { value: "default", label: "Default", icon: "contrast-outline" },
] as const;

function Group({ title, children }: PropsWithChildren<{ title?: string }>) {
  const { colors } = useTheme();
  return (
    <View style={[styles.group, { backgroundColor: colors.card, borderColor: colors.line }]}>
      {title && <Text style={[styles.heading, { color: colors.muted, borderBottomColor: colors.line }]}>{title}</Text>}
      <View style={styles.body}>{children}</View>
    </View>
  );
}

export function ProfileSettings({ section }: { section?: "appearance" | "notifications" } = {}) {
  const { colors, preference, setMode } = useTheme();
  const { tr } = useLanguage();
  const { notifications, setNotifications } = useAgro();

  return (
    <View style={styles.groups}>
      {section !== "notifications" && (
        <Group title={section ? undefined : tr("Appearance").toLocaleUpperCase()}>
          <Text style={styles.label}>{tr("Theme")}</Text>
          <View accessibilityRole="radiogroup" accessibilityLabel={tr("Theme")} style={styles.themeOptions}>
            {themeOptions.map(({ value, label, icon }) => {
              const selected = preference === value;
              const color = selected ? colors.bg : colors.text;
              return (
                <Pressable key={value} accessibilityRole="radio" accessibilityLabel={tr(label)} aria-checked={selected} accessibilityState={{ checked: selected }}
                  accessibilityHint={value === "default" ? tr("Follow device appearance") : undefined}
                  onPress={() => setMode(value)} style={[styles.theme, { borderColor: colors.line, backgroundColor: selected ? colors.mint : colors.card }]}>
                  <Icon name={icon} size={16} color={color} />
                  <Text style={[styles.themeLabel, { color }]}>{tr(label)}</Text>
                  {selected && <Icon name="checkmark" size={17} color={color} />}
                </Pressable>
              );
            })}
          </View>
        </Group>
      )}
      {!section && (
        <Group title={tr("Language & Region").toLocaleUpperCase()}>
          <LanguagePicker />
        </Group>
      )}
      {section === "notifications" && (
        <Group>
          {notificationOptions.map(([title, subtitle], index) => (
            <View key={title} style={[styles.row, styles.spread]}>
              <View style={styles.description}>
                <Text style={styles.label}>{tr(title)}</Text>
                <Text style={{ fontSize: 12, color: colors.muted }}>{tr(subtitle)}</Text>
              </View>
              <Switch accessibilityLabel={tr(title)} value={notifications[index]}
                onValueChange={value => setNotifications(old => old.map((item, i) => i === index ? value : item))}
                trackColor={{ false: colors.line, true: colors.mint }} thumbColor="#FFFFFF" />
            </View>
          ))}
        </Group>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  groups: { gap: 10 },
  group: { borderWidth: 1, borderRadius: 15, overflow: "hidden" },
  heading: { fontSize: 12, fontWeight: "600", padding: 14, borderBottomWidth: 1 },
  body: { padding: 15, gap: 12 },
  label: { fontSize: 14 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  spread: { justifyContent: "space-between" },
  description: { flex: 1 },
  themeOptions: { gap: 8 },
  theme: { minHeight: 44, borderWidth: 1, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", gap: 8 },
  themeLabel: { flex: 1, fontSize: 13 },
});
