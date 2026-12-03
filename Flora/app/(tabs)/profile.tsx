import { AccountPage } from "@/components/agro/account-page";
import { clearSession } from '@/services/api';
import { ProfileSettings } from "@/components/agro/profile-settings";
import { farmerAvatarImages } from "@/constants/farmer-avatars";
import { onboardingRoles } from "@/constants/onboarding-roles";
import { Text } from "@/components/agro/ui";
import { useAgro } from "@/contexts/agro-context";
import { useState } from "react";
import {
  Image,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { router } from "expo-router";
import { useTheme } from "@/contexts/theme-context";
import { useAgentData } from "@/contexts/agent-data-context";
import {
  Button,
  C,
  Card,
  Field,
  Icon,
  Sheet,
  s,
  type IconName,
} from "@/components/agro/ui";

export default function ProfileTab() {
  const { profile, setProfile, profileAvatar, setProfileAvatar, localAccount, endDemoSession } =
    useAgro();
  const profileSubtitle = profile.location || onboardingRoles.find(role => role.id === localAccount?.role)?.label;
  const { colors, mode } = useTheme();
  const light = mode === "light";
  const { scanHistory } = useAgentData();
  const [edit, setEdit] = useState(false);
  const [draft, setDraft] = useState(profile);
  const [draftAvatar, setDraftAvatar] = useState(profileAvatar);
  const [panel, setPanel] = useState<string>();
  const settings: { title: string; icon: IconName }[] = [
    { title: "Appearance & Settings", icon: "color-palette-outline" },
    { title: "Privacy & Security", icon: "lock-closed" },
    { title: "Payment Methods", icon: "card" },
    { title: "Language & Region", icon: "globe" },
    { title: "Scan History", icon: "clipboard" },
    { title: "Chat History", icon: "chatbubbles-outline" },
    { title: "Help & Support", icon: "help-buoy" },
  ];
  return (
    <AccountPage>
      <View style={[styles.profileHeader, light && { backgroundColor: colors.card }]}>
        {light && <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.profileLeaves}>
          <View style={styles.upperLeaf}><Icon name="leaf-outline" size={52} color={colors.mint} /></View>
          <View style={styles.lowerLeaf}><Icon name="leaf-outline" size={37} color={colors.mint} /></View>
        </View>}
        <Image source={farmerAvatarImages[profileAvatar]} style={styles.profileAvatar} accessible={false} />
        <View style={styles.profileDetails}>
          <Text accessibilityRole="header" style={[styles.profileName, light && { color: colors.text }]}>{profile.name}</Text>
          {!!profileSubtitle && <Text style={[styles.profileLocation, light && { color: colors.muted }]}>{profileSubtitle}</Text>}
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Edit profile" style={styles.editButton} onPress={() => {
          setDraft(profile);
          setDraftAvatar(profileAvatar);
          setEdit(true);
        }}>
          <Icon name="create-outline" color={light ? colors.mint : "#FFFFFF"} size={18} />
        </Pressable>
      </View>
      <ProfileSettings />
      <Text style={s.sectionTitle}>Account</Text>
      <View style={[styles.group, { backgroundColor: colors.card }]}>
        {settings.map((item, i) => (
          <Pressable
            accessibilityRole="button"
            key={item.title}
            onPress={() => {
              if (item.title === "Appearance & Settings") router.push("/settings");
              else if (item.title === "Chat History") router.push("/chat-history");
              else setPanel(item.title);
            }}
            style={[styles.setting, i < settings.length - 1 && styles.line, { borderBottomColor: colors.line }]}
          >
            <View style={s.row}>
              <Icon name={item.icon} size={18} />
              <Text style={s.text}>{item.title}</Text>
            </View>
            <Icon name="chevron-forward" size={16} color={colors.muted} />
          </Pressable>
        ))}
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={() => setPanel("Sign Out")}
        style={[styles.signout, { backgroundColor: colors.card, borderColor: colors.line }]}
      >
        <Text style={{ color: colors.orange, fontWeight: "700" }}>Sign Out</Text>
      </Pressable>
      <Sheet visible={edit} title="Edit profile" onClose={() => setEdit(false)}>
        <View style={styles.avatarField} accessibilityRole="radiogroup" accessibilityLabel="Farmer avatar">
          <Text style={s.small}>Farmer avatar</Text>
          <View style={styles.avatarOptions}>
            {([{ id: "female", label: "Female farmer" }, { id: "male", label: "Male farmer" }] as const).map(({ id, label }) => {
              const selected = draftAvatar === id;
              return (
                <Pressable key={id} accessibilityRole="radio" accessibilityLabel={label} aria-checked={selected} accessibilityState={{ checked: selected }}
                  onPress={() => setDraftAvatar(id)}
                  style={[styles.avatarOption, { borderColor: selected ? colors.mint : colors.line, backgroundColor: selected ? colors.raised : colors.card }]}>
                  <Image source={farmerAvatarImages[id]} style={[styles.optionPortrait, { borderColor: colors.mint }]} accessible={false} />
                  <Text style={s.small}>{label}</Text>
                  {selected && <View style={styles.avatarCheck}><Icon name="checkmark-circle" size={18} /></View>}
                </Pressable>
              );
            })}
          </View>
        </View>
        <Field
          label="Name"
          value={draft.name}
          onChangeText={(name) => setDraft({ ...draft, name })}
        />
        <Field
          label="Location"
          value={draft.location}
          onChangeText={(location) => setDraft({ ...draft, location })}
        />
        <Field
          label="Description"
          value={draft.description}
          onChangeText={(description) => setDraft({ ...draft, description })}
          multiline
        />
        <Text style={s.small}>Changes to your name, location and description are saved for this preview session.</Text>
        <Button
          title="Save changes"
          disabled={!draft.name.trim()}
          onPress={() => {
            setProfile(draft);
            setProfileAvatar(draftAvatar);
            setEdit(false);
          }}
        />
      </Sheet>
      <Sheet
        visible={!!panel}
        title={panel ?? ""}
        onClose={() => setPanel(undefined)}
      >
        {panel === "Scan History" ? (
          <>
            {!scanHistory.length && (
              <Text style={s.text}>
                No scans yet. Your crop and livestock checks will appear here.
              </Text>
            )}
            {scanHistory.map((entry) => (
              <Card key={entry.id}>
                <Text style={s.sectionTitle}>{entry.result}</Text>
                <Text style={s.small}>
                  {entry.mode} · {entry.time} · Photo classification
                </Text>
              </Card>
            ))}
          </>
        ) : panel === "Sign Out" ? (
          <>
            <Text style={s.text}>Return to the login screen?</Text>
            <Button
              title="Sign Out"
              onPress={() => {
                clearSession();
                endDemoSession();
                setPanel(undefined);
                router.replace({ pathname: "/login", params: { from: "signout" } });
              }}
            />
          </>
        ) : panel === "Payment Methods" ? (
          <>
            <Icon name="card-outline" size={40} />
            <Text style={s.sectionTitle}>No payment methods added</Text>
            <Text style={s.small}>
              Payments are not available in the marketplace preview.
            </Text>
          </>
        ) : panel === "Privacy & Security" ? (
          <>
            <Icon name="shield-checkmark-outline" size={40} />
            <Text style={s.text}>You control your farm profile</Text>
            <Text style={s.small}>
              Posts, profile edits and shopping activity in this preview stay in
              the current app session. Account security controls will be
              available when sign-in is connected.
            </Text>
          </>
        ) : panel === "Language & Region" ? (
          <>
            <Text style={s.text}>Current region: {profile.location}</Text>
            <Button
              title="Language settings"
              secondary
              onPress={() => {
                setPanel(undefined);
                router.push("/language-settings");
              }}
            />
          </>
        ) : (
          <>
            <Text style={s.sectionTitle}>How can we help?</Text>
            <Text style={s.text}>
              Use Agro AI to explore crop and livestock scans. Visit Farm to
              preview monitoring devices, Feed to share an update, and Shop to
              browse or create a listing.
            </Text>
            <Text style={s.small}>
              This preview does not provide a verified diagnosis, live device
              connections or checkout.
            </Text>
          </>
        )}
      </Sheet>
    </AccountPage>
  );
}
const styles = StyleSheet.create({
  profileHeader: { flexDirection: "row", alignItems: "center", gap: 11, minHeight: 75, paddingHorizontal: 14, paddingVertical: 14, backgroundColor: "#1C6035", overflow: "hidden" },
  profileLeaves: { position: "absolute", top: 0, right: 0, bottom: 0, width: 94, opacity: 0.15 },
  upperLeaf: { position: "absolute", top: -12, right: -7, transform: [{ rotate: "-30deg" }] },
  lowerLeaf: { position: "absolute", bottom: -4, right: 39, transform: [{ rotate: "20deg" }, { scaleX: -1 }] },
  profileAvatar: { width: 46, height: 46, borderRadius: 23 },
  profileDetails: { flex: 1 },
  profileName: { color: "#FFFFFF", fontFamily: Platform.OS === "ios" ? "Georgia" : "serif", fontSize: 19, fontWeight: "700" },
  profileLocation: { color: "#D0E4D4", fontSize: 10 },
  editButton: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  avatarField: { gap: 8 },
  avatarOptions: { flexDirection: "row", gap: 10 },
  avatarOption: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8, padding: 10, borderRadius: 12, borderWidth: 1 },
  optionPortrait: { width: 56, height: 56, borderRadius: 28, borderWidth: 1 },
  avatarCheck: { position: "absolute", top: 7, right: 7 },
  cover: {
    height: 125,
    backgroundColor: C.card,
    marginHorizontal: -16,
    marginTop: -16,
  },
  coverShade: { flex: 1, backgroundColor: "rgba(9,31,18,0.24)" },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 18,
    borderWidth: 3,
    borderColor: C.bg,
    backgroundColor: C.raised,
  },
  verified: {
    position: "absolute",
    bottom: -2,
    right: -3,
    backgroundColor: C.mint,
    width: 25,
    height: 25,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  stats: {
    flexDirection: "row",
    justifyContent: "space-around",
    backgroundColor: C.card,
    borderRadius: 17,
    paddingVertical: 17,
  },
  badgeCard: {
    flex: 1,
    alignItems: "center",
    backgroundColor: C.card,
    borderRadius: 16,
    paddingVertical: 15,
    gap: 5,
  },
  group: { backgroundColor: C.card, borderRadius: 17, overflow: "hidden" },
  setting: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 55,
    paddingHorizontal: 15,
    paddingVertical: 8,
  },
  line: { borderBottomWidth: 1, borderBottomColor: C.line },
  signout: {
    borderWidth: 1,
    borderColor: "#5B4824",
    borderRadius: 14,
    backgroundColor: "#252F1C",
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
  },
});
