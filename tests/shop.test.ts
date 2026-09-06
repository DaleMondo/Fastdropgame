import { describe, expect, it } from "vitest";

import { BALL_CATALOG, getBallSkin, purchaseBall } from "../lib/game/shop";

describe("Ledge Drop ball shop", () => {
  it("defines 20 balls from 100 to 20000 points with two 500-point options", () => {
    expect(BALL_CATALOG).toHaveLength(20);
    const premiumPrices = BALL_CATALOG.slice(1).map((ball) => ball.price);
    expect(Math.min(...premiumPrices)).toBe(100);
    expect(Math.max(...premiumPrices)).toBe(20000);
    expect(premiumPrices.filter((price) => price === 500)).toHaveLength(2);
    expect(getBallSkin("classic").shape).toBe("football");
    expect(getBallSkin("baseball").shape).toBe("baseball");
    expect(getBallSkin("bowling").shape).toBe("bowling");
    expect(getBallSkin("tennis").price).toBe(20000);
    expect(getBallSkin("tennis").shape).toBe("tennis");
    expect(BALL_CATALOG.filter((ball) => ball.shape === "pattern").length).toBeGreaterThan(10);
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
