import AsyncStorage from "@react-native-async-storage/async-storage";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { BALL_CATALOG, purchaseBall, type BallSkin } from "@/lib/game/shop";

const POINTS_BANK_KEY = "ledge-drop-points-bank";
const OWNED_BALLS_KEY = "ledge-drop-owned-balls";
const SELECTED_BALL_KEY = "ledge-drop-selected-ball";
const TEST_STARTING_POINTS = 100000;

function BallGraphic({ ball, size = 58 }: { ball: BallSkin; size?: number }) {
  const small = size * 0.62;
  return (
    <View style={[styles.ballPreview, { width: size, height: size, borderRadius: size / 2, backgroundColor: ball.outer, borderColor: ball.accent }]}>
      {ball.shape === "baseball" ? <View style={[styles.patternMark, { width: small, height: 4, backgroundColor: ball.accent, transform: [{ rotate: "35deg" }] }]} /> : null}
      {ball.shape === "bowling" ? <View style={styles.pinDots}><View style={[styles.pinDot, { backgroundColor: ball.accent }]} /><View style={[styles.pinDot, { backgroundColor: ball.accent }]} /><View style={[styles.pinDot, { backgroundColor: ball.accent }]} /></View> : null}
      {ball.shape === "tennis" ? <View style={[styles.tennisMark, { borderColor: ball.accent, width: small, height: small }]} /> : null}
      {ball.shape === "pattern" ? <View style={[styles.patternMark, { backgroundColor: ball.accent }]} /> : null}
      {ball.shape === "football" ? <View style={[styles.footballMark, { backgroundColor: ball.inner, borderColor: ball.accent }]} /> : null}
    </View>
  );
}

export default function ShopScreen() {
  const [bankPoints, setBankPoints] = useState(0);
  const [ownedBallIds, setOwnedBallIds] = useState<string[]>(["classic"]);
  const [selectedBallId, setSelectedBallId] = useState("classic");
  const [notice, setNotice] = useState("Tap a ball to buy or select it.");

  useFocusEffect(useCallback(() => {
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
      if (seededPoints !== persistedPoints) AsyncStorage.setItem(POINTS_BANK_KEY, String(seededPoints)).catch(() => undefined);
      if (ownedValue) {
        try {
          const parsed = JSON.parse(ownedValue);
          if (Array.isArray(parsed) && parsed.includes("classic")) setOwnedBallIds(parsed);
        } catch {
          // Keep the default classic ball when stored data is invalid.
        }
      }
      if (selectedValue) setSelectedBallId(selectedValue);
    });
    return () => {
      active = false;
    };
  }, []));

  const handleBallPress = useCallback((ball: BallSkin) => {
    if (ownedBallIds.includes(ball.id)) {
      setSelectedBallId(ball.id);
      AsyncStorage.setItem(SELECTED_BALL_KEY, ball.id).catch(() => undefined);
      setNotice(`${ball.name.toUpperCase()} SELECTED`);
      return;
    }

    const purchase = purchaseBall(bankPoints, ownedBallIds, ball.id);
    if (!purchase.success) {
      setNotice(`NEED ${ball.price - bankPoints} MORE POINTS FOR ${ball.name.toUpperCase()}`);
      return;
    }

    setBankPoints(purchase.points);
    setOwnedBallIds(purchase.ownedBallIds);
    setSelectedBallId(ball.id);
    AsyncStorage.setItem(POINTS_BANK_KEY, String(purchase.points)).catch(() => undefined);
    AsyncStorage.setItem(OWNED_BALLS_KEY, JSON.stringify(purchase.ownedBallIds)).catch(() => undefined);
    AsyncStorage.setItem(SELECTED_BALL_KEY, ball.id).catch(() => undefined);
    setNotice(`${ball.name.toUpperCase()} UNLOCKED`);
  }, [bankPoints, ownedBallIds]);

  const renderBall = ({ item }: { item: BallSkin }) => {
    const owned = ownedBallIds.includes(item.id);
    const selected = selectedBallId === item.id;
    return (
      <Pressable onPress={() => handleBallPress(item)} style={({ pressed }) => [styles.ballCard, selected && styles.ballCardSelected, pressed && styles.ballCardPressed]}>
        <BallGraphic ball={item} size={58} />
        <Text style={styles.ballName}>{item.name}</Text>
        <Text style={[styles.ballPrice, selected && styles.ballPriceSelected]}>
          {selected ? "SELECTED" : owned ? "USE" : item.price.toLocaleString() + " PTS"}
        </Text>
      </Pressable>
    );
  };

  return (
    <ScreenContainer edges={["top", "bottom", "left", "right"]} containerClassName="bg-[#101936]" safeAreaClassName="bg-[#101936]">
      <View style={styles.root}>
        <FlatList
          data={BALL_CATALOG}
          keyExtractor={(item) => item.id}
          renderItem={renderBall}
          numColumns={2}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.content}
          ListHeaderComponent={(
            <View>
              <Pressable onPress={() => router.back()} style={styles.backButton}>
                <Text style={styles.backText}>← BACK TO DROP</Text>
              </Pressable>
              <View style={styles.headerRow}>
                <View>
                  <Text style={styles.kicker}>NEON STADIUM GARAGE</Text>
                  <Text style={styles.title}>BALL SHOP</Text>
                </View>
                <View style={styles.pointsBadge}>
                  <Text style={styles.pointsLabel}>BANK</Text>
                  <Text style={styles.pointsValue}>{bankPoints.toLocaleString()}</Text>
                </View>
              </View>
              <Text style={styles.subtitle}>Collect points while you survive. Buy a new look and take it into the drop.</Text>
              <Text style={styles.notice}>{notice}</Text>
              <Text style={styles.collectionTitle}>MY COLLECTION · {ownedBallIds.length}/20</Text>
              <View style={styles.collectionRow}>
                {BALL_CATALOG.filter((ball) => ownedBallIds.includes(ball.id)).map((ball) => <View key={ball.id} style={styles.collectionChip}><BallGraphic ball={ball} size={30} /><Text style={styles.collectionName}>{ball.name}</Text></View>)}
              </View>
            </View>
          )}
          ListFooterComponent={<Text style={styles.footer}>20 balls. One run at a time.</Text>}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#101936" },
  content: { padding: 20, paddingBottom: 34 },
  row: { gap: 12, marginBottom: 12 },
  backButton: { alignSelf: "flex-start", paddingVertical: 8, paddingHorizontal: 2, marginBottom: 18 },
  backText: { color: "#31B7FF", fontSize: 11, fontWeight: "900", letterSpacing: 1.2 },
  headerRow: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" },
  kicker: { color: "#B8F34A", fontSize: 10, fontWeight: "900", letterSpacing: 2.2 },
  title: { color: "#FFF4D6", fontSize: 38, lineHeight: 40, fontWeight: "900", marginTop: 5 },
  subtitle: { color: "#A8B2D8", fontSize: 14, lineHeight: 20, marginTop: 12, marginBottom: 12 },
  pointsBadge: { minWidth: 76, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 14, backgroundColor: "#1B2750", borderWidth: 1, borderColor: "#FFE45E55", alignItems: "flex-end" },
  pointsLabel: { color: "#A8B2D8", fontSize: 9, fontWeight: "900", letterSpacing: 1.3 },
  pointsValue: { color: "#FFE45E", fontSize: 18, fontWeight: "900", marginTop: 2 },
  notice: { color: "#FF9A8D", fontSize: 10, fontWeight: "900", letterSpacing: 0.8, minHeight: 16, marginBottom: 16 },
  ballCard: { flex: 1, minHeight: 150, alignItems: "center", justifyContent: "center", paddingVertical: 14, borderRadius: 18, backgroundColor: "#1B2750", borderWidth: 1, borderColor: "#FFFFFF16" },
  ballCardSelected: { borderColor: "#B8F34A99", backgroundColor: "#B8F34A12" },
  ballCardPressed: { opacity: 0.75, transform: [{ scale: 0.97 }] },
  ballPreview: { borderWidth: 3, alignItems: "center", justifyContent: "center" },
  ballPreviewInner: { width: 37, height: 37, borderRadius: 19 },
  footballMark: { width: "58%", height: "36%", borderWidth: 1, borderRadius: 99, transform: [{ rotate: "-28deg" }] },
  patternMark: { width: "58%", height: 7, borderRadius: 7, transform: [{ rotate: "-28deg" }] },
  tennisMark: { borderWidth: 2, borderRadius: 99, transform: [{ rotate: "35deg" }] },
  pinDots: { flexDirection: "row", gap: 3 },
  pinDot: { width: 7, height: 7, borderRadius: 4 },
  collectionTitle: { color: "#31B7FF", fontSize: 10, fontWeight: "900", letterSpacing: 1.7, marginTop: 6 },
  collectionRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8, marginBottom: 14 },
  collectionChip: { alignItems: "center", gap: 3 },
  collectionName: { color: "#A8B2D8", fontSize: 8, fontWeight: "800" },
  ballName: { color: "#FFF4D6", fontSize: 13, fontWeight: "900", marginTop: 10 },
  ballPrice: { color: "#A8B2D8", fontSize: 10, fontWeight: "900", letterSpacing: 0.7, marginTop: 5 },
  ballPriceSelected: { color: "#B8F34A" },
  footer: { color: "#6878A8", fontSize: 11, textAlign: "center", marginTop: 20, letterSpacing: 1 },
});
