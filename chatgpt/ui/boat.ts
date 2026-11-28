import type { Result } from "./game";

export const CARGO_TARGET = 3;
export const BOAT_Y = 0.82;
const STEP = 1 / 120;
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export type Drifter = {
  kind: "supply" | "coin" | "rock";
  active: boolean;
  x: number;
  y: number;
  fallSpeed: number;
  drift: number;
};

export type BoatWorld = {
  entities: Drifter[];
  boatX: number;
  targetX: number;
  elapsed: number;
  accumulator: number;
  lastInputAt: number;
  hadInput: boolean;
  forceAuto: boolean;
  automatic: boolean;
  speed: number;
  round: number;
  cargo: number;
  manualCatches: number;
  streak: number;
  bestStreak: number;
  misses: number;
  coins: number;
  spawnClock: number;
  spawnCount: number;
  invulnerableUntil: number;
  running: boolean;
  seed: number;
};

export type BoatEvent =
  | { type: "supply"; x: number; cargo: number }
  | { type: "coin"; x: number; amount: number }
  | { type: "rock"; x: number }
  | { type: "round"; result: Result };

export function createBoatWorld(seed = 7829): BoatWorld {
  return {
    entities: Array.from({ length: 10 }, (_, index) => ({
      kind: index < 6 ? "supply" : index < 8 ? "coin" : "rock",
      active: false,
      x: 0.5,
      y: -0.12,
      fallSpeed: 0.2,
      drift: 0,
    })),
    boatX: 0.5,
    targetX: 0.5,
    elapsed: 0,
    accumulator: 0,
    lastInputAt: 0,
    hadInput: false,
    forceAuto: false,
    automatic: false,
    speed: 1,
    round: 0,
    cargo: 0,
    manualCatches: 0,
    streak: 0,
    bestStreak: 0,
    misses: 0,
    coins: 0,
    spawnClock: 0.15,
    spawnCount: 0,
    invulnerableUntil: 0,
    running: true,
    seed,
  };
}

function random(world: BoatWorld) {
  world.seed = (world.seed * 1664525 + 1013904223) >>> 0;
  return world.seed / 4294967296;
}

export function steerBoat(world: BoatWorld, x: number) {
  if (!Number.isFinite(x)) return;
  world.targetX = clamp(x, 0.08, 0.92);
  world.lastInputAt = world.elapsed;
  world.hadInput = true;
  world.forceAuto = false;
}

export function startBoatRound(world: BoatWorld, round: number) {
  world.round = round;
  world.cargo = 0;
  world.manualCatches = 0;
  world.spawnClock = 0.2;
  world.spawnCount = 0;
  world.accumulator = 0;
  world.running = true;
  for (const entity of world.entities) entity.active = false;
}

function spawn(world: BoatWorld) {
  const pattern = world.spawnCount++ % 8;
  const kind = pattern === 4 ? "rock" : pattern === 2 || pattern === 6 ? "coin" : "supply";
  const entity = world.entities.find((item) => item.kind === kind && !item.active);
  if (!entity) return;
  entity.active = true;
  entity.x = 0.12 + random(world) * 0.76;
  entity.y = -0.08;
  entity.fallSpeed = 0.18 + random(world) * 0.035;
  entity.drift = (random(world) - 0.5) * 0.035;
}

function simulate(
  world: BoatWorld,
  events: BoatEvent[],
  direction: number,
  catchRadius: number,
  reducedMotion: boolean,
) {
  world.elapsed += STEP;
  if (direction) steerBoat(world, world.targetX + direction * STEP * 0.85);
  world.automatic = world.forceAuto || world.elapsed - world.lastInputAt >= 5;

  const desiredSpeed = reducedMotion
    ? 0.9
    : clamp(1 + world.round * 0.12 + world.streak * 0.085 - world.misses * 0.035, 0.85, 1.85);
  world.speed += (desiredSpeed - world.speed) * (1 - Math.exp(-STEP * 1.2));

  if (world.automatic) {
    const target =
      world.entities
        .filter((entity) => entity.active && entity.kind === "supply" && entity.y < 0.83)
        .sort((a, b) => b.y - a.y)[0] ??
      world.entities.find((entity) => entity.active && entity.kind === "coin" && entity.y < 0.8);
    if (target) world.targetX = clamp(target.x, 0.08, 0.92);
  }
  world.boatX += (world.targetX - world.boatX) * (1 - Math.exp(-STEP * 11));
  world.spawnClock -= STEP;
  if (world.spawnClock <= 0) {
    spawn(world);
    world.spawnClock += 0.9 / Math.sqrt(world.speed);
  }

  for (const entity of world.entities) {
    if (!entity.active) continue;
    entity.y += entity.fallSpeed * world.speed * STEP;
    entity.x = clamp(entity.x + entity.drift * STEP, 0.07, 0.93);
    const inBoat =
      entity.y >= 0.71 && entity.y <= 0.84 && Math.abs(entity.x - world.boatX) <= catchRadius;
    if (inBoat) {
      entity.active = false;
      if (entity.kind === "supply") {
        world.cargo++;
        world.streak++;
        world.bestStreak = Math.max(world.bestStreak, world.streak);
        if (!world.automatic && world.hadInput) world.manualCatches++;
        events.push({ type: "supply", x: entity.x, cargo: world.cargo });
        if (world.cargo === CARGO_TARGET) {
          world.running = false;
          events.push({ type: "round", result: world.manualCatches ? "teamwork" : "solo" });
          return;
        }
      } else if (entity.kind === "coin") {
        world.coins += 2;
        events.push({ type: "coin", x: entity.x, amount: 2 });
      } else if (world.elapsed >= world.invulnerableUntil) {
        world.streak = 0;
        world.invulnerableUntil = world.elapsed + 1.2;
        events.push({ type: "rock", x: entity.x });
      }
    } else if (entity.y > 1.08) {
      entity.active = false;
      if (entity.kind === "supply") {
        world.streak = 0;
        world.misses++;
      }
    }
  }
}

// Fixed simulation steps keep collisions, difficulty, and travel identical at 30/60/120 fps.
export function advanceBoat(
  world: BoatWorld,
  deltaSeconds: number,
  { direction = 0, catchRadius = 0.1, reducedMotion = false } = {},
): BoatEvent[] {
  if (!world.running || !Number.isFinite(deltaSeconds) || deltaSeconds <= 0) return [];
  const events: BoatEvent[] = [];
  world.accumulator += Math.min(deltaSeconds, 0.1);
  while (world.accumulator + 1e-9 >= STEP && world.running) {
    world.accumulator = Math.max(0, world.accumulator - STEP);
    simulate(world, events, direction, catchRadius, reducedMotion);
  }
  return events;
}
