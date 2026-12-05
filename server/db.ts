import { and, count, desc, eq, gte, inArray, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  analyticsEvents,
  guestLeaderboardEntries,
  InsertUser,
  leaderboardEntries,
  users,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = { openId: user.openId };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = "admin";
      updateSet.role = "admin";
    }

    if (!values.lastSignedIn) values.lastSignedIn = new Date();
    if (Object.keys(updateSet).length === 0)
      updateSet.lastSignedIn = new Date();

    await db
      .insert(users)
      .values(values)
      .onDuplicateKeyUpdate({ set: updateSet });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db
    .select()
    .from(users)
    .where(eq(users.openId, openId))
    .limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateUserDisplayName(userId: number, name: string) {
  const db = await getDb();
  if (!db) return false;
  await db.update(users).set({ name }).where(eq(users.id, userId));
  return true;
}

type LeaderboardRow = {
  userId: number | null;
  guestId: string | null;
  name: string | null;
  bestScore: number;
  bestLevel: number;
};

export async function getWorldLeaderboard(
  limit = 50,
): Promise<LeaderboardRow[]> {
  const db = await getDb();
  if (!db) return [];
  const safeLimit = Math.min(Math.max(limit, 1), 100);

  const [userRows, guestRows] = await Promise.all([
    db
      .select({
        userId: leaderboardEntries.userId,
        name: users.name,
        bestScore: leaderboardEntries.bestScore,
        bestLevel: leaderboardEntries.bestLevel,
      })
      .from(leaderboardEntries)
      .innerJoin(users, eq(users.id, leaderboardEntries.userId)),
    db
      .select({
        guestId: guestLeaderboardEntries.guestId,
        name: guestLeaderboardEntries.name,
        bestScore: guestLeaderboardEntries.bestScore,
        bestLevel: guestLeaderboardEntries.bestLevel,
      })
      .from(guestLeaderboardEntries),
  ]);

  return [
    ...userRows.map((row) => ({ ...row, guestId: null })),
    ...guestRows.map((row) => ({ ...row, userId: null })),
  ]
    .sort((left, right) => {
      if (right.bestScore !== left.bestScore)
        return right.bestScore - left.bestScore;
      return right.bestLevel - left.bestLevel;
    })
    .slice(0, safeLimit);
}

export async function getLeaderboardRank({
  userId,
  guestId,
}: {
  userId?: number;
  guestId?: string;
}) {
  if (!userId && !guestId) return null;
  const rows = await getWorldLeaderboard(100);
  const index = rows.findIndex((row) =>
    userId ? row.userId === userId : row.guestId === guestId,
  );
  return index < 0 ? null : index + 1;
}

export async function submitBestScore(
  userId: number,
  score: number,
  level: number,
) {
  const db = await getDb();
  if (!db) return { accepted: false, bestScore: 0, bestLevel: 1 };
  const safeScore = Math.max(0, Math.floor(score));
  const safeLevel = Math.min(100, Math.max(1, Math.floor(level)));
  const existing = await db
    .select()
    .from(leaderboardEntries)
    .where(eq(leaderboardEntries.userId, userId))
    .limit(1);
  if (existing[0] && existing[0].bestScore >= safeScore) {
    return {
      accepted: false,
      bestScore: existing[0].bestScore,
      bestLevel: existing[0].bestLevel,
    };
  }
  await db
    .insert(leaderboardEntries)
    .values({ userId, bestScore: safeScore, bestLevel: safeLevel })
    .onDuplicateKeyUpdate({
      set: {
        bestScore: safeScore,
        bestLevel: safeLevel,
        updatedAt: new Date(),
      },
    });
  return { accepted: true, bestScore: safeScore, bestLevel: safeLevel };
}

export async function submitGuestBestScore(
  guestId: string,
  score: number,
  level: number,
  name = "PLAYER",
) {
  const db = await getDb();
  if (!db) return { accepted: false, bestScore: 0, bestLevel: 1 };
  const safeScore = Math.max(0, Math.floor(score));
  const safeLevel = Math.min(100, Math.max(1, Math.floor(level)));
  const safeName = name.trim().slice(0, 40) || "PLAYER";
  const existing = await db
    .select()
    .from(guestLeaderboardEntries)
    .where(eq(guestLeaderboardEntries.guestId, guestId))
    .limit(1);

  if (existing[0] && existing[0].bestScore >= safeScore) {
    return {
      accepted: false,
      bestScore: existing[0].bestScore,
      bestLevel: existing[0].bestLevel,
    };
  }

  await db
    .insert(guestLeaderboardEntries)
    .values({
      guestId,
      name: existing[0]?.name ?? safeName,
      bestScore: safeScore,
      bestLevel: safeLevel,
    })
    .onDuplicateKeyUpdate({
      set: {
        bestScore: safeScore,
        bestLevel: safeLevel,
        updatedAt: new Date(),
      },
    });
  return { accepted: true, bestScore: safeScore, bestLevel: safeLevel };
}

export async function renameTopTenEntry({
  userId,
  guestId,
  name,
}: {
  userId?: number;
  guestId?: string;
  name: string;
}) {
  const rank = await getLeaderboardRank({ userId, guestId });
  if (!rank || rank > 10) return { updated: false, rank };

  const db = await getDb();
  if (!db) return { updated: false, rank };
  const safeName = name.trim().slice(0, 40);
  if (userId) {
    await db.update(users).set({ name: safeName }).where(eq(users.id, userId));
  } else if (guestId) {
    await db
      .update(guestLeaderboardEntries)
      .set({ name: safeName })
      .where(eq(guestLeaderboardEntries.guestId, guestId));
  }
  return { updated: true, rank };
}

export async function recordAnalyticsEvent(input: {
  eventType: "app_open" | "run_started" | "run_completed" | "score_submitted";
  userId?: number;
  guestId?: string;
  score?: number;
  level?: number;
}) {
  const db = await getDb();
  if (!db) return false;
  await db.insert(analyticsEvents).values({
    eventType: input.eventType,
    userId: input.userId,
    guestId: input.guestId,
    score: input.score,
    level: input.level,
  });
  return true;
}

export async function getAdminDashboard() {
  const db = await getDb();
  if (!db) {
    return {
      windowHours: 24,
      registeredPlayers: 0,
      guestPlayers: 0,
      activePlayers: 0,
      runsStarted: 0,
      runsCompleted: 0,
      scoreSubmissions: 0,
      topScores: [],
      recentScoreSubmissions: [],
    };
  }

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [registered, guests, active, recentEvents, recentScoreEvents] =
    await Promise.all([
    db.select({ value: count() }).from(users),
    db.select({ value: count() }).from(guestLeaderboardEntries),
    db
      .select({
        value: sql<number>`COUNT(DISTINCT CASE WHEN ${analyticsEvents.userId} IS NOT NULL THEN CONCAT('u:', ${analyticsEvents.userId}) ELSE CONCAT('g:', ${analyticsEvents.guestId}) END)`,
      })
      .from(analyticsEvents)
      .where(gte(analyticsEvents.createdAt, since)),
    db
      .select({ eventType: analyticsEvents.eventType, value: count() })
      .from(analyticsEvents)
      .where(gte(analyticsEvents.createdAt, since))
      .groupBy(analyticsEvents.eventType),
      db
        .select({
          id: analyticsEvents.id,
          userId: analyticsEvents.userId,
          guestId: analyticsEvents.guestId,
          score: analyticsEvents.score,
          level: analyticsEvents.level,
          createdAt: analyticsEvents.createdAt,
        })
        .from(analyticsEvents)
        .where(
          and(
            eq(analyticsEvents.eventType, "score_submitted"),
            gte(analyticsEvents.createdAt, since),
          ),
        )
        .orderBy(desc(analyticsEvents.createdAt))
        .limit(20),
    ]);

  const eventTotals = new Map(
    recentEvents.map((event) => [event.eventType, Number(event.value)]),
  );
  const userIds = recentScoreEvents.flatMap((event) =>
    event.userId === null ? [] : [event.userId],
  );
  const recentUsers = userIds.length
    ? await db
        .select({ id: users.id, name: users.name })
        .from(users)
        .where(inArray(users.id, userIds))
    : [];
  const namesByUserId = new Map(recentUsers.map((user) => [user.id, user.name]));

  return {
    windowHours: 24,
    registeredPlayers: Number(registered[0]?.value ?? 0),
    guestPlayers: Number(guests[0]?.value ?? 0),
    activePlayers: Number(active[0]?.value ?? 0),
    runsStarted: eventTotals.get("run_started") ?? 0,
    runsCompleted: eventTotals.get("run_completed") ?? 0,
    scoreSubmissions: eventTotals.get("score_submitted") ?? 0,
    topScores: await getWorldLeaderboard(10),
    recentScoreSubmissions: recentScoreEvents.map((event) => ({
      id: event.id,
      name: event.userId ? namesByUserId.get(event.userId) ?? "PLAYER" : "GUEST PLAYER",
      score: event.score ?? 0,
      level: event.level ?? 1,
      createdAt: event.createdAt,
    })),
  };
}
