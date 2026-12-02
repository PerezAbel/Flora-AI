import { Button, Text, s } from "@/components/agro/ui";
import * as ImagePicker from "expo-image-picker";
import { useEffect, useRef, useState } from "react";
import { Image, StyleSheet, View } from "react-native";

type Props = {
  label: string;
  uri?: string;
  primaryAction?: boolean;
  onChange: (uri?: string) => void;
};

export function ListingPhotoPicker({ label, uri, primaryAction = false, onChange }: Props) {
  const [error, setError] = useState("");
  const requestId = useRef(0);

  useEffect(() => () => { requestId.current += 1; }, []);

  async function choosePhoto() {
    const id = ++requestId.current;
    setError("");
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });
      if (id === requestId.current && !result.canceled && result.assets[0]) {
        onChange(result.assets[0].uri);
      }
    } catch {
      if (id === requestId.current) setError("Could not open your photo library. Please try again.");
    }
  }

  return (
    <View style={styles.field}>
      <Text style={s.small}>{label} (optional)</Text>
      {uri && <Image source={{ uri }} style={styles.preview} accessibilityLabel={`${label} preview`} />}
      <View style={[s.row, styles.actions]}>
        <Button title={uri ? "Change photo" : "Choose photo"} icon="image-outline" secondary={!primaryAction} onPress={() => void choosePhoto()} />
        {uri && <Button title="Remove photo" icon="trash-outline" secondary onPress={() => {
          requestId.current += 1;
          setError("");
          onChange(undefined);
        }} />}
      </View>
      {!!error && <Text accessibilityRole="alert" style={s.small}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 8 },
  preview: { width: "100%", height: 160, borderRadius: 12 },
  actions: { flexWrap: "wrap" },
});
