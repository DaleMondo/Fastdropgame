import AsyncStorage from "@react-native-async-storage/async-storage";
import { Accelerometer } from "expo-sensors";
import * as Haptics from "expo-haptics";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import {
  setAudioModeAsync,
  setIsAudioActiveAsync,
  useAudioPlayer,
} from "expo-audio";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { startOAuthLogin } from "@/constants/oauth";
import { useAuth } from "@/hooks/use-auth";
import { trpc } from "@/lib/trpc";
import {
  ActivityIndicator,
  LayoutChangeEvent,
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import Svg, {
  Circle,
  Defs,
  G,
  Line,
  LinearGradient,
  Path,
  Rect,
  Stop,
  Text as SvgText,
} from "react-native-svg";

import { BallArt } from "@/components/ball-art";
import { GameText } from "@/components/game-text";
import { ScreenContainer } from "@/components/screen-container";
import { getBallSkin, type BallSkin } from "@/lib/game/shop";
import {
  DEFAULT_SETTINGS,
  loadGameSettings,
  type GameSettings,
} from "@/lib/game/settings";
import {
  DANGER_RATIO,
  formatScore,
  getRemainingBoostSeconds,
  getRemainingSlowSeconds,
  isBombActive,
  isBoostActive,
  isInLowZone,
  isSlowActive,
  mapAccelerometerToSteer,
  LEDGE_HEIGHT,
  PLAYER_RADIUS,
  type GameState,
  createInitialGame,
  stepGame,
} from "@/lib/game/engine";

const BEST_SCORE_KEY = "ledge-drop-best-score";
const POINTS_BANK_KEY = "ledge-drop-points-bank";
const SELECTED_BALL_KEY = "ledge-drop-selected-ball";
const CONTROL_MODE_KEY = "fast-drop-control-mode";
const TUTORIAL_SEEN_KEY = "fast-drop-tutorial-seen";
const GUEST_ID_KEY = "fast-drop-guest-id";
const TEST_STARTING_POINTS = 100000;

type Phase = "title" | "playing" | "paused" | "gameover";
type SensorStatus = "checking" | "ready" | "unavailable" | "android-only";
type ControlMode = "tilt" | "arrows";

function createGuestId() {
  return `guest_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 14)}`;
}

function Football({
  x,
  y,
  rotation,
  boost,
  radius,
  skin,
}: {
  x: number;
  y: number;
  rotation: number;
  boost: boolean;
  radius: number;
  skin: BallSkin;
}) {
  const displayRadius = skin.shape === "tennis" ? radius * 0.7 : radius;
  const scale = displayRadius / PLAYER_RADIUS;
  return (
    <G
      transform={`translate(${x} ${y}) rotate(${(rotation * 180) / Math.PI}) scale(${scale})`}
    >
      {boost ? (
        <G>
          <Circle r={29} fill="#FF6B5E" opacity={0.18} />
          <Path
            d="M-10 10 C-16 19 -10 27 0 32 C-3 25 5 23 7 16 C11 22 14 25 13 30 C20 20 15 10 8 5 C9 12 5 16 1 19 C4 12 0 7 -3 3 C-4 9 -7 11 -10 10Z"
            fill="#FF3B2F"
            opacity={0.98}
          />
          <Path
            d="M-5 13 C-9 19 -5 24 1 27 C0 22 5 20 6 15 C9 20 10 22 9 24 C13 17 9 12 5 9 C5 13 2 16 0 17 C2 13 0 10 -1 8 C-2 11 -3 13 -5 13Z"
            fill="#FFE45E"
          />
        </G>
      ) : null}
      <BallArt ball={skin} artScale={PLAYER_RADIUS / 45} />
    </G>
  );
}

function Playfield({
  game,
  width,
  height,
  skin,
}: {
  game: GameState;
  width: number;
  height: number;
  skin: BallSkin;
}) {
  const dangerY = height * DANGER_RATIO;
  const lowY = height * 0.72;
  const bombActive = isBombActive(game);
  const visibleLedges = game.ledges.filter((ledge) => {
    const y = ledge.y - game.cameraY;
    return !bombActive && y > -40 && y < height + 50;
  });
  const visiblePowerUps = game.powerUps.filter((powerUp) => {
    const y = powerUp.y - game.cameraY;
    return !powerUp.taken && y > -50 && y < height + 50;
  });
  const boost = isBoostActive(game);

  return (
    <Svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={StyleSheet.absoluteFill}
    >
      <Defs>
        <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#101936" />
          <Stop offset="0.55" stopColor="#182553" />
          <Stop offset="1" stopColor="#263362" />
        </LinearGradient>
        <LinearGradient id="ledge" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.34" />
          <Stop offset="0.4" stopColor="#FFFFFF" stopOpacity="0" />
          <Stop offset="1" stopColor="#000000" stopOpacity="0.18" />
        </LinearGradient>
      </Defs>
      <Rect width={width} height={height} fill="url(#sky)" />
      <Circle
        cx={width * 0.14}
        cy={height * 0.25}
        r={120}
        fill="#8C6BFF"
        opacity={0.1}
      />
      <Circle
        cx={width * 0.93}
        cy={height * 0.64}
        r={160}
        fill="#31B7FF"
        opacity={0.08}
      />
      <Line
        x1={0}
        y1={lowY}
        x2={width}
        y2={lowY}
        stroke="#B8F34A"
        strokeWidth={1.5}
        strokeDasharray="8 9"
        opacity={0.45}
      />
      <SvgText
        x={18}
        y={lowY - 10}
        fill="#B8F34A"
        fontSize={10}
        fontWeight="700"
        letterSpacing={1.4}
      >
        LOW ZONE
      </SvgText>
      <Rect
        x={0}
        y={0}
        width={width}
        height={dangerY}
        fill="#FF3B5C"
        opacity={0.12}
      />
      <Line
        x1={0}
        y1={dangerY}
        x2={width}
        y2={dangerY}
        stroke="#FF6B5E"
        strokeWidth={2}
        opacity={0.9}
      />
      <SvgText
        x={width - 18}
        y={dangerY - 10}
        fill="#FF9A8D"
        fontSize={10}
        fontWeight="700"
        textAnchor="end"
        letterSpacing={1.2}
      >
        DANGER
      </SvgText>
      {visibleLedges.map((ledge) => {
        const y = ledge.y - game.cameraY;
        const holeEnd = ledge.gapStart + ledge.gapWidth;
        const leftWidth = Math.max(0, ledge.gapStart - ledge.x);
        const rightWidth = Math.max(0, ledge.x + ledge.width - holeEnd);
        return (
          <G key={ledge.id}>
            <Rect
              x={ledge.x - 5}
              y={y + 6}
              width={ledge.width + 10}
              height={LEDGE_HEIGHT + 8}
              rx={6}
              fill="#070D25"
              opacity={0.36}
            />
            <Rect
              x={ledge.x}
              y={y}
              width={leftWidth}
              height={LEDGE_HEIGHT}
              rx={5}
              fill={ledge.color}
            />
            <Rect
              x={holeEnd}
              y={y}
              width={rightWidth}
              height={LEDGE_HEIGHT}
              rx={5}
              fill={ledge.color}
            />
            <Rect
              x={ledge.x}
              y={y}
              width={leftWidth}
              height={4}
              rx={2}
              fill="url(#ledge)"
              opacity={0.72}
            />
            <Rect
              x={holeEnd}
              y={y}
              width={rightWidth}
              height={4}
              rx={2}
              fill="url(#ledge)"
              opacity={0.72}
            />
          </G>
        );
      })}
      {visiblePowerUps.map((powerUp) => {
        const y = powerUp.y - game.cameraY;
        const isClear = powerUp.kind === "clear";
        const isSlow = powerUp.kind === "slow";
        const isBomb = powerUp.kind === "bomb";
        const color = isBomb
          ? "#FF4D5E"
          : isClear
            ? "#D48CFF"
            : isSlow
              ? "#5BE7FF"
              : "#FFE45E";
        return (
          <G key={powerUp.id}>
            <Circle cx={powerUp.x} cy={y} r={27} fill={color} opacity={0.16} />
            <Circle
              cx={powerUp.x}
              cy={y}
              r={18}
              fill={color}
              stroke="#FFF4D6"
              strokeWidth={2}
            />
            {isBomb ? (
              <G>
                <Circle cx={powerUp.x} cy={y + 3} r={11} fill="#171526" />
                <Path
                  d={`M${powerUp.x - 8} ${y - 7} C${powerUp.x - 15} ${y - 16} ${powerUp.x - 2} ${y - 18} ${powerUp.x + 2} ${y - 11}`}
                  fill="none"
                  stroke="#171526"
                  strokeWidth={3}
                  strokeLinecap="round"
                />
                <Path
                  d={`M${powerUp.x + 1} ${y - 13} L${powerUp.x + 7} ${y - 19} M${powerUp.x + 3} ${y - 12} L${powerUp.x + 11} ${y - 14}`}
                  stroke="#FFE45E"
                  strokeWidth={2.5}
                  strokeLinecap="round"
                />
                <Circle cx={powerUp.x - 4} cy={y + 1} r={2.5} fill="#FF6B5E" />
                <Circle cx={powerUp.x + 4} cy={y + 8} r={2} fill="#FF6B5E" />
              </G>
            ) : isClear ? (
              <G>
                <Line
                  x1={powerUp.x - 10}
                  y1={y - 8}
                  x2={powerUp.x + 10}
                  y2={y - 8}
                  stroke="#4C236B"
                  strokeWidth={3}
                  strokeLinecap="round"
                />
                <Line
                  x1={powerUp.x - 10}
                  y1={y}
                  x2={powerUp.x + 10}
                  y2={y}
                  stroke="#4C236B"
                  strokeWidth={3}
                  strokeLinecap="round"
                />
                <Line
                  x1={powerUp.x - 10}
                  y1={y + 8}
                  x2={powerUp.x + 10}
                  y2={y + 8}
                  stroke="#4C236B"
                  strokeWidth={3}
                  strokeLinecap="round"
                />
                <Path
                  d={`M${powerUp.x - 11} ${y + 12} L${powerUp.x + 11} ${y - 12}`}
                  stroke="#FFF4D6"
                  strokeWidth={3}
                  strokeLinecap="round"
                />
              </G>
            ) : isSlow ? (
              <G>
                <Line
                  x1={powerUp.x}
                  y1={y - 10}
                  x2={powerUp.x}
                  y2={y + 8}
                  stroke="#075985"
                  strokeWidth={4}
                  strokeLinecap="round"
                />
                <Path
                  d={`M${powerUp.x - 9} ${y + 2} L${powerUp.x} ${y + 12} L${powerUp.x + 9} ${y + 2}`}
                  fill="none"
                  stroke="#075985"
                  strokeWidth={4}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </G>
            ) : (
              <Path
                d={`M${powerUp.x + 4} ${y - 12} L${powerUp.x - 5} ${y - 1} L${powerUp.x + 1} ${y - 1} L${powerUp.x - 5} ${y + 12} L${powerUp.x + 10} ${y - 5} L${powerUp.x + 4} ${y - 5}Z`}
                fill="#9A6511"
              />
            )}
          </G>
        );
      })}
      {bombActive ? (
        <G>
          <Rect width={width} height={height} fill="#FF2D55" opacity={0.32} />
          <Circle
            cx={width / 2}
            cy={height / 2}
            r={Math.min(width, height) * 0.42}
            fill="none"
            stroke="#31B7FF"
            strokeWidth={12}
            opacity={0.42}
          />
          <Circle
            cx={width / 2}
            cy={height / 2}
            r={Math.min(width, height) * 0.32}
            fill="none"
            stroke="#FF4D9D"
            strokeWidth={10}
            opacity={0.52}
          />
          <Circle
            cx={width / 2}
            cy={height / 2}
            r={Math.min(width, height) * 0.29}
            fill="#FF7A45"
            opacity={0.4}
          />
          <Circle
            cx={width / 2}
            cy={height / 2}
            r={Math.min(width, height) * 0.18}
            fill="#FFE45E"
            opacity={0.68}
          />
          <Circle
            cx={width / 2}
            cy={height / 2}
            r={Math.min(width, height) * 0.1}
            fill="#FFF4D6"
            opacity={0.9}
          />
          <Line
            x1={width * 0.08}
            y1={height * 0.18}
            x2={width * 0.39}
            y2={height * 0.4}
            stroke="#B8F34A"
            strokeWidth={8}
            strokeLinecap="round"
          />
          <Line
            x1={width * 0.92}
            y1={height * 0.18}
            x2={width * 0.61}
            y2={height * 0.4}
            stroke="#8C6BFF"
            strokeWidth={8}
            strokeLinecap="round"
          />
          <Line
            x1={width * 0.06}
            y1={height * 0.82}
            x2={width * 0.39}
            y2={height * 0.6}
            stroke="#31B7FF"
            strokeWidth={8}
            strokeLinecap="round"
          />
          <Line
            x1={width * 0.94}
            y1={height * 0.82}
            x2={width * 0.61}
            y2={height * 0.6}
            stroke="#FF4D9D"
            strokeWidth={8}
            strokeLinecap="round"
          />
          <Line
            x1={width * 0.5}
            y1={height * 0.04}
            x2={width * 0.5}
            y2={height * 0.34}
            stroke="#FFE45E"
            strokeWidth={7}
            strokeLinecap="round"
          />
          <Line
            x1={width * 0.5}
            y1={height * 0.96}
            x2={width * 0.5}
            y2={height * 0.66}
            stroke="#FF7A45"
            strokeWidth={7}
            strokeLinecap="round"
          />
          <SvgText
            x={width / 2}
            y={height * 0.56}
            fill="#FFF4D6"
            fontSize={36}
            fontWeight="900"
            textAnchor="middle"
            letterSpacing={5}
          >
            BOOM!
          </SvgText>
        </G>
      ) : null}
      <Football
        x={game.player.x}
        y={game.player.y - game.cameraY}
        rotation={game.player.rotation}
        boost={boost}
        radius={game.player.radius}
        skin={skin}
      />
    </Svg>
  );
}

function Pill({
  children,
  color = "#A8B2D8",
}: {
  children: React.ReactNode;
  color?: string;
}) {
  return (
    <View style={[styles.pill, { borderColor: `${color}55` }]}>
      <GameText style={[styles.pillText, { color }]}>{children}</GameText>
    </View>
  );
}

export default function HomeScreen() {
  useEffect(() => {
    if (Platform.OS === "web") return;
    activateKeepAwakeAsync("fast-drop").catch(() => undefined);
    return () => {
      deactivateKeepAwake("fast-drop").catch(() => undefined);
    };
  }, []);
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const musicPlayer = useAudioPlayer(
    require("../../assets/audio/fast-drop-theme.mp3"),
  );
  const rollPlayer = useAudioPlayer(require("../../assets/audio/roll.wav"));
  const landPlayer = useAudioPlayer(require("../../assets/audio/land.wav"));
  const pickupPlayer = useAudioPlayer(require("../../assets/audio/pickup.wav"));
  const clearPlayer = useAudioPlayer(require("../../assets/audio/clear.wav"));
  const explosionPlayer = useAudioPlayer(
    require("../../assets/audio/explosion.wav"),
  );
  const pausePlayer = useAudioPlayer(require("../../assets/audio/pause.wav"));
  const resumePlayer = useAudioPlayer(require("../../assets/audio/resume.wav"));
  const gameoverPlayer = useAudioPlayer(
    require("../../assets/audio/gameover.wav"),
  );
  const menuPlayer = useAudioPlayer(require("../../assets/audio/menu.wav"));
  const gameRef = useRef<GameState | null>(null);
  const frameRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastFrameRef = useRef<number | null>(null);
  const tiltRef = useRef(0);
  const sensorTiltRef = useRef(0);
  const manualTiltRef = useRef(0);
  const mountedRef = useRef(true);
  const [phase, setPhase] = useState<Phase>("title");
  const [game, setGame] = useState<GameState | null>(null);
  const [bestScore, setBestScore] = useState(0);
  const [bankPoints, setBankPoints] = useState(0);
  const [selectedBallId, setSelectedBallId] = useState("classic");
  const [controlMode, setControlMode] = useState<ControlMode>(
    Platform.OS === "web" ? "arrows" : "tilt",
  );
  const [gameSettings, setGameSettings] =
    useState<GameSettings>(DEFAULT_SETTINGS);
  const [showTutorial, setShowTutorial] = useState(false);
  const [guestId, setGuestId] = useState(() => createGuestId());
  const [sensorStatus, setSensorStatus] = useState<SensorStatus>(
    Platform.OS === "web" ? "android-only" : "checking",
  );
  const [tiltLevel, setTiltLevel] = useState(0);
  const [playfield, setPlayfield] = useState({
    width: windowWidth,
    height: windowHeight,
  });
  const [notice, setNotice] = useState("");
  const { user, isAuthenticated } = useAuth();
  const submitScoreMutation = trpc.leaderboard.submit.useMutation();
  const trackAnalyticsMutation = trpc.analytics.track.useMutation();
  const gameWidth = Math.max(playfield.width, windowWidth, 320);
  const gameHeight = Math.max(playfield.height, windowHeight, 568);

  useEffect(() => {
    musicPlayer.loop = true;
    setAudioModeAsync({
      playsInSilentMode: true,
      interruptionModeAndroid: "duckOthers",
      shouldPlayInBackground: false,
    }).catch(() => undefined);
    setIsAudioActiveAsync(true).catch(() => undefined);
    mountedRef.current = true;
    Promise.all([
      AsyncStorage.getItem(BEST_SCORE_KEY),
      AsyncStorage.getItem(POINTS_BANK_KEY),
      AsyncStorage.getItem(SELECTED_BALL_KEY),
      AsyncStorage.getItem(CONTROL_MODE_KEY),
      AsyncStorage.getItem(TUTORIAL_SEEN_KEY),
      AsyncStorage.getItem(GUEST_ID_KEY),
    ]).then(
      ([
        bestValue,
        pointsValue,
        selectedValue,
        controlValue,
        tutorialValue,
        guestValue,
      ]) => {
        if (!mountedRef.current) return;
        if (bestValue) setBestScore(Number(bestValue));
        const persistedPoints = pointsValue === null ? 0 : Number(pointsValue);
        const seededPoints = Math.max(TEST_STARTING_POINTS, persistedPoints);
        setBankPoints(seededPoints);
        if (seededPoints !== persistedPoints)
          AsyncStorage.setItem(POINTS_BANK_KEY, String(seededPoints)).catch(
            () => undefined,
          );
        if (selectedValue) setSelectedBallId(selectedValue);
        if (controlValue === "tilt" || controlValue === "arrows")
          setControlMode(controlValue);
        if (!tutorialValue) setShowTutorial(true);
        const persistedGuestId = guestValue ?? guestId;
        setGuestId(persistedGuestId);
        if (!guestValue)
          AsyncStorage.setItem(GUEST_ID_KEY, persistedGuestId).catch(
            () => undefined,
          );
      },
    );
    loadGameSettings().then(setGameSettings);
    return () => {
      mountedRef.current = false;
    };
  }, [guestId, musicPlayer]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      Promise.all([
        AsyncStorage.getItem(POINTS_BANK_KEY),
        AsyncStorage.getItem(SELECTED_BALL_KEY),
        AsyncStorage.getItem(CONTROL_MODE_KEY),
      ]).then(([pointsValue, selectedValue, controlValue]) => {
        if (!active) return;
        const persistedPoints = pointsValue === null ? 0 : Number(pointsValue);
        const seededPoints = Math.max(TEST_STARTING_POINTS, persistedPoints);
        setBankPoints(seededPoints);
        if (seededPoints !== persistedPoints)
          AsyncStorage.setItem(POINTS_BANK_KEY, String(seededPoints)).catch(
            () => undefined,
          );
        if (selectedValue) setSelectedBallId(selectedValue);
        if (controlValue === "tilt" || controlValue === "arrows")
          setControlMode(controlValue);
      });
      return () => {
        active = false;
      };
    }, []),
  );

  useEffect(() => {
    let subscription: { remove: () => void } | undefined;
    let cancelled = false;
    const connectSensor = async () => {
      if (Platform.OS === "web") {
        if (mountedRef.current) setSensorStatus("android-only");
        return;
      }

      try {
        const available = await Accelerometer.isAvailableAsync();
        if (!available || cancelled) {
          if (mountedRef.current) setSensorStatus("unavailable");
          return;
        }

        const existingPermission = await Accelerometer.getPermissionsAsync();
        if (!existingPermission.granted) {
          const requestedPermission =
            await Accelerometer.requestPermissionsAsync();
          if (!requestedPermission.granted || cancelled) {
            if (mountedRef.current) setSensorStatus("unavailable");
            return;
          }
        }

        Accelerometer.setUpdateInterval(120);
        subscription = Accelerometer.addListener(({ x }) => {
          const nextTilt = mapAccelerometerToSteer(
            x,
            gameSettings.tiltSensitivity,
            gameSettings.tiltOffset,
          );
          sensorTiltRef.current = nextTilt;
          setTiltLevel(nextTilt);
          if (mountedRef.current) setSensorStatus("ready");
        });
        if (mountedRef.current) setSensorStatus("ready");
      } catch {
        if (mountedRef.current) setSensorStatus("unavailable");
      }
    };
    connectSensor();
    return () => {
      cancelled = true;
      subscription?.remove();
    };
  }, [gameSettings.tiltOffset, gameSettings.tiltSensitivity]);

  useEffect(() => {
    // Web builds and devices without an accelerometer must remain playable.
    // Do not leave the ball in tilt mode with no input to drive it through gaps.
    if (
      Platform.OS === "web" ||
      sensorStatus === "unavailable" ||
      sensorStatus === "android-only"
    ) {
      setControlMode("arrows");
      tiltRef.current = manualTiltRef.current;
    }
  }, [sensorStatus]);

  const setManualSteer = useCallback(
    (value: number) => {
      manualTiltRef.current = value;
      if (controlMode === "arrows") tiltRef.current = value;
    },
    [controlMode],
  );

  const toggleControlMode = useCallback(() => {
    const nextMode: ControlMode = controlMode === "tilt" ? "arrows" : "tilt";
    setControlMode(nextMode);
    tiltRef.current =
      nextMode === "tilt" ? sensorTiltRef.current : manualTiltRef.current;
    AsyncStorage.setItem(CONTROL_MODE_KEY, nextMode).catch(() => undefined);
  }, [controlMode]);

  useEffect(() => {
    if (!guestId) return;
    trackAnalyticsMutation.mutate({ eventType: "app_open", guestId });
  }, [guestId, trackAnalyticsMutation]);

  const saveBest = useCallback(
    (score: number) => {
      if (score <= bestScore) return;
      setBestScore(score);
      AsyncStorage.setItem(BEST_SCORE_KEY, String(Math.floor(score))).catch(
        () => undefined,
      );
    },
    [bestScore],
  );

  const playEffect = useCallback(
    (player: { seekTo: (seconds: number) => void; play: () => void }) => {
      if (!gameSettings.sfxEnabled) return;
      try {
        player.seekTo(0);
        player.play();
      } catch {
        // Audio is optional; gameplay continues silently when unavailable.
      }
    },
    [gameSettings.sfxEnabled],
  );

  const startRun = useCallback(() => {
    const nextGame = createInitialGame(gameWidth, gameHeight);
    tiltRef.current = 0;
    setTiltLevel(0);
    setShowTutorial(false);
    gameRef.current = nextGame;
    setGame(nextGame);
    setNotice("");
    setPhase("playing");
    trackAnalyticsMutation.mutate({
      eventType: "run_started",
      guestId: isAuthenticated ? undefined : guestId,
    });
    musicPlayer.volume = gameSettings.musicEnabled ? 0.16 : 0;
    if (gameSettings.musicEnabled) musicPlayer.play();
    playEffect(menuPlayer);
    playEffect(rollPlayer);
    lastFrameRef.current = null;
  }, [
    menuPlayer,
    musicPlayer,
    playEffect,
    gameHeight,
    gameWidth,
    rollPlayer,
    gameSettings.musicEnabled,
    isAuthenticated,
    guestId,
    trackAnalyticsMutation,
  ]);

  const endRun = useCallback(
    (score: number) => {
      saveBest(score);
      const earned = Math.max(0, Math.floor(score));
      setBankPoints((previous) => {
        const next = previous + earned;
        AsyncStorage.setItem(POINTS_BANK_KEY, String(next)).catch(
          () => undefined,
        );
        return next;
      });
      musicPlayer.pause();
      playEffect(landPlayer);
      playEffect(gameoverPlayer);
      const finalScore = Math.floor(score);
      const finalLevel = gameRef.current?.level ?? 1;
      submitScoreMutation.mutate({
        score: finalScore,
        level: finalLevel,
        guestId: isAuthenticated ? undefined : guestId,
      });
      trackAnalyticsMutation.mutate({
        eventType: "run_completed",
        guestId: isAuthenticated ? undefined : guestId,
        score: finalScore,
        level: finalLevel,
      });
      setPhase("gameover");
      setNotice("The ball reached the danger line.");
      if (Platform.OS !== "web" && gameSettings.vibrationEnabled)
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(
          () => undefined,
        );
    },
    [
      gameoverPlayer,
      isAuthenticated,
      landPlayer,
      musicPlayer,
      playEffect,
      saveBest,
      submitScoreMutation,
      trackAnalyticsMutation,
      guestId,
      gameSettings.vibrationEnabled,
    ],
  );

  const gameLoopContextRef = useRef<{
    controlMode: ControlMode;
    width: number;
    height: number;
    musicPlayer: typeof musicPlayer;
    pickupPlayer: typeof pickupPlayer;
    clearPlayer: typeof clearPlayer;
    explosionPlayer: typeof explosionPlayer;
    playEffect: typeof playEffect;
    endRun: typeof endRun;
  } | null>(null);
  gameLoopContextRef.current = {
    controlMode,
    width: gameWidth,
    height: gameHeight,
    musicPlayer,
    pickupPlayer,
    clearPlayer,
    explosionPlayer,
    playEffect,
    endRun,
  };

  useEffect(() => {
    if (phase !== "playing") {
      if (frameRef.current !== null) clearInterval(frameRef.current);
      frameRef.current = null;
      return;
    }

    const tick = (timestamp: number) => {
      const context = gameLoopContextRef.current;
      if (!context) return;
      const previous = lastFrameRef.current ?? timestamp;
      const dt = (timestamp - previous) / 1000;
      lastFrameRef.current = timestamp;
      const current = gameRef.current;
      if (current) {
        const tilt =
          context.controlMode === "tilt"
            ? sensorTiltRef.current
            : manualTiltRef.current;
        const result = stepGame(
          current,
          tilt,
          dt,
          context.width,
          context.height,
        );
        gameRef.current = result.state;
        setGame(result.state);
        const stageIntensity = Math.min(
          0.34,
          0.16 + ((result.state.level - 1) / 99) * 0.18,
        );
        try {
          context.musicPlayer.volume = stageIntensity;
        } catch {
          // Audio is optional; never allow a player failure to stop physics.
        }
        if (result.event === "powerup") {
          context.playEffect(context.pickupPlayer);
          setNotice("SMALL + FAST!");
          if (Platform.OS !== "web")
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(
              () => undefined,
            );
        } else if (result.event === "clear") {
          context.playEffect(context.clearPlayer);
          setNotice("FOUR LEDGES CLEARED!");
          if (Platform.OS !== "web")
            Haptics.notificationAsync(
              Haptics.NotificationFeedbackType.Success,
            ).catch(() => undefined);
        } else if (result.event === "slow") {
          context.playEffect(context.pickupPlayer);
          setNotice("SCREEN SLOWED FOR 5 SECONDS!");
          if (Platform.OS !== "web")
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(
              () => undefined,
            );
        } else if (result.event === "bomb") {
          context.playEffect(context.explosionPlayer);
          setNotice("BOOM! LEDGES CLEARED FOR 1 SECOND!");
          if (Platform.OS !== "web")
            Haptics.notificationAsync(
              Haptics.NotificationFeedbackType.Success,
            ).catch(() => undefined);
        } else if (result.event === "gameover") {
          context.endRun(result.state.score);
          return;
        } else if (
          result.state.powerUntil <= result.state.elapsed &&
          current.powerUntil > current.elapsed
        ) {
          setNotice("");
        }
      }
    };

    frameRef.current = setInterval(() => tick(Date.now()), 16);
    return () => {
      if (frameRef.current !== null) clearInterval(frameRef.current);
      frameRef.current = null;
    };
  }, [phase]);

  const togglePause = useCallback(() => {
    if (phase === "paused") {
      playEffect(resumePlayer);
      musicPlayer.play();
      setPhase("playing");
    } else {
      playEffect(pausePlayer);
      musicPlayer.pause();
      setPhase("paused");
    }
  }, [musicPlayer, pausePlayer, phase, playEffect, resumePlayer]);

  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    if (
      width > 0 &&
      height > 0 &&
      (width !== playfield.width || height !== playfield.height)
    ) {
      setPlayfield({ width, height });
    }
  };

  const currentGame =
    game ??
    (phase === "title"
      ? createInitialGame(gameWidth, gameHeight, 7)
      : null);
  const isLive = phase === "playing" || phase === "paused";
  const compactMenu = gameHeight < 900 || gameWidth < 380;
  const narrowMenu = gameWidth < 360;
  const tinyMenu = gameHeight < 760;

  return (
    <ScreenContainer
      edges={["top", "bottom", "left", "right"]}
      containerClassName="bg-[#101936]"
      safeAreaClassName="bg-[#101936]"
    >
      <View style={styles.root} onLayout={onLayout}>
        {currentGame ? (
          <Playfield
            game={currentGame}
            width={gameWidth}
            height={gameHeight}
            skin={getBallSkin(selectedBallId)}
          />
        ) : null}

        {isLive ? (
          <View style={[styles.hud, { pointerEvents: "box-none" }]}>
            <View style={styles.hudRow}>
              <View>
                <GameText style={styles.hudLabel}>SCORE</GameText>
                <GameText style={styles.scoreText}>
                  {formatScore(currentGame?.score ?? 0)}
                </GameText>
              </View>
              <View style={styles.hudRight}>
                <Pill
                  color={
                    isInLowZone(
                      currentGame ?? createInitialGame(1, 1),
                      gameHeight,
                    )
                      ? "#B8F34A"
                      : "#A8B2D8"
                  }
                >
                  {isInLowZone(
                    currentGame ?? createInitialGame(1, 1),
                    gameHeight,
                  )
                    ? "LOW ZONE +"
                    : "KEEP DROPPING"}
                </Pill>
                <Pressable style={styles.pauseButton} onPress={togglePause}>
                  <GameText style={styles.pauseText}>
                    {phase === "paused" ? "▶" : "Ⅱ"}
                  </GameText>
                </Pressable>
              </View>
            </View>
            <View style={styles.speedRow}>
              <GameText style={styles.speedLabel}>
                SCROLL {Math.round(currentGame?.scrollSpeed ?? 0)} PX/S
              </GameText>
              {isBoostActive(currentGame ?? createInitialGame(1, 1)) ? (
                <GameText style={styles.boostText}>
                  ⚡{" "}
                  {getRemainingBoostSeconds(
                    currentGame ?? createInitialGame(1, 1),
                  ).toFixed(1)}
                  S
                </GameText>
              ) : null}
              {isSlowActive(currentGame ?? createInitialGame(1, 1)) ? (
                <GameText style={styles.slowText}>
                  ↓{" "}
                  {getRemainingSlowSeconds(
                    currentGame ?? createInitialGame(1, 1),
                  ).toFixed(1)}
                  S
                </GameText>
              ) : null}
            </View>
          </View>
        ) : null}

        {notice && phase === "playing" ? (
          <View style={[styles.notice, { pointerEvents: "none" }]}>
            <GameText style={styles.noticeText}>{notice}</GameText>
          </View>
        ) : null}

        {isLive ? (
          <View style={styles.controlDock}>
            <Pressable onPress={toggleControlMode} style={styles.tiltStatus}>
              <GameText style={styles.sensorHint}>
                {controlMode === "tilt"
                  ? sensorStatus === "ready"
                    ? "TILT TO STEER · TAP FOR ARROWS"
                    : "TILT UNAVAILABLE · TAP FOR ARROWS"
                  : "ARROWS ACTIVE · TAP FOR TILT"}
              </GameText>
              {controlMode === "tilt" ? (
                <View style={styles.tiltTrack}>
                  <View
                    style={[
                      styles.tiltCenter,
                      { left: `${50 + tiltLevel * 42}%` },
                    ]}
                  />
                </View>
              ) : null}
            </Pressable>
            {controlMode === "arrows" ? (
              <View style={styles.arrowRow}>
                <Pressable
                  onPressIn={() => setManualSteer(-1)}
                  onPressOut={() => setManualSteer(0)}
                  style={({ pressed }) => [
                    styles.arrowButton,
                    pressed && styles.arrowButtonPressed,
                  ]}
                >
                  <GameText style={styles.arrowText}>←</GameText>
                </Pressable>
                <Pressable
                  onPressIn={() => setManualSteer(1)}
                  onPressOut={() => setManualSteer(0)}
                  style={({ pressed }) => [
                    styles.arrowButton,
                    pressed && styles.arrowButtonPressed,
                  ]}
                >
                  <GameText style={styles.arrowText}>→</GameText>
                </Pressable>
              </View>
            ) : null}
          </View>
        ) : null}

        {phase === "title" ? (
          <View
            style={[
              styles.overlay,
              compactMenu && styles.overlayCompact,
              narrowMenu && styles.overlayNarrow,
              tinyMenu && styles.overlayTiny,
            ]}
          >
            <View
              style={[styles.brandMark, compactMenu && styles.brandMarkCompact]}
            >
              <GameText style={styles.brandBall}>◈</GameText>
            </View>
            <GameText
              style={[styles.kicker, compactMenu && styles.kickerCompact]}
            >
              NEON STADIUM ARCADE
            </GameText>
            <GameText
              style={[styles.title, compactMenu && styles.titleCompact]}
            >
              FAST{`\n`}DROP
            </GameText>
            <GameText
              style={[styles.subtitle, compactMenu && styles.subtitleCompact]}
            >
              One way down. Fast choices. Chase the drop.
            </GameText>
            <View style={styles.stickerRow}>
              <View style={[styles.sticker, styles.hardestSticker]}>
                <GameText style={styles.stickerText}>HARDEST GAME EVER!</GameText>
              </View>
              <View style={[styles.sticker, styles.freeSticker]}>
                <GameText style={styles.stickerText}>100% FREE</GameText>
              </View>
            </View>
            <View
              style={[
                styles.titleCard,
                compactMenu && styles.titleCardCompact,
                narrowMenu && styles.titleCardNarrow,
              ]}
            >
              <GameText style={styles.cardTitle}>HOW TO PLAY</GameText>
              <GameText
                style={[
                  styles.cardBody,
                  compactMenu && styles.cardBodyCompact,
                  narrowMenu && styles.cardBodyNarrow,
                ]}
              >
                Ten straight ledges wait below. Each hole shifts position, so
                steer into every opening to keep dropping. Falling through holes
                is safe — only getting stuck at the top ends the run.
              </GameText>
              <View style={styles.cardStats}>
                <View>
                  <GameText style={styles.statLabel}>BEST</GameText>
                  <GameText style={styles.statValue}>
                    {formatScore(bestScore)}
                  </GameText>
                </View>
                <View>
                  <GameText style={styles.statLabel}>CONTROL</GameText>
                  <GameText style={styles.statValue}>
                    {sensorStatus === "ready"
                      ? "TILT"
                      : sensorStatus === "android-only"
                      ? "ARROWS"
                        : "CHECK"}
                  </GameText>
                </View>
              </View>
            </View>
            <View
              style={[styles.pointsCard, compactMenu && styles.compactPanel]}
            >
              <View>
                <GameText style={styles.cardTitle}>BANKED POINTS</GameText>
                <GameText style={styles.bankValue}>{bankPoints} PTS</GameText>
              </View>
              <Pressable
                onPress={() => router.push("/shop")}
                style={({ pressed }) => [
                  styles.shopButton,
                  pressed && styles.shopButtonPressed,
                ]}
              >
                <GameText style={styles.shopButtonText}>BALL SHOP</GameText>
                <GameText style={styles.shopButtonArrow}>→</GameText>
              </Pressable>
            </View>
            <View
              style={[
                styles.accountCard,
                compactMenu && styles.compactPanel,
                narrowMenu && styles.accountCardNarrow,
              ]}
            >
              <View style={styles.accountCopy}>
                <GameText style={styles.cardTitle}>PLAYER ACCOUNT</GameText>
                <GameText
                  style={[
                    styles.accountName,
                    narrowMenu && styles.accountNameNarrow,
                  ]}
                >
                  {isAuthenticated ? user?.name || "PLAYER" : "GUEST PLAYER"}
                </GameText>
                <GameText
                  style={[
                    styles.accountHint,
                    narrowMenu && styles.accountHintNarrow,
                  ]}
                >
                  {isAuthenticated
                    ? "WORLD SCORE SYNC ON"
                    : "SIGN IN TO JOIN THE WORLD BOARD"}
                </GameText>
              </View>
              <View style={styles.accountActions}>
                {!isAuthenticated ? (
                  <Pressable
                    onPress={() => startOAuthLogin()}
                    style={styles.smallActionButton}
                  >
                    <GameText style={styles.smallActionText}>SIGN IN</GameText>
                  </Pressable>
                ) : null}
                <Pressable
                  onPress={() => router.push("/leaderboard")}
                  style={styles.smallActionButton}
                >
                  <GameText style={styles.smallActionText}>
                    LEADERBOARD
                  </GameText>
                </Pressable>
                <Pressable
                  onPress={() => router.push("/faq")}
                  style={styles.smallActionButton}
                >
                  <GameText style={styles.smallActionText}>FAQ</GameText>
                </Pressable>
                <Pressable
                  onPress={() => router.push("/settings")}
                  style={styles.smallActionButton}
                >
                  <GameText style={styles.smallActionText}>SETTINGS</GameText>
                </Pressable>
                {user?.role === "admin" ? (
                  <Pressable
                    onPress={() => router.push("/admin")}
                    style={styles.adminActionButton}
                  >
                    <GameText style={styles.adminActionText}>ADMIN</GameText>
                  </Pressable>
                ) : null}
              </View>
            </View>
            <Pressable
              onPress={startRun}
              style={({ pressed }) => [
                styles.primaryButton,
                compactMenu && styles.primaryButtonCompact,
                pressed && styles.primaryButtonPressed,
              ]}
            >
              <GameText style={styles.primaryButtonText}>PLAY NOW</GameText>
              <GameText style={styles.primaryButtonArrow}>→</GameText>
            </Pressable>
            <View pointerEvents="none" style={styles.creatorStamp}>
              <GameText style={styles.creatorStampText}>
                A DALE CROSSLAND™ CREATION
              </GameText>
            </View>
          </View>
        ) : null}

        {showTutorial && phase === "title" ? (
          <View style={styles.modalBackdrop}>
            <View style={styles.modalCard}>
              <GameText style={styles.modalKicker}>FIRST DROP</GameText>
              <GameText style={styles.modalTitle}>Find the gap.</GameText>
              <GameText style={styles.modalBody}>
                Tilt left and right to steer through every opening. Falling is
                safe; getting stuck near the top ends the run. Collect speed,
                clearance, slow-down, and bomb pickups to stay ahead.
              </GameText>
              <Pressable
                onPress={() => {
                  setShowTutorial(false);
                  AsyncStorage.setItem(TUTORIAL_SEEN_KEY, "1").catch(
                    () => undefined,
                  );
                  startRun();
                }}
                style={styles.primaryButton}
              >
                <GameText style={styles.primaryButtonText}>GOT IT · PLAY</GameText>
                <GameText style={styles.primaryButtonArrow}>→</GameText>
              </Pressable>
            </View>
          </View>
        ) : null}

        {phase === "paused" ? (
          <View style={styles.modalBackdrop}>
            <View style={styles.modalCard}>
              <GameText style={styles.modalKicker}>RUN PAUSED</GameText>
              <GameText style={styles.modalTitle}>Take a breath.</GameText>
              <GameText style={styles.modalBody}>
                Your football is waiting exactly where you left it.
              </GameText>
              <Pressable
                onPress={() => {
                  playEffect(resumePlayer);
                  musicPlayer.play();
                  setPhase("playing");
                }}
                style={styles.primaryButton}
              >
                <GameText style={styles.primaryButtonText}>RESUME</GameText>
                <GameText style={styles.primaryButtonArrow}>→</GameText>
              </Pressable>
              <Pressable
                onPress={() => {
                  playEffect(menuPlayer);
                  startRun();
                }}
                style={styles.secondaryButton}
              >
                <GameText style={styles.secondaryButtonText}>
                  RESTART RUN
                </GameText>
              </Pressable>
              <Pressable
                onPress={() => {
                  playEffect(menuPlayer);
                  musicPlayer.pause();
                  setPhase("title");
                  setNotice("");
                }}
                style={styles.secondaryButton}
              >
                <GameText style={styles.secondaryButtonText}>
                  QUIT TO MENU
                </GameText>
              </Pressable>
            </View>
          </View>
        ) : null}

        {phase === "gameover" ? (
          <View style={styles.modalBackdrop}>
            <View style={styles.modalCard}>
              <View style={styles.gameoverBadge}>
                <GameText style={styles.gameoverBadgeText}>RUN ENDED</GameText>
              </View>
              <GameText style={styles.modalTitle}>Too high.</GameText>
              <GameText style={styles.modalBody}>
                {notice || "The ball reached the danger line."}
              </GameText>
              <View style={styles.resultRow}>
                <View>
                  <GameText style={styles.statLabel}>SCORE</GameText>
                  <GameText style={styles.resultScore}>
                    {formatScore(game?.score ?? 0)}
                  </GameText>
                </View>
                <View>
                  <GameText style={styles.statLabel}>BEST</GameText>
                  <GameText style={styles.resultScore}>
                    {formatScore(bestScore)}
                  </GameText>
                </View>
                <View>
                  <GameText style={styles.statLabel}>BANK</GameText>
                  <GameText style={styles.resultScore}>{bankPoints}</GameText>
                </View>
              </View>
              <Pressable onPress={startRun} style={styles.primaryButton}>
                <GameText style={styles.primaryButtonText}>DROP AGAIN</GameText>
                <GameText style={styles.primaryButtonArrow}>↻</GameText>
              </Pressable>
              <Pressable
                onPress={() => {
                  playEffect(menuPlayer);
                  setPhase("title");
                  setNotice("");
                }}
                style={styles.secondaryButton}
              >
                <GameText style={styles.secondaryButtonText}>
                  RETURN TO MENU
                </GameText>
              </Pressable>
            </View>
          </View>
        ) : null}

        {!currentGame && phase !== "title" ? (
          <ActivityIndicator color="#FFE45E" />
        ) : null}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#101936", overflow: "hidden" },
  hud: { position: "absolute", top: 18, left: 20, right: 20, zIndex: 5 },
  hudRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  hudRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  hudLabel: {
    color: "#A8B2D8",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 2,
  },
  scoreText: {
    color: "#FFF4D6",
    fontSize: 28,
    fontWeight: "900",
    letterSpacing: 1,
  },
  pill: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 7,
    backgroundColor: "#101936CC",
  },
  pillText: { fontSize: 10, fontWeight: "800", letterSpacing: 1.1 },
  pauseButton: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 19,
    borderWidth: 1,
    borderColor: "#A8B2D866",
    backgroundColor: "#101936DD",
  },
  pauseText: { color: "#FFF4D6", fontSize: 17, fontWeight: "800" },
  speedRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 8,
  },
  speedLabel: {
    color: "#A8B2D8",
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.4,
  },
  boostText: {
    color: "#FFE45E",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1,
  },
  slowText: {
    color: "#5BE7FF",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1,
  },
  notice: {
    position: "absolute",
    top: "39%",
    alignSelf: "center",
    backgroundColor: "#FFE45E",
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 8,
    zIndex: 8,
    transform: [{ rotate: "-4deg" }],
  },
  noticeText: {
    color: "#101936",
    fontWeight: "900",
    fontSize: 13,
    letterSpacing: 1.4,
  },
  controlDock: {
    position: "absolute",
    left: 20,
    right: 20,
    bottom: 20,
    alignItems: "center",
    zIndex: 7,
  },
  arrowRow: { flexDirection: "row", gap: 28, marginTop: 10 },
  arrowButton: {
    width: 72,
    height: 48,
    borderRadius: 16,
    backgroundColor: "#FF6B5E",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#FFF4D655",
  },
  arrowButtonPressed: { opacity: 0.76, transform: [{ scale: 0.95 }] },
  arrowText: { color: "#101936", fontSize: 28, fontWeight: "900" },
  tiltStatus: {
    alignItems: "center",
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: "#101936CC",
    borderWidth: 1,
    borderColor: "#FFFFFF22",
  },
  tiltTrack: {
    position: "relative",
    width: 160,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#A8B2D855",
    marginTop: 8,
  },
  tiltCenter: {
    position: "absolute",
    left: 75,
    top: -3,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#31B7FF",
    shadowColor: "#31B7FF",
    shadowOpacity: 0.8,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
    elevation: 5,
  },
  sensorHint: {
    color: "#FFF4D6",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.4,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
    backgroundColor: "#101936E8",
    zIndex: 10,
  },
  overlayCompact: {
    justifyContent: "flex-start",
    paddingTop: 10,
    paddingBottom: 10,
  },
  overlayNarrow: { paddingHorizontal: 16 },
  overlayTiny: { paddingTop: 6, paddingBottom: 6 },
  creatorStamp: {
    position: "absolute",
    right: 12,
    bottom: 8,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: "#FFF4D633",
    borderRadius: 4,
    backgroundColor: "#10193688",
    transform: [{ rotate: "-3deg" }],
  },
  creatorStampText: {
    color: "#A8B2D8",
    fontSize: 7,
    fontWeight: "900",
    letterSpacing: 0.8,
  },
  brandMarkCompact: { width: 48, height: 48, borderRadius: 15 },
  kickerCompact: { marginTop: 10, fontSize: 8, letterSpacing: 2.2 },
  titleCompact: { fontSize: 38, lineHeight: 36, marginTop: 4 },
  subtitleCompact: {
    fontSize: 11,
    lineHeight: 15,
    marginTop: 6,
    maxWidth: 280,
  },
  titleCardCompact: { padding: 12, marginTop: 10, borderRadius: 16 },
  cardBodyCompact: { fontSize: 11, lineHeight: 15, marginTop: 5 },
  compactPanel: { padding: 10, marginTop: 7, borderRadius: 15 },
  primaryButtonCompact: { marginTop: 9, paddingVertical: 12, borderRadius: 14 },
  titleCardNarrow: { paddingHorizontal: 12 },
  cardBodyNarrow: { fontSize: 12, lineHeight: 17 },
  accountCardNarrow: { paddingHorizontal: 10 },
  accountHintNarrow: { fontSize: 8, letterSpacing: 0.5 },
  brandMark: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: "#31B7FF",
    alignItems: "center",
    justifyContent: "center",
    transform: [{ rotate: "-12deg" }],
    shadowColor: "#31B7FF",
    shadowOpacity: 0.45,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 9,
  },
  brandBall: {
    color: "#FFF4D6",
    fontSize: 37,
    fontWeight: "900",
    transform: [{ rotate: "12deg" }],
  },
  kicker: {
    color: "#B8F34A",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 2.8,
    marginTop: 22,
  },
  title: {
    color: "#FFF4D6",
    fontSize: 52,
    lineHeight: 48,
    fontWeight: "900",
    letterSpacing: -1.5,
    textAlign: "center",
    marginTop: 10,
  },
  subtitle: {
    color: "#A8B2D8",
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
    marginTop: 12,
  },
  stickerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 12,
  },
  sticker: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    transform: [{ rotate: "-2deg" }],
  },
  hardestSticker: {
    backgroundColor: "#FF6B5E",
    borderColor: "#FFB09F",
  },
  freeSticker: {
    backgroundColor: "#B8F34A",
    borderColor: "#E8FF9B",
    transform: [{ rotate: "2deg" }],
  },
  stickerText: {
    color: "#101936",
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 0.7,
  },
  titleCard: {
    width: "100%",
    maxWidth: 370,
    padding: 18,
    borderRadius: 22,
    backgroundColor: "#1B2750F2",
    borderWidth: 1,
    borderColor: "#FFFFFF18",
    marginTop: 25,
  },
  cardTitle: {
    color: "#31B7FF",
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 2,
  },
  cardBody: { color: "#FFF4D6", fontSize: 14, lineHeight: 21, marginTop: 8 },
  cardStats: { flexDirection: "row", gap: 36, marginTop: 16 },
  pointsCard: {
    width: "100%",
    maxWidth: 370,
    padding: 14,
    borderRadius: 20,
    backgroundColor: "#1B2750F2",
    borderWidth: 1,
    borderColor: "#FFFFFF18",
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  accountCard: {
    width: "100%",
    maxWidth: 370,
    padding: 14,
    borderRadius: 20,
    backgroundColor: "#1B2750F2",
    borderWidth: 1,
    borderColor: "#FFFFFF18",
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  accountCopy: { flex: 1 },
  accountName: {
    color: "#FFF4D6",
    fontSize: 16,
    fontWeight: "900",
    letterSpacing: 0.4,
    marginTop: 4,
  },
  accountNameNarrow: { fontSize: 14 },
  accountHint: {
    color: "#A8B2D8",
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1,
    marginTop: 4,
  },
  accountActions: { alignItems: "flex-end", gap: 7 },
  smallActionButton: {
    borderRadius: 11,
    paddingHorizontal: 11,
    paddingVertical: 9,
    backgroundColor: "#31B7FF",
  },
  smallActionText: {
    color: "#101936",
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 0.9,
  },
  adminActionButton: {
    borderRadius: 11,
    paddingHorizontal: 11,
    paddingVertical: 9,
    backgroundColor: "#B8F34A",
    borderWidth: 1,
    borderColor: "#E8FF9B",
  },
  adminActionText: {
    color: "#101936",
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 0.9,
  },
  bankValue: {
    color: "#FFE45E",
    fontSize: 18,
    fontWeight: "900",
    letterSpacing: 1,
    marginTop: 3,
  },
  shopButton: {
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 10,
    backgroundColor: "#31B7FF",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  shopButtonPressed: { opacity: 0.76, transform: [{ scale: 0.97 }] },
  shopButtonText: {
    color: "#101936",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1,
  },
  shopButtonArrow: { color: "#101936", fontSize: 18, fontWeight: "900" },
  statLabel: {
    color: "#A8B2D8",
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1.5,
  },
  statValue: {
    color: "#FFE45E",
    fontSize: 17,
    fontWeight: "900",
    marginTop: 3,
  },
  primaryButton: {
    width: "100%",
    maxWidth: 370,
    marginTop: 18,
    borderRadius: 17,
    backgroundColor: "#FF6B5E",
    paddingHorizontal: 20,
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    shadowColor: "#FF6B5E",
    shadowOpacity: 0.35,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 7 },
    elevation: 8,
  },
  primaryButtonPressed: { opacity: 0.86, transform: [{ scale: 0.98 }] },
  primaryButtonText: {
    color: "#101936",
    fontSize: 14,
    fontWeight: "900",
    letterSpacing: 1.6,
  },
  primaryButtonArrow: {
    color: "#101936",
    fontSize: 24,
    fontWeight: "800",
    lineHeight: 20,
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#101936D9",
    alignItems: "center",
    justifyContent: "center",
    padding: 28,
    zIndex: 12,
  },
  modalCard: {
    width: "100%",
    maxWidth: 370,
    backgroundColor: "#1B2750",
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: "#FFFFFF1C",
  },
  modalKicker: {
    color: "#B8F34A",
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 2,
  },
  modalTitle: {
    color: "#FFF4D6",
    fontSize: 34,
    fontWeight: "900",
    marginTop: 7,
  },
  modalBody: { color: "#A8B2D8", fontSize: 14, lineHeight: 21, marginTop: 8 },
  secondaryButton: {
    paddingVertical: 15,
    alignItems: "center",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#FFFFFF22",
    marginTop: 10,
  },
  secondaryButtonText: {
    color: "#FFF4D6",
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 1.4,
  },
  gameoverBadge: {
    alignSelf: "flex-start",
    backgroundColor: "#FF3B5C22",
    borderColor: "#FF3B5C88",
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  gameoverBadgeText: {
    color: "#FF8A9E",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.5,
  },
  resultRow: { flexDirection: "row", gap: 42, marginTop: 20, marginBottom: 2 },
  resultScore: {
    color: "#FFE45E",
    fontSize: 28,
    fontWeight: "900",
    marginTop: 3,
  },
});
