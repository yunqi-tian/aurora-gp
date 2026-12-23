export const SEGMENT_LENGTH = 180;
export const ROAD_WIDTH = 2100;
export const CAMERA_HEIGHT = 1050;
export const DRAW_DISTANCE = 190;

const curve = [
  0, 0, 0.2, 0.45, 0.75, 0.95, 0.7, 0.25, -0.35, -0.8, -1, -0.7, -0.2,
  0.4, 0.85, 1.1, 0.8, 0.35, 0, -0.45, -0.9, -1.2, -0.8, -0.25, 0.2,
  0.7, 1, 0.65, 0.15, -0.25, -0.55, -0.2, 0,
];

export function buildTrack() {
  const segments = [];
  let y = 0;

  for (let section = 0; section < curve.length; section++) {
    for (let part = 0; part < 18; part++) {
      const index = section * 18 + part;
      segments.push({
        index,
        curve: curve[section] * (0.35 + 0.65 * Math.sin(Math.PI * part / 18)),
        y,
        y2: y + SEGMENT_LENGTH,
        color: Math.floor(index / 3) % 2,
        item: part === 10 && section % 3 === 1,
        arch: part === 1 && section % 4 === 0,
        checkpoint: part === 2 && section % 5 === 0,
        shortcut: section === 18 && part > 7 && part < 14,
      });
      y += SEGMENT_LENGTH;
    }
  }
  return { segments, length: segments.length * SEGMENT_LENGTH, laps: 3 };
}

export const track = buildTrack();

export function wrapDistance(distance) {
  return ((distance % track.length) + track.length) % track.length;
}

export function segmentAt(distance) {
  return track.segments[Math.floor(wrapDistance(distance) / SEGMENT_LENGTH)];
}

export function project(x, y, z, cameraX = 0, cameraY = 0, cameraZ = 0) {
  const scale = CAMERA_HEIGHT / (z - cameraZ);
  return {
    x: 640 + scale * (x - cameraX),
    y: 400 - scale * (y - cameraY),
    w: scale * ROAD_WIDTH,
    scale,
  };
}

export function roadCenter(distance) {
  let x = 0;
  const index = Math.floor(wrapDistance(distance) / SEGMENT_LENGTH);
  for (let segment = 0; segment < index; segment++) x += track.segments[segment].curve;
  return x * 4;
}

export function nearestItemBoxes(distance, range = 7000) {
  return track.segments.filter(segment =>
    segment.item && Math.abs(segment.index * SEGMENT_LENGTH - wrapDistance(distance)) < range
  );
}
