export type GameEvent =
  | "powerup"
  | "clear"
  | "slow"
  | "bomb"
  | "gameover"
  | null;
export type PowerUpKind = "speed" | "clear" | "slow" | "bomb";

export type Ledge = {
  id: number;
  y: number;
  x: number;
  width: number;
  gapStart: number;
  gapWidth: number;
  color: string;
};

export type PowerUp = {
  id: number;
  x: number;
  y: number;
  kind: PowerUpKind;
  taken: boolean;
};

export type PlayerState = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotation: number;
  radius: number;
};

export type GameState = {
  elapsed: number;
  cameraY: number;
  distance: number;
  score: number;
  scrollSpeed: number;
  powerUntil: number;
  player: PlayerState;
  ledges: Ledge[];
  powerUps: PowerUp[];
  nextId: number;
  stage: number;
  level: number;
  slowUntil: number;
  bombUntil: number;
};

export const PALETTE = ["#31B7FF", "#FF6B5E", "#B8F34A", "#8C6BFF"];
export const MAX_LEVEL = 100;
export const LEVEL_DISTANCE = 100;
// One collectible every eight ledges is a 25% increase over the previous ten.
export const PICKUP_FALL_INTERVAL = 8;
export const STAGE_PALETTES = [
  ["#31B7FF", "#FF6B5E", "#B8F34A", "#8C6BFF"],
  ["#5BE7FF", "#FF8A65", "#D8FF62", "#B08CFF"],
  ["#45F0C3", "#FF4D9D", "#FFD166", "#6C63FF"],
  ["#FFDB4D", "#FF7A45", "#6FE7FF", "#C084FC"],
  ["#FF4D6D", "#FF9F1C", "#2EC4B6", "#4361EE"],
  ["#F72585", "#4CC9F0", "#F9C74F", "#90BE6D"],
] as const;
export const PLAYER_RADIUS = 13;
export const MAX_SCROLL_SPEED = 210;
export const LEDGE_HEIGHT = 9;
export const OPENING_LEDGE_COUNT = 7;
export const REMOVED_OPENING_LEDGE_COUNT = 3;
export const DANGER_RATIO = 0.14;
export const LOW_ZONE_RATIO = 0.72;
export const SLOWDOWN_DURATION = 5;
export const BOMB_DURATION = 1;

export function getLevelForDistance(distance: number) {
  return Math.min(
    MAX_LEVEL,
    1 + Math.floor(Math.max(0, distance) / LEVEL_DISTANCE),
  );
}

export function getLevelScrollSpeed(level: number) {
  const normalized = clamp(level, 1, MAX_LEVEL) - 1;
  return 22 + (normalized / (MAX_LEVEL - 1)) * (MAX_SCROLL_SPEED - 22);
}

/** Backwards-compatible helper for callers that treat elapsed distance as progress. */
export function getBaseScrollSpeed(progress: number) {
  return getLevelScrollSpeed(getLevelForDistance(progress));
}

export function getStagePalette(stage: number) {
  return STAGE_PALETTES[Math.max(0, stage) % STAGE_PALETTES.length];
}

const OPENING_HOLE_POSITIONS = [
  0.78, 0.22, 0.7, 0.3, 0.84, 0.16, 0.64, 0.36, 0.76, 0.24,
];
const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/** Right tilt steers left; left tilt steers right. */
export function mapAccelerometerToSteer(
  x: number,
  sensitivity = 2.35,
  offset = 0,
) {
  return clamp(-(x - offset) * sensitivity, -1, 1);
}

function mulberry32(seed: number) {
  return () => {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function chooseGapStart(
  width: number,
  gapWidth: number,
  random: () => number,
  previousGapCenter: number | null,
  preferredSide: number,
) {
  const edgeInset = PLAYER_RADIUS + 8;
  const minStart = edgeInset;
  const maxStart = Math.max(minStart, width - edgeInset - gapWidth);
  const minCenter = minStart + gapWidth / 2;
  const maxCenter = maxStart + gapWidth / 2;
  const sideMin =
    preferredSide === 0 ? minCenter : Math.max(minCenter, width * 0.62);
  const sideMax =
    preferredSide === 0
      ? Math.min(maxCenter, width * 0.38)
      : Math.min(maxCenter, width * 0.84);
  const safeMin = Math.min(sideMin, sideMax);
  const safeMax = Math.max(sideMin, sideMax);
  const minimumCenterShift = Math.max(48, width * 0.18);
  let center = safeMin + random() * Math.max(1, safeMax - safeMin);

  if (previousGapCenter !== null) {
    for (let attempt = 0; attempt < 48; attempt += 1) {
      center = safeMin + random() * Math.max(1, safeMax - safeMin);
      if (Math.abs(center - previousGapCenter) >= minimumCenterShift) break;
    }
  }

  return clamp(center - gapWidth / 2, minStart, maxStart);
}

function chooseOpeningGapStart(
  width: number,
  gapWidth: number,
  position: number,
  random: () => number,
) {
  const edgeInset = PLAYER_RADIUS + 8;
  const minCenter = edgeInset + gapWidth / 2;
  const maxCenter = width - edgeInset - gapWidth / 2;
  const centerRange = Math.max(1, maxCenter - minCenter);
  const jitter = (random() - 0.5) * Math.min(10, centerRange / 16);
  const center = clamp(
    minCenter + centerRange * position + jitter,
    minCenter,
    maxCenter,
  );
  return center - gapWidth / 2;
}

function makeLedge(
  index: number,
  y: number,
  width: number,
  random: () => number,
  id: number,
  previousGapCenter: number | null,
  preferredSide: number,
  openingPosition: number | null = null,
): Ledge {
  const gapWidth = clamp(PLAYER_RADIUS * 3.1 + random() * 6, 48, 58);
  const gapStart =
    openingPosition === null
      ? chooseGapStart(
          width,
          gapWidth,
          random,
          previousGapCenter,
          preferredSide,
        )
      : chooseOpeningGapStart(width, gapWidth, openingPosition, random);

  return {
    id,
    y,
    x: 0,
    width,
    gapStart,
    gapWidth,
    color: PALETTE[index % PALETTE.length],
  };
}

function openingSpacing(height: number) {
  return clamp(height * 0.078, 48, 58);
}

function postOpeningSpacing(height: number) {
  return clamp(height * 0.13, 88, 106);
}

function makePowerUp(
  ledge: Ledge,
  width: number,
  id: number,
  levelNumber: number,
): PowerUp {
  const leftLength = Math.max(0, ledge.gapStart - ledge.x);
  const rightStart = ledge.gapStart + ledge.gapWidth;
  const rightLength = Math.max(0, ledge.x + ledge.width - rightStart);
  const useLeftSegment = leftLength >= rightLength;
  const x = useLeftSegment
    ? ledge.x + leftLength * 0.52
    : rightStart + rightLength * 0.48;

  return {
    id,
    x: clamp(x, 26, width - 26),
    y: ledge.y - PLAYER_RADIUS - 18,
    kind: (() => {
      const pickupCycle =
        Math.floor((levelNumber - 1) / PICKUP_FALL_INTERVAL) % 4;
      return pickupCycle === 0
        ? "speed"
        : pickupCycle === 1
          ? "clear"
          : pickupCycle === 2
            ? "slow"
            : "bomb";
    })(),
    taken: false,
  };
}

export function createInitialGame(
  width: number,
  height: number,
  seed = Math.floor(Math.random() * 100000),
) {
  width = Math.max(width, 320);
  height = Math.max(height, 568);
  const random = mulberry32(seed);
  const ledges: Ledge[] = [];
  const powerUps: PowerUp[] = [];
  const firstSpacing = openingSpacing(height);
  const laterSpacing = postOpeningSpacing(height);
  const openingReverse = random() > 0.5;
  let y =
    Math.max(180, height * 0.27) + firstSpacing * REMOVED_OPENING_LEDGE_COUNT;
  let nextId = 1;
  let previousGapCenter: number | null = null;

  for (let index = 0; index < 70; index += 1) {
    const openingPosition =
      index < OPENING_LEDGE_COUNT
        ? openingReverse
          ? 1 - OPENING_HOLE_POSITIONS[index]
          : OPENING_HOLE_POSITIONS[index]
        : null;
    const ledge = makeLedge(
      index,
      y,
      width,
      random,
      nextId++,
      previousGapCenter,
      index % 2,
      openingPosition,
    );
    ledges.push(ledge);
    previousGapCenter = ledge.gapStart + ledge.gapWidth / 2;

    if ((index + 1) % PICKUP_FALL_INTERVAL === 0) {
      powerUps.push(makePowerUp(ledge, width, nextId++, index + 1));
    }

    if (index < OPENING_LEDGE_COUNT - 1) {
      y += firstSpacing;
    } else {
      y += laterSpacing + random() * 20;
    }
  }

  return {
    elapsed: 0,
    cameraY: 0,
    distance: 0,
    score: 0,
    scrollSpeed: getBaseScrollSpeed(0),
    powerUntil: 0,
    slowUntil: 0,
    bombUntil: 0,
    stage: 0,
    level: 1,
    player: {
      x: ledges[0].gapStart + ledges[0].gapWidth / 2,
      y: Math.max(150, height * (DANGER_RATIO + 0.08)),
      vx: 0,
      // Give the opening frame visible downward motion so the ball cannot
      // appear suspended while the player gets oriented.
      vy: 90,
      rotation: 0,
      radius: PLAYER_RADIUS,
    },
    ledges,
    powerUps,
    nextId,
  } satisfies GameState;
}

function addMoreWorld(
  state: GameState,
  width: number,
  height: number,
  randomSeed: number,
) {
  const random = mulberry32(randomSeed);
  const ledges = [...state.ledges];
  const powerUps = [...state.powerUps];
  const spacing = postOpeningSpacing(height);
  let lastY = ledges[ledges.length - 1]?.y ?? state.cameraY + height;
  let previousGapCenter = ledges[ledges.length - 1]
    ? ledges[ledges.length - 1].gapStart +
      ledges[ledges.length - 1].gapWidth / 2
    : null;
  let nextId = state.nextId;

  while (lastY < state.cameraY + height * 4.2) {
    lastY += spacing + random() * 20;
    const ledge = makeLedge(
      ledges.length,
      lastY,
      width,
      random,
      nextId++,
      previousGapCenter,
      ledges.length % 2,
    );
    ledges.push(ledge);
    previousGapCenter = ledge.gapStart + ledge.gapWidth / 2;
    if (ledges.length % PICKUP_FALL_INTERVAL === 0) {
      powerUps.push(makePowerUp(ledge, width, nextId++, ledges.length));
    }
  }

  return { ...state, ledges, powerUps, nextId };
}

export function stepGame(
  state: GameState,
  tilt: number,
  dt: number,
  width: number,
  height: number,
): { state: GameState; event: GameEvent } {
  width = Math.max(width, 320);
  height = Math.max(height, 568);
  const safeDt = clamp(dt, 0.001, 0.05);
  const nextElapsed = state.elapsed + safeDt;
  const acceleration = clamp(tilt, -1, 1);
  const boostActive = state.powerUntil > nextElapsed;
  const slowActive = state.slowUntil > nextElapsed;
  const bombActive = state.bombUntil > nextElapsed;
  const movementMultiplier = boostActive ? 1.92 : 1;
  const activeRadius = boostActive ? PLAYER_RADIUS * 0.68 : PLAYER_RADIUS;
  const level = getLevelForDistance(
    state.distance + getLevelScrollSpeed(state.level) * safeDt,
  );
  const stage = Math.floor((level - 1) / 10);
  const baseScrollSpeed = getLevelScrollSpeed(level);
  // Adaptive tracking assist keeps the ball visible during the gentle opening.
  const previousScreenY = state.player.y - state.cameraY;
  const trackingPressure = clamp(
    (previousScreenY / Math.max(1, height) - 0.72) / 0.18,
    0,
    1,
  );
  const openingAssist = clamp(1 - (level - 1) / 12, 0, 1);
  const collectingPowerUp = state.powerUps.some(
    (powerUp) =>
      !powerUp.taken &&
      Math.hypot(state.player.x - powerUp.x, state.player.y - powerUp.y) <
        PLAYER_RADIUS + 24,
  );
  const collectingSlowdown = state.powerUps.some(
    (powerUp) =>
      powerUp.kind === "slow" &&
      !powerUp.taken &&
      Math.hypot(state.player.x - powerUp.x, state.player.y - powerUp.y) <
        PLAYER_RADIUS + 24,
  );
  const fallAssist = Math.max(0, state.player.vy - 520) * 0.12;
  const trackingAssist = collectingPowerUp
    ? 0
    : clamp(trackingPressure * openingAssist * 110 + fallAssist, 0, 125);
  const scrollSpeed = Math.min(
    MAX_SCROLL_SPEED,
    (baseScrollSpeed + trackingAssist) *
      (slowActive || collectingSlowdown ? 0.56 : 1),
  );
  const cameraY = state.cameraY + scrollSpeed * safeDt;
  const previousY = state.player.y;
  const previousX = state.player.x;
  const maxHorizontalSpeed = 720 * movementMultiplier;
  let vx = state.player.vx + acceleration * 3400 * safeDt * movementMultiplier;
  vx *= Math.pow(0.9, safeDt * 60);
  vx = clamp(vx, -maxHorizontalSpeed, maxHorizontalSpeed);
  let x = state.player.x + vx * safeDt;
  const edgePadding = activeRadius + 5;
  if (x < edgePadding || x > width - edgePadding) {
    x = clamp(x, edgePadding, width - edgePadding);
    vx *= -0.4;
  }

  let y =
    state.player.y + state.player.vy * safeDt + 0.5 * 1080 * safeDt * safeDt;
  let vy = state.player.vy + 1080 * safeDt;

  for (const ledge of bombActive ? [] : state.ledges) {
    const crossedTopSurface =
      previousY + activeRadius <= ledge.y && y + activeRadius >= ledge.y;
    const restingOnSurface =
      y + activeRadius >= ledge.y && y - activeRadius < ledge.y;
    const pathMinX = Math.min(previousX, x) - activeRadius;
    const pathMaxX = Math.max(previousX, x) + activeRadius;
    const insideLedge = pathMaxX > ledge.x && pathMinX < ledge.x + ledge.width;
    const insideGap =
      pathMinX < ledge.gapStart + ledge.gapWidth + activeRadius * 0.48 &&
      pathMaxX > ledge.gapStart - activeRadius * 0.48;
    if (
      (crossedTopSurface || restingOnSurface) &&
      insideLedge &&
      !insideGap &&
      vy >= 0
    ) {
      y = ledge.y - activeRadius;
      vy = 0;
      break;
    }
  }

  const rotation =
    state.player.rotation + (vx / Math.max(1, PLAYER_RADIUS)) * safeDt * 1.5;
  let score = state.score + safeDt * 2;
  const distance = Math.max(state.distance, cameraY);
  let powerUntil = state.powerUntil;
  let slowUntil = state.slowUntil;
  let bombUntil = state.bombUntil;
  let event: GameEvent = null;
  let clearRequested = false;
  const powerUps = state.powerUps.map((powerUp) => {
    if (
      !powerUp.taken &&
      Math.hypot(x - powerUp.x, y - powerUp.y) < PLAYER_RADIUS + 24
    ) {
      score +=
        powerUp.kind === "speed" ? 150 : powerUp.kind === "bomb" ? 220 : 180;
      if (powerUp.kind === "speed") {
        powerUntil = Math.max(powerUntil, nextElapsed + 5.2);
        event = "powerup";
      } else if (powerUp.kind === "clear") {
        clearRequested = true;
        event = "clear";
      } else {
        if (powerUp.kind === "slow") {
          slowUntil = Math.max(slowUntil, nextElapsed + SLOWDOWN_DURATION);
          event = "slow";
        } else {
          bombUntil = Math.max(bombUntil, nextElapsed + BOMB_DURATION);
          event = "bomb";
        }
      }
      return { ...powerUp, taken: true };
    }
    return powerUp;
  });

  let nextLedges = state.ledges;
  if (clearRequested) {
    const beneath = state.ledges
      .filter((ledge) => ledge.y > y)
      .sort((a, b) => a.y - b.y)
      .slice(0, 4);
    const removed = new Set(beneath.map((ledge) => ledge.id));
    nextLedges = state.ledges.filter((ledge) => !removed.has(ledge.id));
  }

  const nextBase = {
    ...state,
    elapsed: nextElapsed,
    cameraY,
    distance,
    score,
    scrollSpeed,
    powerUntil,
    slowUntil,
    bombUntil,
    ledges: nextLedges,
    powerUps,
    player: {
      x,
      y,
      vx,
      vy,
      rotation,
      radius: powerUntil > nextElapsed ? PLAYER_RADIUS * 0.68 : PLAYER_RADIUS,
    },
    stage,
    level,
  };
  const expandedState = addMoreWorld(
    nextBase,
    width,
    height,
    Math.floor(nextElapsed * 1000) + state.nextId * 17,
  );
  const stagePalette = getStagePalette(stage);
  const nextState = {
    ...expandedState,
    ledges: expandedState.ledges.map((ledge) => ({
      ...ledge,
      color: stagePalette[ledge.id % stagePalette.length],
    })),
  };
  const screenY = y - cameraY;
  const dangerY = height * DANGER_RATIO;
  if (screenY < dangerY) {
    event = "gameover";
  }

  return { state: nextState, event };
}

export function formatScore(score: number) {
  return Math.floor(score).toString().padStart(5, "0");
}

export function isInLowZone(state: GameState, height: number) {
  return state.player.y - state.cameraY > height * LOW_ZONE_RATIO;
}

export function isBoostActive(state: GameState) {
  return state.powerUntil > state.elapsed;
}

export function getRemainingBoostSeconds(state: GameState) {
  return Math.max(0, state.powerUntil - state.elapsed);
}

export function isSlowActive(state: GameState) {
  return state.slowUntil > state.elapsed;
}

export function getRemainingSlowSeconds(state: GameState) {
  return Math.max(0, state.slowUntil - state.elapsed);
}

export function isBombActive(state: GameState) {
  return state.bombUntil > state.elapsed;
}

export function getRemainingBombSeconds(state: GameState) {
  return Math.max(0, state.bombUntil - state.elapsed);
}
