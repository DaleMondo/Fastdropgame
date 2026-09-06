export type GameEvent = "powerup" | "gameover" | null;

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
  taken: boolean;
};

export type PlayerState = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotation: number;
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
};

export const PALETTE = ["#31B7FF", "#FF6B5E", "#B8F34A", "#8C6BFF"];
export const PLAYER_RADIUS = 15;
export const LEDGE_HEIGHT = 9;
export const DANGER_RATIO = 0.14;
export const LOW_ZONE_RATIO = 0.72;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * The physical mapping intentionally feels inverted: tilting right steers left,
 * and tilting left steers right, matching the requested control direction.
 */
export function mapAccelerometerToSteer(x: number) {
  return clamp(-x * 2.35, -1, 1);
}

function mulberry32(seed: number) {
  return () => {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeLedge(index: number, y: number, width: number, random: () => number, id: number): Ledge {
  const row = index % 2;
  const platformWidth = clamp(PLAYER_RADIUS * (3.9 + random() * 0.9), 58, 74);
  const rowJitter = (random() - 0.5) * 26;
  const x = row === 0
    ? clamp(18 + rowJitter, 8, width - platformWidth - 8)
    : clamp(width - platformWidth - 18 + rowJitter, 8, width - platformWidth - 8);
  const gapWidth = clamp(18 + random() * 10, 18, 28);
  const gapStart = clamp(
    x + platformWidth * (0.32 + random() * 0.28),
    x + 17,
    x + platformWidth - gapWidth - 17,
  );

  return {
    id,
    y,
    x,
    width: platformWidth,
    gapStart,
    gapWidth,
    color: PALETTE[index % PALETTE.length],
  };
}

export function createInitialGame(width: number, height: number, seed = Math.floor(Math.random() * 100000)) {
  const random = mulberry32(seed);
  const ledges: Ledge[] = [];
  const powerUps: PowerUp[] = [];
  const spacing = clamp(height * 0.23, 150, 190);
  let y = Math.max(250, height * 0.34);
  let nextId = 1;

  for (let index = 0; index < 84; index += 1) {
    const ledge = makeLedge(index, y, width, random, nextId++);
    ledges.push(ledge);

    if (index > 3 && index % 6 === 0) {
      const powerX = clamp(ledge.x + ledge.width / 2 + (random() - 0.5) * 22, 26, width - 26);
      powerUps.push({ id: nextId++, x: powerX, y: y - spacing * 0.46, taken: false });
    }

    y += spacing + random() * 42;
  }

  return {
    elapsed: 0,
    cameraY: 0,
    distance: 0,
    score: 0,
    scrollSpeed: 64,
    powerUntil: 0,
    player: { x: width / 2, y: Math.min(150, height * 0.25), vx: 0, vy: 0, rotation: 0 },
    ledges,
    powerUps,
    nextId,
  } satisfies GameState;
}

function addMoreWorld(state: GameState, width: number, height: number, randomSeed: number) {
  const random = mulberry32(randomSeed);
  const ledges = [...state.ledges];
  const powerUps = [...state.powerUps];
  const spacing = clamp(height * 0.23, 150, 190);
  let lastY = ledges[ledges.length - 1]?.y ?? state.cameraY + height;
  let nextId = state.nextId;

  while (lastY < state.cameraY + height * 4.2) {
    lastY += spacing + random() * 42;
    const ledge = makeLedge(ledges.length, lastY, width, random, nextId++);
    ledges.push(ledge);
    if (ledges.length % 6 === 0) {
      powerUps.push({
        id: nextId++,
        x: clamp(ledge.x + ledge.width / 2 + (random() - 0.5) * 22, 26, width - 26),
        y: lastY - spacing * 0.46,
        taken: false,
      });
    }
  }

  return { ...state, ledges, powerUps, nextId };
}

export function stepGame(state: GameState, tilt: number, dt: number, width: number, height: number): { state: GameState; event: GameEvent } {
  const safeDt = clamp(dt, 0.001, 0.05);
  const nextElapsed = state.elapsed + safeDt;
  const acceleration = clamp(tilt, -1, 1);
  const boostActive = state.powerUntil > nextElapsed;
  const speedMultiplier = boostActive ? 1.72 : 1;
  const scrollSpeed = clamp(64 + nextElapsed * 18 + state.distance * 0.014, 64, 900);
  const cameraY = state.cameraY + scrollSpeed * safeDt;
  const previousY = state.player.y;
  const maxHorizontalSpeed = 720 * speedMultiplier;
  let vx = state.player.vx + acceleration * 3400 * safeDt * speedMultiplier;
  vx *= Math.pow(0.9, safeDt * 60);
  vx = clamp(vx, -maxHorizontalSpeed, maxHorizontalSpeed);
  let x = state.player.x + vx * safeDt;
  const edgePadding = PLAYER_RADIUS + 5;
  if (x < edgePadding || x > width - edgePadding) {
    x = clamp(x, edgePadding, width - edgePadding);
    vx *= -0.4;
  }

  let y = state.player.y + state.player.vy * safeDt + 0.5 * 1080 * safeDt * safeDt;
  let vy = state.player.vy + 1080 * safeDt;

  for (const ledge of state.ledges) {
    const crossedTopSurface = previousY + PLAYER_RADIUS <= ledge.y && y + PLAYER_RADIUS >= ledge.y;
    const restingOnSurface = y + PLAYER_RADIUS >= ledge.y && y - PLAYER_RADIUS < ledge.y;
    const insideLedge = x > ledge.x - PLAYER_RADIUS && x < ledge.x + ledge.width + PLAYER_RADIUS;
    const insideGap = x > ledge.gapStart - PLAYER_RADIUS * 0.48 && x < ledge.gapStart + ledge.gapWidth + PLAYER_RADIUS * 0.48;
    if ((crossedTopSurface || restingOnSurface) && insideLedge && !insideGap && vy >= 0) {
      y = ledge.y - PLAYER_RADIUS;
      vy = 0;
      break;
    }
  }

  const rotation = state.player.rotation + (vx / Math.max(1, PLAYER_RADIUS)) * safeDt * 1.5;
  let score = state.score + safeDt * (1.2 + Math.max(0, height * LOW_ZONE_RATIO - (y - cameraY)) / height);
  const distance = Math.max(state.distance, cameraY);
  let powerUntil = state.powerUntil;
  let event: GameEvent = null;
  const powerUps = state.powerUps.map((powerUp) => {
    if (!powerUp.taken && Math.hypot(x - powerUp.x, y - powerUp.y) < PLAYER_RADIUS + 20) {
      powerUntil = Math.max(powerUntil, nextElapsed + 4.2);
      score += 125;
      event = "powerup";
      return { ...powerUp, taken: true };
    }
    return powerUp;
  });

  const nextBase = {
    ...state,
    elapsed: nextElapsed,
    cameraY,
    distance,
    score,
    scrollSpeed,
    powerUntil,
    powerUps,
    player: { x, y, vx, vy, rotation },
  };
  const nextState = addMoreWorld(nextBase, width, height, Math.floor(nextElapsed * 1000) + state.nextId * 17);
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
