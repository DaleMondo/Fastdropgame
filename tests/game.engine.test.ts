import { describe, expect, it } from "vitest";

import {
  createInitialGame,
  getBaseScrollSpeed,
  getRemainingBoostSeconds,
  getScrollStage,
  getStagePalette,
  OPENING_LEDGE_COUNT,
  isBoostActive,
  mapAccelerometerToSteer,
  stepGame,
} from "../lib/game/engine";

describe("Ledge Drop game engine", () => {
  it("creates a deterministic ledge course with holes and power-ups", () => {
    const first = createInitialGame(360, 720, 42);
    const second = createInitialGame(360, 720, 42);

    expect(first.ledges.length).toBeGreaterThan(10);
    expect(first.powerUps.length).toBeGreaterThan(2);
    expect(first.powerUps[0].x).toBeCloseTo(first.ledges[4].gapStart + first.ledges[4].gapWidth / 2, 0);
    expect(first.powerUps[1].x).toBeCloseTo(first.ledges[9].gapStart + first.ledges[9].gapWidth / 2, 0);
    expect(first.ledges[0]).toEqual(second.ledges[0]);
    expect(first.ledges[0].gapWidth).toBeGreaterThanOrEqual(38);
    expect(first.scrollSpeed).toBe(getBaseScrollSpeed(0));
    expect(first.scrollSpeed).toBeLessThan(48);
    expect(first.ledges.slice(0, OPENING_LEDGE_COUNT)).toHaveLength(OPENING_LEDGE_COUNT);
    expect(first.ledges.slice(0, OPENING_LEDGE_COUNT).every((ledge) => ledge.x === 0 && ledge.width === 360)).toBe(true);
    expect(first.ledges[1].y - first.ledges[0].y).toBeLessThan(70);
    for (let index = 1; index < OPENING_LEDGE_COUNT; index += 1) {
      const previousCenter = first.ledges[index - 1].gapStart + first.ledges[index - 1].gapWidth / 2;
      const currentCenter = first.ledges[index].gapStart + first.ledges[index].gapWidth / 2;
      expect(Math.abs(currentCenter - previousCenter)).toBeGreaterThanOrEqual(48);
    }
    for (let left = 0; left < OPENING_LEDGE_COUNT; left += 1) {
      const leftCenter = first.ledges[left].gapStart + first.ledges[left].gapWidth / 2;
      for (let right = left + 1; right < OPENING_LEDGE_COUNT; right += 1) {
        const rightCenter = first.ledges[right].gapStart + first.ledges[right].gapWidth / 2;
        expect(Math.abs(rightCenter - leftCenter)).toBeGreaterThan(0.5);
      }
    }
    for (let index = 1; index < OPENING_LEDGE_COUNT; index += 1) {
      const previousCenter = first.ledges[index - 1].gapStart + first.ledges[index - 1].gapWidth / 2;
      const currentCenter = first.ledges[index].gapStart + first.ledges[index].gapWidth / 2;
      expect(previousCenter < 180).not.toBe(currentCenter < 180);
    }
  });

  it("reverses tilt direction as requested", () => {
    expect(mapAccelerometerToSteer(0.5)).toBeLessThan(0);
    expect(mapAccelerometerToSteer(-0.5)).toBeGreaterThan(0);
  });

  it("accelerates the scroll as a run continues", () => {
    const initial = createInitialGame(360, 720, 5);
    const early = stepGame(initial, 0, 0.2, 360, 720).state;
    const later = stepGame({ ...early, elapsed: 32, distance: 1400 }, 0, 0.2, 360, 720).state;

    expect(getScrollStage(29.99)).toBe(0);
    expect(getScrollStage(30)).toBe(1);
    expect(later.stage).toBe(1);
    expect(later.scrollSpeed).toBeGreaterThan(early.scrollSpeed);
    expect(later.ledges[0].color).toBe(getStagePalette(1)[later.ledges[0].id % getStagePalette(1).length]);
    expect(later.score).toBeGreaterThan(early.score);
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
    expect(getRemainingBoostSeconds(collected)).toBeGreaterThan(3);
    expect(collected.score).toBeGreaterThan(100);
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
