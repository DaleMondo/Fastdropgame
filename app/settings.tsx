import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { GameText } from "@/components/game-text";
import { ScreenContainer } from "@/components/screen-container";
import {
  DEFAULT_SETTINGS,
  loadGameSettings,
  saveGameSettings,
  type GameSettings,
} from "@/lib/game/settings";

export default function SettingsScreen() {
  const [settings, setSettings] = useState<GameSettings>(DEFAULT_SETTINGS);
  useEffect(() => {
    loadGameSettings().then(setSettings);
  }, []);
  const update = (patch: Partial<GameSettings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    saveGameSettings(next).catch(() => undefined);
  };
  const calibrate = () => update({ tiltOffset: 0 });
  const sensitivityLabel = settings.tiltSensitivity.toFixed(2);
  return (
    <ScreenContainer
      edges={["top", "bottom", "left", "right"]}
      containerClassName="bg-[#101936]"
      safeAreaClassName="bg-[#101936]"
    >
      <View style={styles.root}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.back}>
            <GameText style={styles.backText}>←</GameText>
          </Pressable>
          <View>
            <GameText style={styles.kicker}>FAST DROP · CONTROL ROOM</GameText>
            <GameText style={styles.title}>SETTINGS</GameText>
          </View>
        </View>
        <View style={styles.card}>
          <GameText style={styles.section}>AUDIO & FEEDBACK</GameText>
          <SettingRow
            label="MUSIC"
            value={settings.musicEnabled ? "ON" : "OFF"}
            onPress={() => update({ musicEnabled: !settings.musicEnabled })}
          />
          <SettingRow
            label="SOUND EFFECTS"
            value={settings.sfxEnabled ? "ON" : "OFF"}
            onPress={() => update({ sfxEnabled: !settings.sfxEnabled })}
          />
          <SettingRow
            label="VIBRATION"
            value={settings.vibrationEnabled ? "ON" : "OFF"}
            onPress={() =>
              update({ vibrationEnabled: !settings.vibrationEnabled })
            }
          />
        </View>
        <View style={styles.card}>
          <GameText style={styles.section}>TILT CONTROL</GameText>
          <View style={styles.sliderHeader}>
            <GameText style={styles.label}>SENSITIVITY</GameText>
            <GameText style={styles.value}>{sensitivityLabel}</GameText>
          </View>
          <View style={styles.sliderRow}>
            <Pressable
              style={styles.adjust}
              onPress={() =>
                update({
                  tiltSensitivity: Math.max(1, settings.tiltSensitivity - 0.15),
                })
              }
            >
              <GameText style={styles.adjustText}>−</GameText>
            </Pressable>
            <View style={styles.track}>
              <View
                style={[
                  styles.fill,
                  { width: `${((settings.tiltSensitivity - 1) / 2.5) * 100}%` },
                ]}
              />
            </View>
            <Pressable
              style={styles.adjust}
              onPress={() =>
                update({
                  tiltSensitivity: Math.min(
                    3.5,
                    settings.tiltSensitivity + 0.15,
                  ),
                })
              }
            >
              <GameText style={styles.adjustText}>+</GameText>
            </Pressable>
          </View>
          <Pressable onPress={calibrate} style={styles.calibrate}>
            <GameText style={styles.calibrateText}>
              CALIBRATE TILT TO CENTRE
            </GameText>
          </Pressable>
          <GameText style={styles.help}>
            Hold your phone in your preferred neutral position, then tap
            calibrate before a run.
          </GameText>
        </View>
        <Pressable onPress={() => router.back()} style={styles.primary}>
          <GameText style={styles.primaryText}>DONE</GameText>
          <GameText style={styles.primaryArrow}>→</GameText>
        </Pressable>
      </View>
    </ScreenContainer>
  );
}

function SettingRow({
  label,
  value,
  onPress,
}: {
  label: string;
  value: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={styles.row}>
      <GameText style={styles.label}>{label}</GameText>
      <GameText style={styles.value}>{value}</GameText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#101936", padding: 20 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 24,
  },
  back: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: "#FFFFFF22",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#1B2750",
  },
  backText: { color: "#FFF4D6", fontSize: 25, fontWeight: "800" },
  kicker: {
    color: "#B8F34A",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 2,
  },
  title: { color: "#FFF4D6", fontSize: 30, fontWeight: "900", marginTop: 4 },
  card: {
    borderRadius: 20,
    padding: 16,
    backgroundColor: "#1B2750F2",
    borderWidth: 1,
    borderColor: "#FFFFFF18",
    marginBottom: 14,
  },
  section: {
    color: "#31B7FF",
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1.7,
    marginBottom: 8,
  },
  row: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: "#FFFFFF12",
  },
  label: {
    color: "#FFF4D6",
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 1,
  },
  value: {
    color: "#B8F34A",
    fontSize: 13,
    fontWeight: "900",
    letterSpacing: 1,
  },
  sliderHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 8,
  },
  sliderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginVertical: 14,
  },
  track: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#A8B2D855",
    overflow: "hidden",
  },
  fill: { height: 6, borderRadius: 3, backgroundColor: "#31B7FF" },
  adjust: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#101936",
    alignItems: "center",
    justifyContent: "center",
  },
  adjustText: { color: "#FFF4D6", fontSize: 22, fontWeight: "900" },
  calibrate: {
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
    backgroundColor: "#31B7FF",
  },
  calibrateText: {
    color: "#101936",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.2,
  },
  help: { color: "#A8B2D8", fontSize: 11, lineHeight: 16, marginTop: 10 },
  primary: {
    marginTop: "auto",
    minHeight: 54,
    borderRadius: 16,
    backgroundColor: "#FF6B5E",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
  },
  primaryText: {
    color: "#101936",
    fontSize: 13,
    fontWeight: "900",
    letterSpacing: 1.4,
  },
  primaryArrow: { color: "#101936", fontSize: 24, fontWeight: "900" },
});
