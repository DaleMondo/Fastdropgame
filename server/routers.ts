import { COOKIE_NAME } from "../shared/const.js";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import * as db from "./db";
import { z } from "zod";

export const appRouter = router({
  // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  profile: router({
    setName: protectedProcedure
      .input(z.object({ name: z.string().trim().min(2).max(40) }))
      .mutation(async ({ ctx, input }) => {
        await db.updateUserDisplayName(ctx.user.id, input.name);
        return { name: input.name };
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
    submit: protectedProcedure
      .input(
        z
          .object({
            score: z.number().int().min(0).max(100000000),
            level: z.number().int().min(1).max(100),
          })
          .refine(({ score, level }) => score <= Math.max(500, level * 5000), {
            message: "Score is not plausible for the submitted level",
          }),
      )
      .mutation(({ ctx, input }) =>
        db.submitBestScore(ctx.user.id, input.score, input.level),
      ),
  }),

  // TODO: add feature routers here, e.g.
  // todo: router({
  //   list: protectedProcedure.query(({ ctx }) =>
  //     db.getUserTodos(ctx.user.id)
  //   ),
  // }),
});

export type AppRouter = typeof appRouter;
