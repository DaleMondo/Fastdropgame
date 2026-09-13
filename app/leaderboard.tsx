import { router } from "expo-router";
import { startOAuthLogin } from "@/constants/oauth";
import { useAuth } from "@/hooks/use-auth";
import { trpc } from "@/lib/trpc";
import React from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { ScreenContainer } from "@/components/screen-container";

export default function LeaderboardScreen() {
  const { user, isAuthenticated } = useAuth();
  const { width } = useWindowDimensions();
  const compact = width < 380;
  const leaderboard = trpc.leaderboard.top.useQuery({ limit: 50 }, {
    refetchOnMount: "always",
    refetchOnReconnect: true,
    refetchInterval: 15000,
  });
  const rows = leaderboard.data ?? [];

  return (
    <ScreenContainer edges={["top", "bottom", "left", "right"]} containerClassName="bg-[#101936]" safeAreaClassName="bg-[#101936]">
      <View style={styles.root}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <Text style={styles.backText}>←</Text>
          </Pressable>
          <View style={styles.headerCopy}>
            <Text style={styles.kicker}>FAST DROP · WORLD</Text>
            <Text style={styles.title}>LEADERBOARD</Text>
          </View>
        </View>

        <View style={[styles.identityCard, compact && styles.identityCardCompact]}>
          <View>
            <Text style={styles.label}>PLAYER ACCOUNT</Text>
            <Text style={[styles.identityName, compact && styles.identityNameCompact]}>{isAuthenticated ? (user?.name || "DALE KAY") : "DALE KAY · GUEST"}</Text>
          </View>
          {!isAuthenticated ? (
            <Pressable onPress={() => startOAuthLogin()} style={styles.signInButton}>
              <Text style={styles.signInText}>SIGN IN</Text>
            </Pressable>
          ) : <Text style={styles.syncedText}>SYNCED</Text>}
        </View>

        <View style={[styles.boardCard, compact && styles.boardCardCompact]}>
          <View style={styles.boardHeader}>
            <Text style={styles.boardTitle}>TOP DROPS</Text>
            <Text style={styles.boardMeta}>BEST SCORE</Text>
          </View>
          {leaderboard.isLoading ? <ActivityIndicator color="#FFE45E" style={styles.loader} /> : null}
          {leaderboard.isError ? <Text style={styles.emptyText}>World scores are taking a breather. Try again.</Text> : null}
          {!leaderboard.isLoading && !leaderboard.isError && rows.length === 0 ? <Text style={styles.emptyText}>Be the first name on the board.</Text> : null}
          <FlatList
            data={rows}
            keyExtractor={(item) => String(item.userId)}
            contentContainerStyle={styles.listContent}
            renderItem={({ item, index }) => (
              <View style={[styles.row, user?.id === item.userId && styles.currentRow]}>
                <Text style={[styles.rank, index < 3 && styles.topRank]}>{String(index + 1).padStart(2, "0")}</Text>
                <View style={styles.rowNameWrap}>
                  <Text style={styles.rowName}>{item.name || "PLAYER"}{user?.id === item.userId ? " · YOU" : ""}</Text>
                  <Text style={styles.rowLevel}>LEVEL {item.bestLevel}</Text>
                </View>
                <Text style={styles.rowScore}>{item.bestScore.toLocaleString()}</Text>
              </View>
            )}
          />
        </View>

        <Text style={styles.footerNote}>{isAuthenticated ? "Your best authenticated score syncs after each run." : "Sign in to publish Dale Kay’s best score to the world."}</Text>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#101936", padding: 20 },
  header: { flexDirection: "row", alignItems: "center", gap: 14, marginBottom: 20 },
  backButton: { width: 42, height: 42, borderRadius: 21, borderWidth: 1, borderColor: "#FFFFFF22", alignItems: "center", justifyContent: "center", backgroundColor: "#1B2750" },
  backText: { color: "#FFF4D6", fontSize: 25, fontWeight: "800" },
  headerCopy: { flex: 1 },
  kicker: { color: "#B8F34A", fontSize: 10, fontWeight: "900", letterSpacing: 2.2 },
  title: { color: "#FFF4D6", fontSize: 30, fontWeight: "900", letterSpacing: -0.5, marginTop: 4 },
  identityCard: { borderRadius: 18, padding: 16, backgroundColor: "#1B2750", borderWidth: 1, borderColor: "#FFFFFF18", flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
  identityCardCompact: { padding: 12 },
  identityNameCompact: { fontSize: 17 },
  label: { color: "#31B7FF", fontSize: 10, fontWeight: "900", letterSpacing: 1.7 },
  identityName: { color: "#FFF4D6", fontSize: 20, fontWeight: "900", marginTop: 4 },
  signInButton: { paddingHorizontal: 13, paddingVertical: 10, borderRadius: 12, backgroundColor: "#FF6B5E" },
  signInText: { color: "#101936", fontSize: 10, fontWeight: "900", letterSpacing: 1.1 },
  syncedText: { color: "#B8F34A", fontSize: 10, fontWeight: "900", letterSpacing: 1.2 },
  boardCard: { flex: 1, borderRadius: 22, padding: 16, backgroundColor: "#1B2750F2", borderWidth: 1, borderColor: "#FFFFFF18" },
  boardCardCompact: { padding: 12 },
  boardHeader: { flexDirection: "row", justifyContent: "space-between", paddingBottom: 11, borderBottomWidth: 1, borderBottomColor: "#FFFFFF18" },
  boardTitle: { color: "#31B7FF", fontSize: 11, fontWeight: "900", letterSpacing: 1.7 },
  boardMeta: { color: "#A8B2D8", fontSize: 9, fontWeight: "900", letterSpacing: 1.2 },
  loader: { marginTop: 24 },
  listContent: { paddingTop: 3, paddingBottom: 8 },
  row: { minHeight: 64, flexDirection: "row", alignItems: "center", borderBottomWidth: 1, borderBottomColor: "#FFFFFF12" },
  currentRow: { backgroundColor: "#31B7FF12", borderRadius: 10 },
  rank: { width: 38, color: "#A8B2D8", fontSize: 13, fontWeight: "900" },
  topRank: { color: "#FFE45E" },
  rowNameWrap: { flex: 1 },
  rowName: { color: "#FFF4D6", fontSize: 14, fontWeight: "900", letterSpacing: 0.3 },
  rowLevel: { color: "#A8B2D8", fontSize: 9, fontWeight: "800", letterSpacing: 1, marginTop: 3 },
  rowScore: { color: "#FFE45E", fontSize: 17, fontWeight: "900" },
  emptyText: { color: "#A8B2D8", fontSize: 14, lineHeight: 20, textAlign: "center", marginTop: 30 },
  footerNote: { color: "#A8B2D8", fontSize: 11, lineHeight: 17, textAlign: "center", marginTop: 14 },
});
