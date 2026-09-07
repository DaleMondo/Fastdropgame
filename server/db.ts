import { desc, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, leaderboardEntries, users } from "../drizzle/schema";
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
    const values: InsertUser = {
      openId: user.openId,
    };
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

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function updateUserDisplayName(userId: number, name: string) {
  const db = await getDb();
  if (!db) return false;
  await db.update(users).set({ name }).where(eq(users.id, userId));
  return true;
}

export async function getWorldLeaderboard(limit = 50) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select({
      userId: leaderboardEntries.userId,
      name: users.name,
      bestScore: leaderboardEntries.bestScore,
      bestLevel: leaderboardEntries.bestLevel,
    })
    .from(leaderboardEntries)
    .innerJoin(users, eq(users.id, leaderboardEntries.userId))
    .orderBy(desc(leaderboardEntries.bestScore), desc(leaderboardEntries.bestLevel))
    .limit(Math.min(Math.max(limit, 1), 100));
}

export async function submitBestScore(userId: number, score: number, level: number) {
  const db = await getDb();
  if (!db) return { accepted: false, bestScore: 0, bestLevel: 1 };
  const safeScore = Math.max(0, Math.floor(score));
  const safeLevel = Math.min(100, Math.max(1, Math.floor(level)));
  const existing = await db.select().from(leaderboardEntries).where(eq(leaderboardEntries.userId, userId)).limit(1);
  if (existing[0] && existing[0].bestScore >= safeScore) {
    return { accepted: false, bestScore: existing[0].bestScore, bestLevel: existing[0].bestLevel };
  }
  await db.insert(leaderboardEntries).values({ userId, bestScore: safeScore, bestLevel: safeLevel }).onDuplicateKeyUpdate({
    set: { bestScore: safeScore, bestLevel: safeLevel, updatedAt: new Date() },
  });
  return { accepted: true, bestScore: safeScore, bestLevel: safeLevel };
}

