import AsyncStorage from "@react-native-async-storage/async-storage";

export const SETTINGS_KEY = "fast-drop-settings";
export type GameSettings = {
  musicEnabled: boolean;
  sfxEnabled: boolean;
  vibrationEnabled: boolean;
  tiltSensitivity: number;
  tiltOffset: number;
};

export const DEFAULT_SETTINGS: GameSettings = {
  musicEnabled: true,
  sfxEnabled: true,
  vibrationEnabled: true,
  tiltSensitivity: 2.35,
  tiltOffset: 0,
};

export async function loadGameSettings(): Promise<GameSettings> {
  try {
    const raw = await AsyncStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      tiltSensitivity: Math.min(
        3.5,
        Math.max(
          1,
          Number(parsed.tiltSensitivity) || DEFAULT_SETTINGS.tiltSensitivity,
        ),
      ),
      tiltOffset: Math.min(
        0.65,
        Math.max(-0.65, Number(parsed.tiltOffset) || 0),
      ),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveGameSettings(settings: GameSettings) {
  await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}
