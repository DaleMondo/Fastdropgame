export type GameEvent = "powerup" | "gameover" | null;

export type Ledge = {
  id: number;
  y: number;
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
export const PLAYER_RADIUS = 23;
export const DANGER_RATIO = 0.14;
export const LOW_ZONE_RATIO = 0.72;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function mulberry32(seed: number) {
  return () => {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createInitialGame(width: number, height: number, seed = Math.floor(Math.random() * 100000)) {
  const random = mulberry32(seed);
  const ledges: Ledge[] = [];
  const powerUps: PowerUp[] = [];
  const spacing = clamp(height * 0.31, 190, 250);
  let y = Math.max(260, height * 0.42);
  let nextId = 1;

  for (let index = 0; index < 34; index += 1) {
    const gapWidth = clamp(width * (0.2 + random() * 0.08), 76, 112);
    const gapStart = 28 + random() * Math.max(30, width - gapWidth - 56);
    const ledge = {
      id: nextId++,
      y,
      gapStart,
      gapWidth,
      color: PALETTE[index % PALETTE.length],
    };
    ledges.push(ledge);

    if (index > 1 && index % 2 === 0) {
      const powerX = clamp(gapStart + gapWidth / 2 + (random() - 0.5) * width * 0.35, 34, width - 34);
      powerUps.push({ id: nextId++, x: powerX, y: y - spacing * 0.48, taken: false });
    }

    y += spacing + random() * 56;
  }

  return {
    elapsed: 0,
    cameraY: 0,
    distance: 0,
    score: 0,
    scrollSpeed: 20,
    powerUntil: 0,
    player: { x: width / 2, y: Math.min(170, height * 0.28), vx: 0, vy: 0, rotation: 0 },
    ledges,
    powerUps,
    nextId,
  } satisfies GameState;
}

function addMoreWorld(state: GameState, width: number, height: number, randomSeed: number) {
  const random = mulberry32(randomSeed);
  const ledges = [...state.ledges];
  const powerUps = [...state.powerUps];
  const spacing = clamp(height * 0.31, 190, 250);
  let lastY = ledges[ledges.length - 1]?.y ?? state.cameraY + height;
  let nextId = state.nextId;

  while (lastY < state.cameraY + height * 3.2) {
    lastY += spacing + random() * 56;
    const gapWidth = clamp(width * (0.2 + random() * 0.08), 76, 112);
    const gapStart = 28 + random() * Math.max(30, width - gapWidth - 56);
    ledges.push({ id: nextId++, y: lastY, gapStart, gapWidth, color: PALETTE[nextId % PALETTE.length] });
    if (ledges.length % 2 === 0) {
      powerUps.push({
        id: nextId++,
        x: clamp(gapStart + gapWidth / 2 + (random() - 0.5) * width * 0.35, 34, width - 34),
        y: lastY - spacing * 0.48,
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
  const scrollSpeed = clamp(20 + nextElapsed * 7.2 + state.distance * 0.006, 20, 420);
  const cameraY = state.cameraY + scrollSpeed * safeDt;
  const previousY = state.player.y;
  const maxHorizontalSpeed = 285 * speedMultiplier;
  let vx = state.player.vx + acceleration * 1150 * safeDt * speedMultiplier;
  vx *= Math.pow(0.82, safeDt * 60);
  vx = clamp(vx, -maxHorizontalSpeed, maxHorizontalSpeed);
  let x = state.player.x + vx * safeDt;
  const edgePadding = PLAYER_RADIUS + 6;
  if (x < edgePadding || x > width - edgePadding) {
    x = clamp(x, edgePadding, width - edgePadding);
    vx *= -0.32;
  }

  let y = state.player.y + state.player.vy * safeDt + 0.5 * 620 * safeDt * safeDt;
  let vy = state.player.vy + 620 * safeDt;
  const playerRadius = PLAYER_RADIUS;
  let landed = false;

  for (const ledge of state.ledges) {
    const crossedTopSurface = previousY + playerRadius <= ledge.y && y + playerRadius >= ledge.y;
    const restingOnSurface = y + playerRadius >= ledge.y && y - playerRadius < ledge.y;
    const insideGap = x > ledge.gapStart - playerRadius * 0.48 && x < ledge.gapStart + ledge.gapWidth + playerRadius * 0.48;
    if ((crossedTopSurface || restingOnSurface) && !insideGap && vy >= 0) {
      y = ledge.y - playerRadius;
      vy = 0;
      landed = true;
      break;
    }
  }

  const rotation = state.player.rotation + (vx / Math.max(1, playerRadius)) * safeDt * 1.5;
  let score = state.score + safeDt * (1 + Math.max(0, height * LOW_ZONE_RATIO - (y - cameraY)) / height);
  let distance = Math.max(state.distance, cameraY);
  let powerUntil = state.powerUntil;
  let event: GameEvent = null;
  const powerUps = state.powerUps.map((powerUp) => {
    if (!powerUp.taken && Math.hypot(x - powerUp.x, y - powerUp.y) < playerRadius + 22) {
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
