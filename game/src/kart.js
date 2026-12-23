import { track, wrapDistance, roadCenter } from './track.js';

export const PALETTE = ['#37f5e8', '#ff43cc', '#ffb72f', '#7b72ff', '#a6ff4d', '#ff506c', '#55a8ff', '#f4f4ff'];
export const NAMES = ['YOU', 'NOVA', 'GLITCH', 'COMET', 'FROST', 'PIXEL', 'VOLT', 'LUNA'];

export function makeKart(index = 0) {
  const progress = -index * 115 - 70;
  return {
    id: index,
    name: NAMES[index],
    color: PALETTE[index],
    distance: progress,
    progress,
    lane: (index % 2 ? 1 : -1) * 0.34,
    x: 0,
    speed: 0,
    heading: 0,
    drift: 0,
    charge: 0,
    boost: 0,
    shield: 0,
    spin: 0,
    stars: 0,
    item: null,
    lap: 0,
    finished: false,
    time: 0,
    place: index + 1,
    ai: index > 0,
    trail: [],
    seed: index * 31 + 7,
  };
}

export function makeGrid() {
  return Array.from({ length: 8 }, (_, index) => {
    const kart = makeKart(index);
    kart.distance = -Math.floor(index / 2) * 155;
    kart.lane = (index % 2 ? 1 : -1) * 0.43;
    return kart;
  });
}

function updateComputerKart(kart, dt, sim, allKarts) {
  const targetSpeed = 38 + (kart.id % 3) * 1.3 + sim.lap * 1.5;
  kart.speed += (targetSpeed - kart.speed) * dt * 0.6;
  if (Math.sin(sim.time * 0.75 + kart.seed) > 0.92) kart.boost = Math.max(kart.boost, 1.4);

  const ahead = allKarts
    .filter(other => other !== kart && other.distance > kart.distance && other.distance - kart.distance < 700)
    .sort((a, b) => a.distance - b.distance)[0];
  kart.lane += ahead
    ? Math.sign(kart.lane - (ahead.lane || 0)) * 0.008
    : Math.sin(sim.time * 0.7 + kart.seed) * 0.013;
  kart.lane = Math.max(-0.67, Math.min(0.67, kart.lane));
}

function updatePlayerKart(kart, dt, keys, allKarts, sim) {
  const accelerate = (keys.up || keys.w) ? 1 : 0;
  const brake = (keys.down || keys.s) ? 1 : 0;
  kart.speed += accelerate * 29 * dt - brake * 42 * dt;
  if (!accelerate) kart.speed -= kart.speed * dt * 0.19;

  const steer = ((keys.right || keys.d) ? 1 : 0) - ((keys.left || keys.a) ? 1 : 0);
  const drifting = (keys.shift || keys.space) && steer;
  kart.heading += (steer * 0.9 - kart.heading) * dt * 5;
  kart.lane += steer * dt * (kart.speed / 52) * (drifting ? 1.55 : 1);
  if (drifting) {
    kart.drift += dt;
    kart.charge = Math.min(1, kart.charge + dt * (0.22 + Math.abs(steer) * 0.2));
  } else if (kart.drift > 0.25) {
    kart.boost = Math.max(kart.boost, 0.65 + kart.charge * 0.8);
    kart.drift = 0;
    kart.charge = 0;
  }
  if (keys.item && kart.item) sim.useItem(kart, allKarts);
}

function updateDrafting(kart, dt, allKarts) {
  const drafting = allKarts.some(other =>
    other !== kart && other.distance > kart.distance && other.distance - kart.distance < 520 && Math.abs((other.lane || 0) - kart.lane) < 0.33
  );
  if (!kart.ai && drafting) {
    kart.slip = Math.min(1, (kart.slip || 0) + dt * 0.22);
    if (kart.slip >= 1) kart.boost = Math.max(kart.boost, 1.1);
  } else {
    kart.slip = Math.max(0, (kart.slip || 0) - dt * 0.12);
  }
}

function advanceKart(kart, dt) {
  if (kart.boost > 0) {
    kart.speed = Math.min(57, kart.speed + dt * 18);
    kart.boost -= dt;
  }
  kart.speed = Math.max(0, Math.min(kart.ai ? 46 : 52, kart.speed));
  const advance = kart.speed * dt * 23;
  kart.progress += advance;
  kart.distance = wrapDistance(kart.distance + advance);
  kart.lap = Math.max(0, Math.floor(kart.progress / track.length));
  kart.x = roadCenter(kart.distance) + kart.lane * 1500;
  if (kart.spin > 0) {
    kart.spin -= dt;
    kart.speed *= 0.985;
  }
  if (kart.shield > 0) kart.shield -= dt;
}

export function updateKart(kart, dt, keys, player, allKarts, sim) {
  kart.time += dt;
  if (kart.finished) return;
  if (kart.ai) updateComputerKart(kart, dt, sim, allKarts);
  else updatePlayerKart(kart, dt, keys, allKarts, sim);
  updateDrafting(kart, dt, allKarts);
  advanceKart(kart, dt);
}

export function updateRacers(karts, dt, keys, sim) {
  for (const kart of karts) updateKart(kart, dt, keys, kart === karts[0], karts, sim);
  const sorted = [...karts].sort((a, b) => b.progress - a.progress);
  sorted.forEach((kart, index) => { kart.place = index + 1; });
  const player = karts[0];
  sim.lap = Math.min(2, Math.floor(player.progress / track.length));
  if (player.progress >= track.length * 3) {
    player.finished = true;
    sim.state = 'finish';
    sim.finishTime = sim.time;
  }
}
