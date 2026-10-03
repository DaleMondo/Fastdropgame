import AsyncStorage from "@react-native-async-storage/async-storage";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useState } from "react";
import { FlatList, Pressable, StyleSheet, View } from "react-native";
import Svg, { Circle, Ellipse, G, Line, Path } from "react-native-svg";

import { GameText } from "@/components/game-text";
import { ScreenContainer } from "@/components/screen-container";
import { BALL_CATALOG, purchaseBall, type BallSkin } from "@/lib/game/shop";

const POINTS_BANK_KEY = "ledge-drop-points-bank";
const OWNED_BALLS_KEY = "ledge-drop-owned-balls";
const SELECTED_BALL_KEY = "ledge-drop-selected-ball";
const TEST_STARTING_POINTS = 100000;

function BallGraphic({ ball, size = 58 }: { ball: BallSkin; size?: number }) {
  return (
    <View style={[styles.ballPreview, { width: size, height: size }]}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Circle
          cx="50"
          cy="50"
          r="45"
          fill={ball.outer}
          stroke={ball.accent}
          strokeWidth="4"
        />
        {ball.shape === "football" ? (
          <G>
            <Path
              d="M16 42 Q50 12 84 42 Q73 73 50 86 Q26 72 16 42Z"
              fill={ball.inner}
              opacity="0.9"
            />
            <Path
              d="M25 34 Q50 19 75 34"
              fill="none"
              stroke={ball.accent}
              strokeWidth="4"
              strokeLinecap="round"
            />
            <Line
              x1="50"
              y1="25"
              x2="50"
              y2="70"
              stroke={ball.accent}
              strokeWidth="5"
              strokeLinecap="round"
            />
            <Line
              x1="42"
              y1="36"
              x2="58"
              y2="36"
              stroke={ball.accent}
              strokeWidth="3"
            />
            <Line
              x1="41"
              y1="45"
              x2="59"
              y2="45"
              stroke={ball.accent}
              strokeWidth="3"
            />
            <Line
              x1="40"
              y1="54"
              x2="60"
              y2="54"
              stroke={ball.accent}
              strokeWidth="3"
            />
          </G>
        ) : null}
        {ball.shape === "baseball" ? (
          <G>
            <Path
              d="M20 26 Q48 48 20 74"
              fill="none"
              stroke={ball.accent}
              strokeWidth="5"
              strokeDasharray="5 5"
            />
            <Path
              d="M80 26 Q52 48 80 74"
              fill="none"
              stroke={ball.accent}
              strokeWidth="5"
              strokeDasharray="5 5"
            />
          </G>
        ) : null}
        {ball.shape === "bowling" ? (
          <G>
            <Circle cx="38" cy="34" r="7" fill={ball.accent} />
            <Circle cx="57" cy="30" r="7" fill={ball.accent} />
            <Circle cx="50" cy="48" r="7" fill={ball.accent} />
            <Path
              d="M20 68 Q50 84 80 68"
              fill="none"
              stroke={ball.inner}
              strokeWidth="5"
              opacity="0.7"
            />
          </G>
        ) : null}
        {ball.shape === "tennis" ? (
          <G>
            <Path
              d="M24 16 Q63 34 76 64 Q82 77 72 86"
              fill="none"
              stroke={ball.accent}
              strokeWidth="6"
            />
            <Path
              d="M76 14 Q38 34 25 64 Q19 77 29 86"
              fill="none"
              stroke={ball.accent}
              strokeWidth="6"
            />
          </G>
        ) : null}
        {ball.shape === "pattern" ? (
          <G>
            <Path
              d="M7 36 L94 8 M5 62 L96 34 M10 88 L100 60"
              stroke={ball.inner}
              strokeWidth="12"
              opacity="0.9"
            />
            <Path
              d="M14 16 L86 88 M-4 38 L60 102"
              stroke={ball.accent}
              strokeWidth="5"
              opacity="0.85"
            />
            <Circle cx="28" cy="26" r="6" fill={ball.accent} />
            <Circle cx="73" cy="72" r="6" fill={ball.accent} />
          </G>
        ) : null}
        <Ellipse
          cx="38"
          cy="26"
          rx="16"
          ry="8"
          fill="#FFFFFF"
          opacity="0.22"
          transform="rotate(-25 38 26)"
        />
      </Svg>
    </View>
  );
}

export default function ShopScreen() {
  const [bankPoints, setBankPoints] = useState(0);
  const [ownedBallIds, setOwnedBallIds] = useState<string[]>(["classic"]);
  const [selectedBallId, setSelectedBallId] = useState("classic");
  const [notice, setNotice] = useState("Tap a ball to buy or select it.");

  useFocusEffect(
    useCallback(() => {
      let active = true;
      Promise.all([
        AsyncStorage.getItem(POINTS_BANK_KEY),
        AsyncStorage.getItem(OWNED_BALLS_KEY),
        AsyncStorage.getItem(SELECTED_BALL_KEY),
      ]).then(([pointsValue, ownedValue, selectedValue]) => {
        if (!active) return;
        const persistedPoints = pointsValue === null ? 0 : Number(pointsValue);
        const seededPoints = Math.max(TEST_STARTING_POINTS, persistedPoints);
        setBankPoints(seededPoints);
        if (seededPoints !== persistedPoints)
          AsyncStorage.setItem(POINTS_BANK_KEY, String(seededPoints)).catch(
            () => undefined,
          );
        if (ownedValue) {
          try {
            const parsed = JSON.parse(ownedValue);
            if (Array.isArray(parsed) && parsed.includes("classic"))
              setOwnedBallIds(parsed);
          } catch {
            // Keep the default classic ball when stored data is invalid.
          }
        }
        if (selectedValue) setSelectedBallId(selectedValue);
      });
      return () => {
        active = false;
      };
    }, []),
  );

  const handleBallPress = useCallback(
    (ball: BallSkin) => {
      if (ownedBallIds.includes(ball.id)) {
        setSelectedBallId(ball.id);
        AsyncStorage.setItem(SELECTED_BALL_KEY, ball.id).catch(() => undefined);
        setNotice(`${ball.name.toUpperCase()} SELECTED`);
        return;
      }

      const purchase = purchaseBall(bankPoints, ownedBallIds, ball.id);
      if (!purchase.success) {
        setNotice(
          `NEED ${ball.price - bankPoints} MORE POINTS FOR ${ball.name.toUpperCase()}`,
        );
        return;
      }

      setBankPoints(purchase.points);
      setOwnedBallIds(purchase.ownedBallIds);
      setSelectedBallId(ball.id);
      AsyncStorage.setItem(POINTS_BANK_KEY, String(purchase.points)).catch(
        () => undefined,
      );
      AsyncStorage.setItem(
        OWNED_BALLS_KEY,
        JSON.stringify(purchase.ownedBallIds),
      ).catch(() => undefined);
      AsyncStorage.setItem(SELECTED_BALL_KEY, ball.id).catch(() => undefined);
      setNotice(`${ball.name.toUpperCase()} UNLOCKED`);
    },
    [bankPoints, ownedBallIds],
  );

  const renderBall = ({ item }: { item: BallSkin }) => {
    const owned = ownedBallIds.includes(item.id);
    const selected = selectedBallId === item.id;
    return (
      <Pressable
        onPress={() => handleBallPress(item)}
        style={({ pressed }) => [
          styles.ballCard,
          selected && styles.ballCardSelected,
          pressed && styles.ballCardPressed,
        ]}
      >
        <BallGraphic ball={item} size={58} />
        <GameText style={styles.ballName}>{item.name}</GameText>
        <GameText
          style={[styles.ballPrice, selected && styles.ballPriceSelected]}
        >
          {selected
            ? "SELECTED"
            : owned
              ? "USE"
              : item.price.toLocaleString() + " PTS"}
        </GameText>
      </Pressable>
    );
  };

  return (
    <ScreenContainer
      edges={["top", "bottom", "left", "right"]}
      containerClassName="bg-[#101936]"
      safeAreaClassName="bg-[#101936]"
    >
      <View style={styles.root}>
        <FlatList
          data={BALL_CATALOG}
          keyExtractor={(item) => item.id}
          renderItem={renderBall}
          numColumns={2}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.content}
          ListHeaderComponent={
            <View>
              <Pressable
                onPress={() => router.back()}
                style={styles.backButton}
              >
                <GameText style={styles.backText}>← BACK TO DROP</GameText>
              </Pressable>
              <View style={styles.headerRow}>
                <View>
                  <GameText style={styles.kicker}>NEON STADIUM GARAGE</GameText>
                  <GameText style={styles.title}>BALL SHOP</GameText>
                </View>
                <View style={styles.pointsBadge}>
                  <GameText style={styles.pointsLabel}>BANK</GameText>
                  <GameText style={styles.pointsValue}>
                    {bankPoints.toLocaleString()}
                  </GameText>
                </View>
              </View>
              <GameText style={styles.subtitle}>
                Collect points while you survive. Buy a new look and take it
                into the drop.
              </GameText>
              <GameText style={styles.notice}>{notice}</GameText>
              <GameText style={styles.collectionTitle}>
                MY COLLECTION · {ownedBallIds.length}/20
              </GameText>
              <View style={styles.collectionRow}>
                {BALL_CATALOG.filter((ball) =>
                  ownedBallIds.includes(ball.id),
                ).map((ball) => (
                  <View key={ball.id} style={styles.collectionChip}>
                    <BallGraphic ball={ball} size={30} />
                    <GameText style={styles.collectionName}>
                      {ball.name}
                    </GameText>
                  </View>
                ))}
              </View>
            </View>
          }
          ListFooterComponent={
            <GameText style={styles.footer}>
              20 balls. One run at a time.
            </GameText>
          }
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#101936" },
  content: { padding: 20, paddingBottom: 34 },
  row: { gap: 12, marginBottom: 12 },
  backButton: {
    alignSelf: "flex-start",
    paddingVertical: 8,
    paddingHorizontal: 2,
    marginBottom: 18,
  },
  backText: {
    color: "#31B7FF",
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1.2,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
  },
  kicker: {
    color: "#B8F34A",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 2.2,
  },
  title: {
    color: "#FFF4D6",
    fontSize: 38,
    lineHeight: 40,
    fontWeight: "900",
    marginTop: 5,
  },
  subtitle: {
    color: "#A8B2D8",
    fontSize: 14,
    lineHeight: 20,
    marginTop: 12,
    marginBottom: 12,
  },
  pointsBadge: {
    minWidth: 76,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: "#1B2750",
    borderWidth: 1,
    borderColor: "#FFE45E55",
    alignItems: "flex-end",
  },
  pointsLabel: {
    color: "#A8B2D8",
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1.3,
  },
  pointsValue: {
    color: "#FFE45E",
    fontSize: 18,
    fontWeight: "900",
    marginTop: 2,
  },
  notice: {
    color: "#FF9A8D",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.8,
    minHeight: 16,
    marginBottom: 16,
  },
  ballCard: {
    flex: 1,
    minHeight: 150,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    borderRadius: 18,
    backgroundColor: "#1B2750",
    borderWidth: 1,
    borderColor: "#FFFFFF16",
  },
  ballCardSelected: { borderColor: "#B8F34A99", backgroundColor: "#B8F34A12" },
  ballCardPressed: { opacity: 0.75, transform: [{ scale: 0.97 }] },
  ballPreview: {
    borderWidth: 3,
    alignItems: "center",
    justifyContent: "center",
  },
  ballPreviewInner: { width: 37, height: 37, borderRadius: 19 },
  footballMark: {
    width: "58%",
    height: "36%",
    borderWidth: 1,
    borderRadius: 99,
    transform: [{ rotate: "-28deg" }],
  },
  patternMark: {
    width: "58%",
    height: 7,
    borderRadius: 7,
    transform: [{ rotate: "-28deg" }],
  },
  tennisMark: {
    borderWidth: 2,
    borderRadius: 99,
    transform: [{ rotate: "35deg" }],
  },
  pinDots: { flexDirection: "row", gap: 3 },
  pinDot: { width: 7, height: 7, borderRadius: 4 },
  collectionTitle: {
    color: "#31B7FF",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.7,
    marginTop: 6,
  },
  collectionRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 8,
    marginBottom: 14,
  },
  collectionChip: { alignItems: "center", gap: 3 },
  collectionName: { color: "#A8B2D8", fontSize: 8, fontWeight: "800" },
  ballName: {
    color: "#FFF4D6",
    fontSize: 13,
    fontWeight: "900",
    marginTop: 10,
  },
  ballPrice: {
    color: "#A8B2D8",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.7,
    marginTop: 5,
  },
  ballPriceSelected: { color: "#B8F34A" },
  footer: {
    color: "#6878A8",
    fontSize: 11,
    textAlign: "center",
    marginTop: 20,
    letterSpacing: 1,
  },
});
