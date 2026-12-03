import { useCallback, useRef, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { Image, Pressable, StyleSheet, View } from "react-native";
import { CommunityDiscussion } from "@/components/agro/community-discussion";
import { Icon, IconButton, Page, Sheet, Text, s, type IconName } from "@/components/agro/ui";
import { useAgentData } from "@/contexts/agent-data-context";
import { imageSource, photos, useAgro } from "@/contexts/agro-context";
import { useLanguage } from "@/contexts/language-context";
import { themeColors, useTheme } from "@/contexts/theme-context";
import { apiRequest, hasSession } from "@/services/api";

type NotificationCategory = "weather" | "community" | "monitoring" | "consultation" | "market";
type SavedNotification = {
  id: string;
  title: string;
  body: string;
  target: string;
  created_at: string;
  read_at: string | null;
};

const filters = ["All", "Crops", "Livestock", "Weather", "Community"] as const;
type Filter = (typeof filters)[number];
type NotificationRow = {
  id: string;
  title: string;
  body: string;
  time?: string;
  detail: string;
  category: Exclude<Filter, "All"> | "Care" | "Market";
  cleared: boolean;
  saved?: boolean;
  icon: IconName;
  image?: string;
  open?: () => void;
};

function useNotifications(category: NotificationCategory, enabled = true) {
  const [items, setItems] = useState<SavedNotification[]>([]);
  const [status, setStatus] = useState<"loading" | "signed-out" | "error" | "ready">("loading");

  useFocusEffect(useCallback(() => {
    let active = true;
    setItems([]);
    if (!enabled) {
      setStatus("ready");
      return;
    }
    if (!hasSession()) {
      setStatus("signed-out");
      return;
    }
    setStatus("loading");
    apiRequest(`/notifications/?category=${category}`).then(data => {
      if (active) {
        setItems(data.results);
        setStatus("ready");
      }
    }).catch(() => {
      if (active) setStatus(hasSession() ? "error" : "signed-out");
    });
    return () => { active = false; };
  }, [category, enabled]));

  return { items, status };
}

const relativeTime = typeof Intl !== "undefined" && typeof Intl.RelativeTimeFormat === "function"
  ? new Intl.RelativeTimeFormat(undefined, { numeric: "auto" })
  : undefined;

function formatTimeAgo(amount: number, unit: "minute" | "hour" | "day") {
  if (relativeTime) return relativeTime.format(-amount, unit);
  if (unit === "day" && amount === 1) return "Yesterday";
  return `${amount} ${unit}${amount === 1 ? "" : "s"} ago`;
}

function notificationTime(createdAt: string) {
  const date = new Date(createdAt);
  if (!Number.isFinite(date.getTime())) return undefined;
  const minutes = Math.max(0, Math.floor((Date.now() - date.getTime()) / 60_000));
  if (minutes === 0) return "Just now";
  if (minutes < 60) return formatTimeAgo(minutes, "minute");
  if (minutes < 1440) return formatTimeAgo(Math.floor(minutes / 60), "hour");
  if (minutes < 10_080) return formatTimeAgo(Math.floor(minutes / 1440), "day");
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

const palettes = {
  dark: {
    background: themeColors.dark.bg,
    chrome: themeColors.dark.card,
    panel: themeColors.dark.raised,
    line: themeColors.dark.line,
    text: themeColors.dark.text,
    muted: themeColors.dark.muted,
    accent: "#B4E8C4",
    action: themeColors.dark.mint,
    actionText: themeColors.dark.bg,
    tint: themeColors.dark.line,
  },
  light: {
    background: themeColors.light.bg,
    chrome: "#F8F4FC",
    panel: "#FFFFFF",
    line: "#E3DEEB",
    text: "#242039",
    muted: "#5E5772",
    accent: "#1758A4",
    action: "#1967BF",
    actionText: "#FFFFFF",
    tint: "#E4EDFF",
  },
};

type Palette = (typeof palettes)[keyof typeof palettes];

function NotificationListRow({ item, palette }: { item: NotificationRow; palette: Palette }) {
  const content = (
    <>
      <View style={[styles.avatar, { backgroundColor: palette.tint }]}>
        {item.image ? (
          <Image source={imageSource(item.image)} style={styles.avatarImage} accessible={false} />
        ) : (
          <Icon name={item.icon} color={palette.accent} size={17} />
        )}
      </View>
      <View style={[styles.rowBody, { borderBottomColor: palette.line }]}>
        <View style={styles.rowHeading}>
          <Text style={[styles.rowTitle, { color: palette.text }]}>{item.title}</Text>
          {item.time && <Text style={[styles.timestamp, { color: palette.muted }]}>{item.time}</Text>}
        </View>
        <Text style={[styles.message, { color: palette.text }]} numberOfLines={item.open ? 2 : undefined}>{item.body}</Text>
        <Text style={[styles.detail, { color: palette.accent }]}>{item.detail}</Text>
      </View>
    </>
  );

  if (!item.open) return <View style={styles.row}>{content}</View>;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[item.title, item.body, item.detail, item.time].filter(Boolean).join(", ")}
      onPress={item.open}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: palette.tint }]}
    >
      {content}
    </Pressable>
  );
}

export default function AlertsTab() {
  const { mode } = useTheme();
  const { tr } = useLanguage();
  const palette = palettes[mode];
  const { alerts } = useAgentData();
  const { notifications: [showDisease, showCare, showMarket, showCommunity] } = useAgro();
  const [filter, setFilter] = useState<Filter>("All");
  const [hideCleared, setHideCleared] = useState(true);
  const [clearedIds, setClearedIds] = useState<Set<string>>(() => new Set());
  const [clearing, setClearing] = useState(false);
  const [clearError, setClearError] = useState("");
  const pendingClear = useRef(false);
  const [selected, setSelected] = useState<string>();
  const [discussionId, setDiscussionId] = useState<string>();
  const weather = useNotifications("weather");
  const community = useNotifications("community", showCommunity);
  const monitoring = useNotifications("monitoring", showCare);
  const consultations = useNotifications("consultation", showCare);
  const market = useNotifications("market", showMarket);
  const alert = alerts.find(item => item.id === selected);

  const saved = [
    ...weather.items.map(item => ({ ...item, category: "Weather" as const })),
    ...(showCommunity ? community.items.map(item => ({ ...item, category: "Community" as const })) : []),
    ...(showCare ? [...monitoring.items, ...consultations.items].map(item => ({ ...item, category: "Care" as const })) : []),
    ...(showMarket ? market.items.map(item => ({ ...item, category: "Market" as const })) : []),
  ].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
  const rows: NotificationRow[] = saved.map(item => {
    const isCommunity = item.category === "Community";
    const category = item.category;
    const postId = isCommunity
      ? item.target.match(/^\/posts\/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})\/?$/i)?.[1]
      : undefined;
    return {
      id: item.id,
      saved: true,
      cleared: Boolean(item.read_at) || clearedIds.has(item.id),
      title: item.title,
      body: item.body,
      time: notificationTime(item.created_at),
      category: item.category,
      detail: isCommunity && postId ? "View discussion" : item.category,
      icon: ({ Community: "people-outline", Weather: "partly-sunny-outline", Care: "medkit-outline", Market: "storefront-outline" } as const)[category],
      open: isCommunity
        ? postId ? () => setDiscussionId(postId) : undefined
        : () => router.navigate(category === "Weather" ? "/farm-forecast" : category === "Market" ? "/shop" : "/dashboard"),
    };
  });
  if (showDisease) rows.push(...alerts.map(item => ({
    id: item.id,
    cleared: clearedIds.has(item.id),
    title: item.title,
    time: item.time,
    body: item.detail,
    category: item.mode === "animal" ? "Livestock" as const : "Crops" as const,
    detail: [item.zone, `${item.level} risk`, "Preview alert"].filter(Boolean).join(" · "),
    icon: "warning-outline" as const,
    image: item.mode === "animal" ? photos.livestock : photos.maize,
    open: () => setSelected(item.id),
  })));

  const visible = rows.filter(item => (filter === "All" || item.category === filter) && (!hideCleared || !item.cleared));
  const pending = visible.filter(item => !item.cleared);
  const feedStatus = filter === "Weather" ? weather.status : community.status;
  let statusMessage: string | undefined;
  if ((filter === "Community" && !showCommunity) || ((filter === "Crops" || filter === "Livestock") && !showDisease)) {
    statusMessage = "These notifications are turned off in Settings.";
  } else if (filter === "Weather" || filter === "Community") {
    const feed = filter === "Weather" ? "weather advisories" : "community notifications";
    if (feedStatus === "error") statusMessage = `Could not load ${feed}.`;
    else if (feedStatus === "loading") statusMessage = `Loading ${feed}…`;
    else if (feedStatus === "signed-out") statusMessage = `Sign in to see ${feed}.`;
  } else if (filter === "All" && [weather, community, monitoring, consultations, market].some(feed => feed.status === "error")) {
    statusMessage = "Some notifications could not be loaded.";
  }

  async function clearVisible() {
    if (pendingClear.current || !pending.length) return;
    pendingClear.current = true;
    setClearing(true);
    setClearError("");
    try {
      const readAt = new Date().toISOString();
      const savedItems = pending.filter(item => item.saved);
      const results = await Promise.allSettled(savedItems.map(item => apiRequest(
        `/notifications/${encodeURIComponent(item.id)}/`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ read_at: readAt }),
        },
      )));
      const cleared = [
        ...pending.filter(item => !item.saved).map(item => item.id),
        ...savedItems.filter((_, index) => results[index].status === "fulfilled").map(item => item.id),
      ];
      setClearedIds(previous => new Set([...previous, ...cleared]));
      if (results.some(result => result.status === "rejected")) {
        setClearError("Some notifications could not be cleared. Try again.");
      }
    } finally {
      pendingClear.current = false;
      setClearing(false);
    }
  }

  return (
    <Page backgroundColor={palette.background}>
      <View style={[styles.panel, { backgroundColor: palette.panel, borderColor: palette.line }]}>
        <View style={[styles.controls, { backgroundColor: palette.chrome }]}>
          <Pressable
            accessibilityRole="switch"
            accessibilityLabel="Hide cleared notifications"
            accessibilityState={{ checked: hideCleared }}
            onPress={() => setHideCleared(value => !value)}
            style={styles.switchRow}
          >
            <Text style={[styles.switchLabel, { color: palette.text }]}>Hide cleared</Text>
            <View style={[styles.switchTrack, { backgroundColor: hideCleared ? palette.action : palette.line }, hideCleared && styles.switchOn]}>
              <View style={[styles.switchThumb, { borderColor: hideCleared ? palette.actionText : palette.muted }]} />
            </View>
          </Pressable>
          <IconButton label="Notification settings" name="settings-outline" onPress={() => router.push("/settings")} />
        </View>
        <View style={[styles.filters, { borderBottomColor: palette.line }]}>
          {filters.map(item => (
            <Pressable
              key={item}
              accessibilityRole="tab"
              accessibilityState={{ selected: filter === item }}
              onPress={() => { setFilter(item); setClearError(""); }}
              style={[styles.filter, filter === item && { backgroundColor: palette.tint }]}
            >
              <Text style={[styles.filterLabel, { color: filter === item ? palette.accent : palette.muted }]}>{tr(item)}</Text>
            </Pressable>
          ))}
        </View>
        {visible.map(item => <NotificationListRow key={item.id} item={item} palette={palette} />)}
        {(statusMessage || !visible.length) && (
          <Text accessibilityLiveRegion="polite" style={[styles.notice, { color: palette.muted }]}>
            {statusMessage ?? (filter === "Community" ? "No community notifications to show." : "You’re all caught up.")}
          </Text>
        )}
        {!!clearError && <Text accessibilityRole="alert" style={[styles.notice, { color: palette.muted }]}>{clearError}</Text>}
        <View style={[styles.footer, { backgroundColor: palette.chrome, borderTopColor: palette.line }]}>
          <Text accessibilityLiveRegion="polite" style={[styles.count, { color: palette.muted }]}>
            {visible.length} {visible.length === 1 ? "notification" : "notifications"}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear all shown notifications"
            disabled={clearing || !pending.length}
            onPress={() => void clearVisible()}
            style={({ pressed }) => [
              styles.clearButton,
              { backgroundColor: palette.action },
              (pressed || clearing || !pending.length) && styles.dimmed,
            ]}
          >
            <Text style={[styles.clearLabel, { color: palette.actionText }]}>{clearing ? "Clearing…" : "Clear all"}</Text>
          </Pressable>
        </View>
      </View>
      <Sheet visible={!!alert} title={alert?.title ?? "Alert"} onClose={() => setSelected(undefined)}>
        <Text style={s.badge}>SAMPLE ALERT</Text>
        <Text style={s.text}>{alert?.summary}</Text>
        <Text style={s.small}>Field: {alert?.zone}</Text>
        <Text style={s.text}>
          Inspect the affected area and record what you observe. This preview alert is not a verified diagnosis.
        </Text>
      </Sheet>
      {discussionId && <CommunityDiscussion key={discussionId} postId={discussionId} onClose={() => setDiscussionId(undefined)} />}
    </Page>
  );
}

const styles = StyleSheet.create({
  panel: {
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  controls: { flexDirection: "row", alignItems: "center", paddingRight: 6 },
  switchRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 48,
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  switchLabel: { flex: 1, fontSize: 13, fontWeight: "600" },
  switchTrack: { width: 36, height: 22, paddingHorizontal: 4, borderRadius: 11, justifyContent: "center" },
  switchOn: { alignItems: "flex-end" },
  switchThumb: { width: 15, height: 15, borderWidth: 3, borderRadius: 8 },
  filters: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 3,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  filter: { minHeight: 34, justifyContent: "center", paddingHorizontal: 7, borderRadius: 8 },
  filterLabel: { fontSize: 11, fontWeight: "700" },
  row: { flexDirection: "row", gap: 10, paddingHorizontal: 15 },
  avatar: { width: 34, height: 34, borderRadius: 17, overflow: "hidden", alignItems: "center", justifyContent: "center", marginTop: 10 },
  avatarImage: { width: "100%", height: "100%" },
  rowBody: { flex: 1, minWidth: 0, gap: 2, paddingVertical: 9, borderBottomWidth: StyleSheet.hairlineWidth },
  rowHeading: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", alignItems: "baseline", columnGap: 8 },
  rowTitle: { flexGrow: 1, flexShrink: 1, fontSize: 14, fontWeight: "700" },
  timestamp: { flexShrink: 0, fontSize: 11, lineHeight: 16 },
  message: { fontSize: 13, lineHeight: 18 },
  detail: { fontSize: 11, lineHeight: 15 },
  notice: { paddingHorizontal: 16, paddingVertical: 14, fontSize: 13, lineHeight: 18 },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  count: { flex: 1, fontSize: 12, fontWeight: "600" },
  clearButton: { minHeight: 40, justifyContent: "center", paddingHorizontal: 13, borderRadius: 9 },
  clearLabel: { fontSize: 12, fontWeight: "700" },
  dimmed: { opacity: 0.55 },
});
