import { makeGrid } from './kart.js';

export function shotName() {
  return new URLSearchParams(location.search).get('shot') || '';
}

function scenePreset(name) {
  return {
    cover: { distance: 0, speed: 0, place: 8, lap: 0 },
    race: { distance: 92000, speed: 54, place: 4, lap: 1, slip: 0.7, shield: 5, item: 'MAGNET' },
    drift: { distance: 99000, speed: 46, place: 2, lap: 1, drift: 1.4, charge: 1, boost: 0.5 },
    finish: { distance: 126000, speed: 50, place: 1, lap: 2, finished: true },
  }[name];
}

function placeKarts(sim, name, seed) {
  const player = sim.karts[0];
  sim.karts.forEach((kart, index) => {
    kart.distance = (player.distance + (index === 0 ? 0 : index < 4 ? 500 - index * 105 : -index * 600) + 140000) % 140000;
    kart.lane = (index % 2 ? 1 : -1) * (0.2 + index * 0.02);
    kart.seed += seed;
  });
  if (name === 'cover') {
    sim.karts.forEach((kart, index) => {
      kart.distance = -Math.floor(index / 2) * 150;
      kart.lane = index % 2 ? 0.45 : -0.45;
    });
  }
}

export function shotSimulation(name, seed = 1) {
  const sim = { time: 48, lap: 1, state: 'race', karts: makeGrid(), finishTime: 134.62 };
  const preset = scenePreset(name);
  if (preset) Object.assign(sim.karts[0], preset);
  placeKarts(sim, name, seed);
  return sim;
}
