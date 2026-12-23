export const ITEM_TYPES = ['TURBO', 'SHIELD', 'ICE PATCH', 'MAGNET'];

export function collectItem(kart, sim) {
  if (kart.item) return false;
  kart.item = ITEM_TYPES[(kart.id + Math.floor(sim.time * 1.7)) % ITEM_TYPES.length];
  return true;
}

export function useItem(kart) {
  if (!kart.item) return;
  switch (kart.item) {
    case 'TURBO':
      kart.boost = Math.max(kart.boost, 2.3);
      break;
    case 'SHIELD':
      kart.shield = 5;
      break;
    case 'ICE PATCH':
      kart.patch = 1;
      break;
    case 'MAGNET':
      kart.magnet = 3.2;
      break;
  }
  kart.item = null;
}

function updateMagnet(kart, karts, dt) {
  if (kart.magnet <= 0) return;
  const ahead = karts
    .filter(other => other !== kart && other.distance > kart.distance)
    .sort((a, b) => a.distance - b.distance)[0];
  if (ahead) {
    kart.distance += dt * 18;
    kart.lane += (ahead.lane - kart.lane) * dt * 0.12;
  }
  kart.magnet -= dt;
}

function updateIcePatch(kart, karts) {
  if (kart.patch <= 0) return;
  const hit = karts.find(other =>
    other !== kart && other.distance < kart.distance && kart.distance - other.distance < 180 && other.spin <= 0
  );
  if (hit) {
    hit.spin = 1.6;
    hit.stars = 1.6;
    kart.patch = 0;
  }
}

export function updateItems(karts, dt, sim) {
  for (const kart of karts) {
    if (kart.ai && !kart.item && Math.sin(sim.time * 0.31 + kart.seed) > 0.997) {
      kart.item = ITEM_TYPES[(kart.id + 2) % 4];
    }
    updateMagnet(kart, karts, dt);
    updateIcePatch(kart, karts);
  }
}
