import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { startOAuthLogin } from "@/constants/oauth";
import { useAuth } from "@/hooks/use-auth";
import { trpc } from "@/lib/trpc";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import { GameText } from "@/components/game-text";
import { ScreenContainer } from "@/components/screen-container";

const GUEST_ID_KEY = "fast-drop-guest-id";

type LeaderboardRow = {
  userId: number | null;
  guestId: string | null;
  name: string | null;
  bestScore: number;
  bestLevel: number;
};

export default function LeaderboardScreen() {
  const { user, isAuthenticated } = useAuth();
  const { width } = useWindowDimensions();
  const compact = width < 380;
  const [guestId, setGuestId] = useState("");
  const [draftName, setDraftName] = useState("");
  const [renameNotice, setRenameNotice] = useState("");
  const leaderboard = trpc.leaderboard.top.useQuery(
    { limit: 50 },
    {
      refetchOnMount: "always",
      refetchOnReconnect: true,
      refetchInterval: 15000,
    },
  );
  const renameMutation = trpc.leaderboard.rename.useMutation();
  const utils = trpc.useUtils();
  const rows = (leaderboard.data ?? []) as LeaderboardRow[];

  useEffect(() => {
    AsyncStorage.getItem(GUEST_ID_KEY).then((value) => {
      if (value) setGuestId(value);
    });
  }, []);

  const currentRank = user
    ? rows.findIndex((item) => item.userId === user.id)
    : guestId
      ? rows.findIndex((item) => item.guestId === guestId)
      : -1;
  const currentEntry = currentRank >= 0 ? rows[currentRank] : undefined;
  const canEditName = currentRank >= 0 && currentRank < 10;

  useEffect(() => {
    if (currentEntry?.name) setDraftName(currentEntry.name);
  }, [currentEntry?.name]);

  const saveName = () => {
    const name = draftName.trim();
    if (name.length < 2) {
      setRenameNotice("Use at least 2 characters.");
      return;
    }
    renameMutation.mutate(
      { name, guestId: isAuthenticated ? undefined : guestId || undefined },
      {
        onSuccess: (result) => {
          if (!result.updated) {
            setRenameNotice(
              "Name editing is available only inside the top 10.",
            );
            return;
          }
          setRenameNotice("Leaderboard name updated.");
          utils.leaderboard.top.invalidate();
        },
        onError: () =>
          setRenameNotice("Could not update the leaderboard name."),
      },
    );
  };

  return (
    <ScreenContainer
      edges={["top", "bottom", "left", "right"]}
      containerClassName="bg-[#101936]"
      safeAreaClassName="bg-[#101936]"
    >
      <View style={styles.root}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <GameText style={styles.backText}>←</GameText>
          </Pressable>
          <View style={styles.headerCopy}>
            <GameText style={styles.kicker}>FAST DROP · WORLD</GameText>
            <GameText style={styles.title}>LEADERBOARD</GameText>
          </View>
          {user?.role === "admin" ? (
            <Pressable
              onPress={() => router.push("/admin")}
              style={styles.adminButton}
            >
              <GameText style={styles.adminButtonText}>ADMIN</GameText>
            </Pressable>
          ) : null}
        </View>

        <View
          style={[styles.identityCard, compact && styles.identityCardCompact]}
        >
          <View>
            <GameText style={styles.label}>PLAYER ACCOUNT</GameText>
            <GameText
              style={[
                styles.identityName,
                compact && styles.identityNameCompact,
              ]}
            >
              {isAuthenticated ? user?.name || "PLAYER" : "GUEST PLAYER"}
            </GameText>
          </View>
          {!isAuthenticated ? (
            <Pressable
              onPress={() => startOAuthLogin()}
              style={styles.signInButton}
            >
              <GameText style={styles.signInText}>SIGN IN</GameText>
            </Pressable>
          ) : (
            <GameText style={styles.syncedText}>SYNCED</GameText>
          )}
        </View>

        {canEditName ? (
          <View style={styles.editCard}>
            <View style={styles.editCopy}>
              <GameText style={styles.editLabel}>TOP 10 PLAYER</GameText>
              <GameText style={styles.editHint}>EDIT YOUR BOARD NAME</GameText>
            </View>
            <TextInput
              value={draftName}
              onChangeText={setDraftName}
              placeholder="PLAYER"
              placeholderTextColor="#A8B2D8"
              maxLength={24}
              autoCapitalize="words"
              returnKeyType="done"
              style={styles.nameInput}
            />
            <Pressable
              onPress={saveName}
              disabled={renameMutation.isPending}
              style={styles.saveButton}
            >
              <GameText style={styles.saveButtonText}>
                {renameMutation.isPending ? "..." : "SAVE"}
              </GameText>
            </Pressable>
            {renameNotice ? (
              <GameText style={styles.renameNotice}>{renameNotice}</GameText>
            ) : null}
          </View>
        ) : null}

        <View style={[styles.boardCard, compact && styles.boardCardCompact]}>
          <View style={styles.boardHeader}>
            <GameText style={styles.boardTitle}>TOP DROPS</GameText>
            <GameText style={styles.boardMeta}>BEST SCORE</GameText>
          </View>
          {currentRank >= 0 ? (
            <View style={styles.placementCard}>
              <GameText style={styles.placementLabel}>YOUR PLACEMENT</GameText>
              <GameText style={styles.placementValue}>
                #{currentRank + 1} ·{" "}
                {currentRank < 10 ? "NAME EDITS UNLOCKED" : "KEEP CLIMBING"}
              </GameText>
            </View>
          ) : null}
          {leaderboard.isLoading ? (
            <ActivityIndicator color="#FFE45E" style={styles.loader} />
          ) : null}
          {leaderboard.isError ? (
            <View>
              <GameText style={styles.emptyText}>
                World scores are offline right now.
              </GameText>
              <Pressable
                onPress={() => leaderboard.refetch()}
                style={styles.retryButton}
              >
                <GameText style={styles.retryText}>TRY AGAIN</GameText>
              </Pressable>
            </View>
          ) : null}
          {!leaderboard.isLoading &&
          !leaderboard.isError &&
          rows.length === 0 ? (
            <GameText style={styles.emptyText}>
              Be the first name on the board.
            </GameText>
          ) : null}
          <FlatList
            data={rows}
            keyExtractor={(item) =>
              `${item.userId ?? "guest"}-${item.guestId ?? "user"}`
            }
            contentContainerStyle={styles.listContent}
            renderItem={({ item, index }) => (
              <View
                style={[styles.row, currentRank === index && styles.currentRow]}
              >
                <GameText style={[styles.rank, index < 3 && styles.topRank]}>
                  {String(index + 1).padStart(2, "0")}
                </GameText>
                <View style={styles.rowNameWrap}>
                  <GameText style={styles.rowName}>
                    {item.name || "PLAYER"}
                    {currentRank === index ? " · YOU" : ""}
                  </GameText>
                  <GameText style={styles.rowLevel}>
                    LEVEL {item.bestLevel}
                  </GameText>
                </View>
                <GameText style={styles.rowScore}>
                  {item.bestScore.toLocaleString()}
                </GameText>
              </View>
            )}
          />
        </View>

        <GameText style={styles.footerNote}>
          {isAuthenticated
            ? "Your best authenticated score syncs after each run."
            : "Play without signing in. Sign in later to keep a permanent account; top-10 players can edit their board name."}
        </GameText>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#101936", padding: 20 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 20,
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
    letterSpacing: 2.2,
  },
  title: {
    color: "#FFF4D6",
    fontSize: 30,
    fontWeight: "900",
    letterSpacing: -0.5,
    marginTop: 4,
  },
  adminButton: {
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 11,
    backgroundColor: "#8C6BFF",
  },
  adminButtonText: {
    color: "#FFF4D6",
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 0.8,
  },
  identityCard: {
    borderRadius: 18,
    padding: 16,
    backgroundColor: "#1B2750",
    borderWidth: 1,
    borderColor: "#FFFFFF18",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  identityCardCompact: { padding: 12 },
  identityNameCompact: { fontSize: 17 },
  label: {
    color: "#31B7FF",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.7,
  },
  identityName: {
    color: "#FFF4D6",
    fontSize: 20,
    fontWeight: "900",
    marginTop: 4,
  },
  signInButton: {
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: "#FF6B5E",
  },
  signInText: {
    color: "#101936",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.1,
  },
  syncedText: {
    color: "#B8F34A",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.2,
  },
  editCard: {
    borderRadius: 16,
    padding: 12,
    backgroundColor: "#24315E",
    borderWidth: 1,
    borderColor: "#B8F34A55",
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 14,
  },
  editCopy: { flex: 1, minWidth: 105 },
  editLabel: {
    color: "#B8F34A",
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1.2,
  },
  editHint: {
    color: "#A8B2D8",
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 0.6,
    marginTop: 3,
  },
  nameInput: {
    minWidth: 100,
    flex: 1,
    color: "#FFF4D6",
    backgroundColor: "#101936",
    borderRadius: 9,
    borderWidth: 1,
    borderColor: "#FFFFFF22",
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
    fontWeight: "800",
  },
  saveButton: {
    borderRadius: 9,
    paddingHorizontal: 12,
    paddingVertical: 9,
    backgroundColor: "#B8F34A",
  },
  saveButtonText: {
    color: "#101936",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.8,
  },
  renameNotice: {
    width: "100%",
    color: "#FFE45E",
    fontSize: 10,
    fontWeight: "800",
  },
  boardCard: {
    flex: 1,
    borderRadius: 22,
    padding: 16,
    backgroundColor: "#1B2750F2",
    borderWidth: 1,
    borderColor: "#FFFFFF18",
  },
  boardCardCompact: { padding: 12 },
  placementCard: {
    marginTop: 12,
    marginBottom: 4,
    padding: 10,
    borderRadius: 12,
    backgroundColor: "#31B7FF18",
    borderWidth: 1,
    borderColor: "#31B7FF44",
  },
  placementLabel: {
    color: "#31B7FF",
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1.4,
  },
  placementValue: {
    color: "#FFF4D6",
    fontSize: 13,
    fontWeight: "900",
    marginTop: 3,
  },
  boardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingBottom: 11,
    borderBottomWidth: 1,
    borderBottomColor: "#FFFFFF18",
  },
  boardTitle: {
    color: "#31B7FF",
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1.7,
  },
  boardMeta: {
    color: "#A8B2D8",
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1.2,
  },
  loader: { marginTop: 24 },
  listContent: { paddingTop: 3, paddingBottom: 8 },
  row: {
    minHeight: 64,
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#FFFFFF12",
  },
  currentRow: { backgroundColor: "#31B7FF12", borderRadius: 10 },
  rank: { width: 38, color: "#A8B2D8", fontSize: 13, fontWeight: "900" },
  topRank: { color: "#FFE45E" },
  rowNameWrap: { flex: 1 },
  rowName: {
    color: "#FFF4D6",
    fontSize: 14,
    fontWeight: "900",
    letterSpacing: 0.3,
  },
  rowLevel: {
    color: "#A8B2D8",
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1,
    marginTop: 3,
  },
  rowScore: { color: "#FFE45E", fontSize: 17, fontWeight: "900" },
  emptyText: {
    color: "#A8B2D8",
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
    marginTop: 30,
  },
  retryButton: {
    alignSelf: "center",
    marginTop: 14,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 9,
    backgroundColor: "#31B7FF",
  },
  retryText: {
    color: "#101936",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.1,
  },
  footerNote: {
    color: "#A8B2D8",
    fontSize: 11,
    lineHeight: 17,
    textAlign: "center",
    marginTop: 14,
  },
});
