import { describe, expect, it } from "vitest";

import { BALL_CATALOG, getBallSkin, purchaseBall } from "../lib/game/shop";

describe("Ledge Drop ball shop", () => {
  it("defines the basic ball and the requested 500/1000 point prices", () => {
    expect(BALL_CATALOG.map((ball) => ball.price)).toEqual([0, 500, 1000]);
    expect(getBallSkin("missing").id).toBe("classic");
  });

  it("does not purchase a ball without enough banked points", () => {
    const result = purchaseBall(499, ["classic"], "volt");
    expect(result.success).toBe(false);
    expect(result.points).toBe(499);
    expect(result.ownedBallIds).toEqual(["classic"]);
  });

  it("purchases and persists ownership for both premium balls", () => {
    const volt = purchaseBall(500, ["classic"], "volt");
    expect(volt.success).toBe(true);
    expect(volt.points).toBe(0);
    expect(volt.ownedBallIds).toContain("volt");

    const inferno = purchaseBall(1000, volt.ownedBallIds, "inferno");
    expect(inferno.success).toBe(true);
    expect(inferno.points).toBe(0);
    expect(inferno.ownedBallIds).toEqual(["classic", "volt", "inferno"]);
  });

  it("does not charge again when selecting an owned ball", () => {
    const result = purchaseBall(12, ["classic", "volt"], "volt");
    expect(result.success).toBe(true);
    expect(result.points).toBe(12);
    expect(result.ownedBallIds).toEqual(["classic", "volt"]);
  });
});
