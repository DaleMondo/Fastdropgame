import { router } from "expo-router";
import React from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { GameText } from "@/components/game-text";
import { ScreenContainer } from "@/components/screen-container";
import { useAuth } from "@/hooks/use-auth";
import { trpc } from "@/lib/trpc";

type DashboardScore = {
  userId: number | null;
  guestId: string | null;
  name: string | null;
  bestScore: number;
  bestLevel: number;
};

type DashboardSubmission = {
  id: number;
  name: string;
  score: number;
  level: number;
  createdAt: Date | string;
};

function Metric({
  label,
  value,
  accent = "#FFE45E",
}: {
  label: string;
  value: number | string;
  accent?: string;
}) {
  return (
    <View style={styles.metricCard}>
      <GameText style={styles.metricLabel}>{label}</GameText>
      <GameText style={[styles.metricValue, { color: accent }]}>
        {value}
      </GameText>
    </View>
  );
}

export default function AdminScreen() {
  const { user, loading } = useAuth();
  const isAdmin = user?.role === "admin";
  const dashboard = trpc.admin.dashboard.useQuery(undefined, {
    enabled: isAdmin,
    refetchOnReconnect: true,
    refetchInterval: 5000,
    refetchIntervalInBackground: false,
    placeholderData: (previous) => previous,
  });

  if (loading && !user) {
    return (
      <ScreenContainer
        edges={["top", "bottom", "left", "right"]}
        containerClassName="bg-[#101936]"
        safeAreaClassName="bg-[#101936]"
      >
        <View style={styles.centered}>
          <ActivityIndicator color="#B8F34A" size="large" />
        </View>
      </ScreenContainer>
    );
  }

  if (!isAdmin) {
    return (
      <ScreenContainer
        edges={["top", "bottom", "left", "right"]}
        containerClassName="bg-[#101936]"
        safeAreaClassName="bg-[#101936]"
      >
        <View style={styles.centered}>
          <GameText style={styles.kicker}>FAST DROP · PRIVATE</GameText>
          <GameText style={styles.deniedTitle}>Access locked.</GameText>
          <GameText style={styles.deniedBody}>
            This traffic room is available only to the game owner.
          </GameText>
          <Pressable onPress={() => router.back()} style={styles.primaryButton}>
            <GameText style={styles.primaryButtonText}>RETURN</GameText>
          </Pressable>
        </View>
      </ScreenContainer>
    );
  }

  const data = dashboard.data;
  const topScores = (data?.topScores ?? []) as DashboardScore[];
  const recentSubmissions = (data?.recentScoreSubmissions ?? []) as DashboardSubmission[];
  const lastUpdated = dashboard.dataUpdatedAt
    ? new Date(dashboard.dataUpdatedAt).toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
        second: "2-digit",
      })
    : "waiting";

  return (
    <ScreenContainer
      edges={["top", "bottom", "left", "right"]}
      containerClassName="bg-[#101936]"
      safeAreaClassName="bg-[#101936]"
    >
      <ScrollView
        style={styles.root}
        contentContainerStyle={styles.rootContent}
        showsVerticalScrollIndicator
      >
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <GameText style={styles.backText}>←</GameText>
          </Pressable>
          <View style={styles.headerCopy}>
            <GameText style={styles.kicker}>DALE KAY · GOD MODE</GameText>
            <GameText style={styles.title}>TRAFFIC ROOM</GameText>
          </View>
          <View style={[styles.livePill, dashboard.isFetching && styles.livePillUpdating]}>
            <GameText style={styles.liveText}>
              {dashboard.isFetching ? "UPDATING" : "LIVE"}
            </GameText>
          </View>
        </View>

        <GameText style={styles.subtitle}>
          Private owner view · rolling last {data?.windowHours ?? 24} hours · updated {lastUpdated}
        </GameText>

        <View style={styles.metricsGrid}>
          <Metric
            label="ACTIVE PLAYERS"
            value={data?.activePlayers ?? 0}
            accent="#B8F34A"
          />
          <Metric
            label="REGISTERED"
            value={data?.registeredPlayers ?? 0}
            accent="#31B7FF"
          />
          <Metric
            label="GUEST PLAYERS"
            value={data?.guestPlayers ?? 0}
            accent="#FF9A8D"
          />
          <Metric
            label="RUNS STARTED"
            value={data?.runsStarted ?? 0}
            accent="#FFE45E"
          />
          <Metric
            label="RUNS FINISHED"
            value={data?.runsCompleted ?? 0}
            accent="#D48CFF"
          />
          <Metric
            label="SCORE POSTS"
            value={data?.scoreSubmissions ?? 0}
            accent="#5BE7FF"
          />
        </View>

        <View style={styles.scoreCard}>
          <View style={styles.sectionHeader}>
            <GameText style={styles.sectionTitle}>WORLD HIGH SCORES</GameText>
            <GameText style={styles.sectionMeta}>TOP 10</GameText>
          </View>
          {dashboard.isError ? (
            <GameText style={styles.errorText}>
              Traffic data is temporarily unavailable.
            </GameText>
          ) : (
            <FlatList
              data={topScores}
              scrollEnabled={false}
              nestedScrollEnabled
              keyExtractor={(item, index) =>
                `${item.userId ?? item.guestId ?? "player"}-${index}`
              }
              contentContainerStyle={styles.listContent}
              renderItem={({ item, index }) => (
                <View style={styles.scoreRow}>
                  <GameText style={styles.scoreRank}>
                    {String(index + 1).padStart(2, "0")}
                  </GameText>
                  <View style={styles.scoreNameWrap}>
                    <GameText style={styles.scoreName}>
                      {item.name || "PLAYER"}
                    </GameText>
                    <GameText style={styles.scoreLevel}>
                      {item.userId ? "REGISTERED" : "GUEST"} · LEVEL{" "}
                      {item.bestLevel}
                    </GameText>
                  </View>
                  <GameText style={styles.scoreValue}>
                    {item.bestScore.toLocaleString()}
                  </GameText>
                </View>
              )}
              ListEmptyComponent={
                <GameText style={styles.emptyText}>No scores yet.</GameText>
              }
            />
          )}
        </View>

        <View style={styles.activityCard}>
          <View style={styles.sectionHeader}>
            <GameText style={styles.sectionTitle}>RECENT SCORE POSTS</GameText>
            <GameText style={styles.sectionMeta}>LIVE FEED</GameText>
          </View>
          {dashboard.isError ? (
            <GameText style={styles.errorText}>
              Live activity is temporarily unavailable.
            </GameText>
          ) : (
            <FlatList
              data={recentSubmissions}
              scrollEnabled={false}
              nestedScrollEnabled
              keyExtractor={(item) => String(item.id)}
              contentContainerStyle={styles.listContent}
              renderItem={({ item }) => (
                <View style={styles.activityRow}>
                  <View style={styles.scoreNameWrap}>
                    <GameText style={styles.scoreName}>{item.name}</GameText>
                    <GameText style={styles.scoreLevel}>
                      {item.name === "GUEST PLAYER" ? "GUEST" : "REGISTERED"} · LEVEL {item.level} · {new Date(item.createdAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
                    </GameText>
                  </View>
                  <GameText style={styles.scoreValue}>
                    {item.score.toLocaleString()}
                  </GameText>
                </View>
              )}
              ListEmptyComponent={
                <GameText style={styles.emptyText}>No score posts yet.</GameText>
              }
            />
          )}
        </View>

        <GameText style={styles.privacyNote}>
          Only aggregated gameplay events are shown here. No device identifiers
          or private account details are exposed.
        </GameText>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#101936" },
  rootContent: {
    flexGrow: 1,
    padding: 20,
    paddingBottom: 36,
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 28,
    backgroundColor: "#101936",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 10,
  },
  backButton: {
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
  headerCopy: { flex: 1 },
  kicker: {
    color: "#B8F34A",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 2.1,
  },
  title: {
    color: "#FFF4D6",
    fontSize: 28,
    fontWeight: "900",
    letterSpacing: -0.4,
    marginTop: 4,
  },
  livePill: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 7,
    backgroundColor: "#FF3B5C22",
    borderWidth: 1,
    borderColor: "#FF3B5C66",
  },
  liveText: {
    color: "#FF8A9E",
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1.2,
  },
  livePillUpdating: {
    backgroundColor: "#31B7FF22",
    borderColor: "#31B7FF66",
  },
  subtitle: {
    color: "#A8B2D8",
    fontSize: 11,
    lineHeight: 17,
    marginBottom: 14,
  },
  metricsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 9,
    marginBottom: 14,
  },
  metricCard: {
    width: "31.7%",
    minWidth: 92,
    flexGrow: 1,
    borderRadius: 14,
    padding: 11,
    backgroundColor: "#1B2750",
    borderWidth: 1,
    borderColor: "#FFFFFF18",
  },
  metricLabel: {
    color: "#A8B2D8",
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 0.8,
    lineHeight: 11,
  },
  metricValue: { fontSize: 24, fontWeight: "900", marginTop: 4 },
  scoreCard: {
    minHeight: 245,
    borderRadius: 22,
    padding: 16,
    backgroundColor: "#1B2750F2",
    borderWidth: 1,
    borderColor: "#FFFFFF18",
  },
  activityCard: {
    height: 190,
    marginTop: 12,
    borderRadius: 22,
    padding: 16,
    backgroundColor: "#1B2750F2",
    borderWidth: 1,
    borderColor: "#FFFFFF18",
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingBottom: 11,
    borderBottomWidth: 1,
    borderBottomColor: "#FFFFFF18",
  },
  sectionTitle: {
    color: "#31B7FF",
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1.5,
  },
  sectionMeta: {
    color: "#A8B2D8",
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1.1,
  },
  listContent: { paddingTop: 3, paddingBottom: 8 },
  scoreRow: {
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#FFFFFF12",
  },
  activityRow: {
    minHeight: 51,
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#FFFFFF12",
  },
  scoreRank: { width: 36, color: "#FFE45E", fontSize: 13, fontWeight: "900" },
  scoreNameWrap: { flex: 1 },
  scoreName: { color: "#FFF4D6", fontSize: 14, fontWeight: "900" },
  scoreLevel: {
    color: "#A8B2D8",
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 0.8,
    marginTop: 3,
  },
  scoreValue: { color: "#FFE45E", fontSize: 16, fontWeight: "900" },
  emptyText: { color: "#A8B2D8", textAlign: "center", paddingVertical: 24 },
  errorText: { color: "#FF9A8D", textAlign: "center", paddingVertical: 24 },
  privacyNote: {
    color: "#7E8AB5",
    fontSize: 9,
    lineHeight: 14,
    textAlign: "center",
    marginTop: 12,
  },
  deniedTitle: {
    color: "#FFF4D6",
    fontSize: 32,
    fontWeight: "900",
    marginTop: 8,
  },
  deniedBody: {
    color: "#A8B2D8",
    textAlign: "center",
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
    maxWidth: 300,
  },
  primaryButton: {
    width: "100%",
    maxWidth: 320,
    marginTop: 22,
    borderRadius: 16,
    backgroundColor: "#FF6B5E",
    paddingVertical: 15,
    alignItems: "center",
  },
  primaryButtonText: {
    color: "#101936",
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 1.3,
  },
});
