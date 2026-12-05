import {
  index,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export const leaderboardEntries = mysqlTable("leaderboard_entries", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique(),
  bestScore: int("bestScore").default(0).notNull(),
  bestLevel: int("bestLevel").default(1).notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type LeaderboardEntry = typeof leaderboardEntries.$inferSelect;
export type InsertLeaderboardEntry = typeof leaderboardEntries.$inferInsert;

export const guestLeaderboardEntries = mysqlTable(
  "guest_leaderboard_entries",
  {
    id: int("id").autoincrement().primaryKey(),
    guestId: varchar("guestId", { length: 64 }).notNull().unique(),
    name: varchar("name", { length: 40 }).notNull().default("PLAYER"),
    bestScore: int("bestScore").default(0).notNull(),
    bestLevel: int("bestLevel").default(1).notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    guestIdIdx: index("guest_leaderboard_guestId_idx").on(table.guestId),
  }),
);

export type GuestLeaderboardEntry = typeof guestLeaderboardEntries.$inferSelect;
export type InsertGuestLeaderboardEntry =
  typeof guestLeaderboardEntries.$inferInsert;

export const analyticsEvents = mysqlTable(
  "analytics_events",
  {
    id: int("id").autoincrement().primaryKey(),
    eventType: varchar("eventType", { length: 32 }).notNull(),
    userId: int("userId"),
    guestId: varchar("guestId", { length: 64 }),
    score: int("score"),
    level: int("level"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (table) => ({
    eventTypeIdx: index("analytics_events_eventType_idx").on(table.eventType),
    createdAtIdx: index("analytics_events_createdAt_idx").on(table.createdAt),
  }),
);

export type AnalyticsEvent = typeof analyticsEvents.$inferSelect;
export type InsertAnalyticsEvent = typeof analyticsEvents.$inferInsert;
