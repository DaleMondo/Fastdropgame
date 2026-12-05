import { COOKIE_NAME } from "../shared/const.js";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { TRPCError } from "@trpc/server";
import * as db from "./db";
import { z } from "zod";

const guestIdSchema = z
  .string()
  .trim()
  .min(16)
  .max(64)
  .regex(/^[A-Za-z0-9_-]+$/);
const displayNameSchema = z.string().trim().min(2).max(24);

const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== "admin") {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Admin access required",
    });
  }
  return next();
});

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  leaderboard: router({
    top: publicProcedure
      .input(
        z
          .object({ limit: z.number().int().min(1).max(100).default(50) })
          .optional(),
      )
      .query(({ input }) => db.getWorldLeaderboard(input?.limit ?? 50)),
    submit: publicProcedure
      .input(
        z
          .object({
            guestId: guestIdSchema.optional(),
            score: z.number().int().min(0).max(100000000),
            level: z.number().int().min(1).max(100),
          })
          .refine(({ score, level }) => score <= Math.max(500, level * 5000), {
            message: "Score is not plausible for the submitted level",
          }),
      )
      .mutation(async ({ ctx, input }) => {
        const result = ctx.user
          ? await db.submitBestScore(ctx.user.id, input.score, input.level)
          : input.guestId
            ? await db.submitGuestBestScore(
                input.guestId,
                input.score,
                input.level,
              )
            : (() => {
                throw new TRPCError({
                  code: "BAD_REQUEST",
                  message: "A guest player ID is required",
                });
              })();
        await db.recordAnalyticsEvent({
          eventType: "score_submitted",
          userId: ctx.user?.id,
          guestId: ctx.user ? undefined : input.guestId,
          score: input.score,
          level: input.level,
        });
        return result;
      }),
    rename: publicProcedure
      .input(
        z.object({
          guestId: guestIdSchema.optional(),
          name: displayNameSchema,
        }),
      )
      .mutation(({ ctx, input }) => {
        if (!ctx.user && !input.guestId) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "A guest player ID is required",
          });
        }
        return db.renameTopTenEntry({
          userId: ctx.user?.id,
          guestId: ctx.user ? undefined : input.guestId,
          name: input.name,
        });
      }),
  }),

  analytics: router({
    track: publicProcedure
      .input(
        z.object({
          eventType: z.enum(["app_open", "run_started", "run_completed"]),
          guestId: guestIdSchema.optional(),
          score: z.number().int().min(0).max(100000000).optional(),
          level: z.number().int().min(1).max(100).optional(),
        }),
      )
      .mutation(({ ctx, input }) =>
        db.recordAnalyticsEvent({
          eventType: input.eventType,
          userId: ctx.user?.id,
          guestId: ctx.user ? undefined : input.guestId,
          score: input.score,
          level: input.level,
        }),
      ),
  }),

  admin: router({
    dashboard: adminProcedure.query(() => db.getAdminDashboard()),
  }),
});

export type AppRouter = typeof appRouter;
