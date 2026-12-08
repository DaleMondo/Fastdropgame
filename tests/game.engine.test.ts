import { describe, expect, it } from "vitest";

import {
  createInitialGame,
  BOMB_DURATION,
  getBaseScrollSpeed,
  getRemainingBoostSeconds,
  getLevelForDistance,
  getLevelScrollSpeed,
  getStagePalette,
  OPENING_LEDGE_COUNT,
  PICKUP_FALL_INTERVAL,
  PLAYER_RADIUS,
  SLOWDOWN_DURATION,
  isBoostActive,
  isBombActive,
  isSlowActive,
  MAX_SCROLL_SPEED,
  mapAccelerometerToSteer,
  stepGame,
} from "../lib/game/engine";

describe("Ledge Drop game engine", () => {
  it("creates a deterministic ledge course with holes and power-ups", () => {
    const first = createInitialGame(360, 720, 42);
    const second = createInitialGame(360, 720, 42);

    expect(first.ledges.length).toBeGreaterThan(10);
    expect(first.powerUps).toHaveLength(8);
    expect(first.powerUps[0].kind).toBe("speed");
    expect(first.powerUps[1].kind).toBe("clear");
    expect(first.powerUps[2].kind).toBe("slow");
    expect(first.powerUps[3].kind).toBe("bomb");
    expect(first.powerUps[0].y).toBe(
      first.ledges[PICKUP_FALL_INTERVAL - 1].y - PLAYER_RADIUS - 18,
    );
    expect(first.powerUps[1].y).toBe(
      first.ledges[PICKUP_FALL_INTERVAL * 2 - 1].y - PLAYER_RADIUS - 18,
    );
    expect(
      first.powerUps[0].x < first.ledges[PICKUP_FALL_INTERVAL - 1].gapStart ||
        first.powerUps[0].x >
          first.ledges[PICKUP_FALL_INTERVAL - 1].gapStart +
            first.ledges[PICKUP_FALL_INTERVAL - 1].gapWidth,
    ).toBe(true);
    expect(first.ledges[0]).toEqual(second.ledges[0]);
    expect(first.ledges[0].gapWidth).toBeGreaterThanOrEqual(42);
    expect(first.scrollSpeed).toBe(getBaseScrollSpeed(0));
    expect(first.scrollSpeed).toBeLessThan(40);
    expect(first.ledges.slice(0, OPENING_LEDGE_COUNT)).toHaveLength(
      OPENING_LEDGE_COUNT,
    );
    expect(
      first.ledges
        .slice(0, OPENING_LEDGE_COUNT)
        .every((ledge) => ledge.x === 0 && ledge.width === 360),
    ).toBe(true);
    expect(first.ledges[1].y - first.ledges[0].y).toBeLessThan(70);
    for (let index = 1; index < OPENING_LEDGE_COUNT; index += 1) {
      const previousCenter =
        first.ledges[index - 1].gapStart + first.ledges[index - 1].gapWidth / 2;
      const currentCenter =
        first.ledges[index].gapStart + first.ledges[index].gapWidth / 2;
      expect(Math.abs(currentCenter - previousCenter)).toBeGreaterThanOrEqual(
        48,
      );
    }
    for (let left = 0; left < OPENING_LEDGE_COUNT; left += 1) {
      const leftCenter =
        first.ledges[left].gapStart + first.ledges[left].gapWidth / 2;
      for (let right = left + 1; right < OPENING_LEDGE_COUNT; right += 1) {
        const rightCenter =
          first.ledges[right].gapStart + first.ledges[right].gapWidth / 2;
        expect(Math.abs(rightCenter - leftCenter)).toBeGreaterThan(0.5);
      }
    }
    for (let index = 1; index < OPENING_LEDGE_COUNT; index += 1) {
      const previousCenter =
        first.ledges[index - 1].gapStart + first.ledges[index - 1].gapWidth / 2;
      const currentCenter =
        first.ledges[index].gapStart + first.ledges[index].gapWidth / 2;
      expect(previousCenter < 180).not.toBe(currentCenter < 180);
    }
  });

  it("keeps the first frame playable when layout dimensions are temporarily zero", () => {
    const initial = createInitialGame(0, 0, 42);
    const firstFrame = stepGame(initial, 0, 0, 0, 0);

    expect(initial.ledges[0].width).toBe(320);
    expect(initial.player.y).toBeGreaterThan(0);
    expect(firstFrame.event).not.toBe("gameover");
    expect(firstFrame.state.score).toBeGreaterThan(0);
  });

  it("keeps the ball below the danger line on tall browser viewports", () => {
    const initial = createInitialGame(1280, 1100, 42);
    const firstFrame = stepGame(initial, 0, 0, 1280, 1100);

    expect(firstFrame.event).not.toBe("gameover");
  });

  it("starts the ball over the first gap with downward motion", () => {
    const initial = createInitialGame(360, 720, 42);
    const firstGap = initial.ledges[0];
    const firstFrame = stepGame(initial, 0, 0.1, 360, 720);

    expect(initial.player.x).toBeCloseTo(
      firstGap.gapStart + firstGap.gapWidth / 2,
    );
    expect(initial.player.vy).toBeGreaterThan(0);
    expect(firstFrame.state.player.y).toBeGreaterThan(initial.player.y);
  });

  it("reverses tilt direction as requested", () => {
    expect(mapAccelerometerToSteer(0.5)).toBeLessThan(0);
    expect(mapAccelerometerToSteer(-0.5)).toBeGreaterThan(0);
  });

  it("accelerates the scroll as a run continues", () => {
    const initial = createInitialGame(360, 720, 5);
    const early = stepGame(initial, 0, 0.2, 360, 720).state;
    const later = stepGame(
      { ...early, elapsed: 32, distance: 1400 },
      0,
      0.2,
      360,
      720,
    ).state;

    expect(getLevelForDistance(0)).toBe(1);
    expect(getLevelForDistance(99)).toBe(1);
    expect(getLevelForDistance(100)).toBe(2);
    expect(getLevelForDistance(20000)).toBe(100);
    expect(getLevelScrollSpeed(1)).toBeLessThan(getLevelScrollSpeed(50));
    expect(getLevelScrollSpeed(50)).toBeLessThan(getLevelScrollSpeed(100));
    expect(getLevelScrollSpeed(100)).toBe(MAX_SCROLL_SPEED);
    expect(getLevelScrollSpeed(100)).toBe(210);
    expect(later.level).toBeGreaterThan(early.level);
    expect(later.scrollSpeed).toBeGreaterThan(early.scrollSpeed);
    expect(later.ledges[0].color).toBe(
      getStagePalette(1)[later.ledges[0].id % getStagePalette(1).length],
    );
    expect(later.score).toBeGreaterThan(early.score);
    expect(early.score).toBeCloseTo(0.1, 1);
  });

  it("collects speed power-ups and exposes the temporary boost timer", () => {
    const initial = createInitialGame(360, 720, 8);
    const target = initial.powerUps[0];
    const collected = stepGame(
      {
        ...initial,
        player: { ...initial.player, x: target.x, y: target.y },
      },
      0,
      0.016,
      360,
      720,
    ).state;

    expect(isBoostActive(collected)).toBe(true);
    expect(getRemainingBoostSeconds(collected)).toBeGreaterThan(4);
    expect(collected.player.radius).toBeLessThan(PLAYER_RADIUS);
    expect(collected.scrollSpeed).toBe(initial.scrollSpeed);
    expect(collected.score).toBeGreaterThan(100);
  });

  it("clears four ledges with the clearance pickup", () => {
    const initial = createInitialGame(360, 720, 12);
    const target = initial.powerUps[1];
    const before = initial.ledges.length;
    const collected = stepGame(
      {
        ...initial,
        player: { ...initial.player, x: target.x, y: target.y },
      },
      0,
      0.016,
      360,
      720,
    );

    expect(collected.event).toBe("clear");
    expect(collected.state.ledges.length).toBe(before - 4);
    expect(collected.state.powerUps[1].taken).toBe(true);
    expect(initial.powerUps[0].id).not.toBe(initial.powerUps[1].id);
  });

  it("slows the screen for five seconds without changing ball movement", () => {
    const initial = createInitialGame(360, 720, 12);
    const target = initial.powerUps[2];
    const collected = stepGame(
      {
        ...initial,
        player: { ...initial.player, x: target.x, y: target.y },
      },
      0,
      0.016,
      360,
      720,
    ).state;

    expect(isSlowActive(collected)).toBe(true);
    expect(collected.slowUntil - collected.elapsed).toBeCloseTo(
      SLOWDOWN_DURATION,
      1,
    );
    expect(collected.player.radius).toBe(PLAYER_RADIUS);
    expect(collected.scrollSpeed).toBeLessThan(initial.scrollSpeed);
  });

  it("blasts away ledge collisions for one second with the bomb pickup", () => {
    const initial = createInitialGame(360, 720, 12);
    const target = initial.powerUps[3];
    const collected = stepGame(
      {
        ...initial,
        player: { ...initial.player, x: target.x, y: target.y },
      },
      0,
      0.016,
      360,
      720,
    );

    expect(collected.event).toBe("bomb");
    expect(isBombActive(collected.state)).toBe(true);
    expect(collected.state.bombUntil - collected.state.elapsed).toBeCloseTo(
      BOMB_DURATION,
      1,
    );

    const falling = stepGame(collected.state, 0, 0.05, 360, 720).state;
    expect(falling.player.vy).toBeGreaterThan(0);
    expect(falling.player.y).toBeGreaterThan(collected.state.player.y);
  });

  it("drops through a hole even when the ball crosses it at boosted speed", () => {
    const initial = createInitialGame(360, 720, 19);
    const targetLedge = initial.ledges[0];
    const gapStart = 105;
    const gapWidth = 35;
    const configured = {
      ...initial,
      elapsed: 1,
      powerUntil: 10,
      ledges: [
        { ...targetLedge, y: 360, gapStart, gapWidth },
        ...initial.ledges.slice(1),
      ],
      player: {
        ...initial.player,
        x: gapStart - 15,
        y: 360 - PLAYER_RADIUS - 1,
        vx: 1400,
      },
    };

    const result = stepGame(configured, 0, 0.05, 360, 720);

    expect(result.state.player.x).toBeGreaterThan(gapStart + gapWidth);
    expect(result.state.player.y).toBeGreaterThan(360 - PLAYER_RADIUS);
    expect(result.state.player.vy).toBeGreaterThan(0);
  });

  it("ends only when the ball is inside the top danger zone", () => {
    const initial = createInitialGame(360, 720, 10);
    const result = stepGame(
      { ...initial, cameraY: 200, player: { ...initial.player, y: 280 } },
      0,
      0.016,
      360,
      720,
    );

    expect(result.event).toBe("gameover");
  });
});
