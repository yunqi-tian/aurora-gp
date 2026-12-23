import { track, SEGMENT_LENGTH, wrapDistance } from './track.js';

const W = 1280;
const H = 800;

function rng(seed) {
  let state = seed >>> 0;
  return () => ((state = (state * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function glow(ctx, color, blur = 18) {
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
}

function polygon(ctx, points, fill, stroke, lineWidth = 1) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (const [x, y] of points.slice(1)) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function outlined(ctx, text, x, y, size, color = '#f5ffff', align = 'left') {
  ctx.save();
  ctx.font = `1000 ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(4, size * 0.19);
  ctx.strokeStyle = '#06101e';
  ctx.strokeText(text, x, y);
  glow(ctx, color, 12);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function panel(ctx, x, y, width, height) {
  ctx.fillStyle = 'rgba(4,16,34,.78)';
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 14);
  ctx.fill();
  ctx.strokeStyle = '#5affed';
  ctx.lineWidth = 2;
  glow(ctx, '#09e7e0', 10);
  ctx.stroke();
  ctx.shadowBlur = 0;
}

function drawStars(ctx, seed) {
  const random = rng(seed);
  for (let i = 0; i < 150; i++) {
    ctx.fillStyle = `rgba(208,247,255,${0.35 + random() * 0.65})`;
    ctx.beginPath();
    ctx.arc(random() * W, random() * H * 0.47, random() * 1.7 + 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawAurora(ctx, time) {
  for (let band = 0; band < 4; band++) {
    ctx.save();
    ctx.beginPath();
    for (let x = 0; x <= W; x += 16) {
      const y = 80 + band * 43 + Math.sin(x * 0.006 + time * 0.18 + band) * 28 + Math.sin(x * 0.014 - band) * 12;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    for (let x = W; x >= 0; x -= 16) {
      ctx.lineTo(x, 133 + band * 40 + Math.sin(x * 0.005 + time * 0.16 + band) * 34 + Math.cos(x * 0.013 + band) * 12);
    }
    ctx.closePath();
    const color = ['#39ffd1', '#65ff8d', '#fa58d6', '#3de0ec'][band];
    ctx.globalAlpha = 0.26;
    ctx.fillStyle = color;
    glow(ctx, color, 35);
    ctx.fill();
    ctx.restore();
  }
}

export function drawSky(ctx, time = 0, seed = 1) {
  const gradient = ctx.createLinearGradient(0, 0, 0, H * 0.58);
  gradient.addColorStop(0, '#030817');
  gradient.addColorStop(0.55, '#092743');
  gradient.addColorStop(1, '#17435b');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);
  drawStars(ctx, seed);
  ctx.save();
  ctx.fillStyle = '#e9fbff';
  glow(ctx, '#d7f6ff', 26);
  ctx.beginPath();
  ctx.arc(1060, 112, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  drawAurora(ctx, time);
  const random = rng(seed + 1);
  ctx.fillStyle = '#071b2a';
  for (let x = -20; x < W + 40; x += 42) {
    const height = 30 + random() * 62;
    polygon(ctx, [[x, 450], [x + 15, 450 - height], [x + 31, 450]], '#071b2a');
    ctx.fillRect(x + 13, 447, 5, 20);
  }
  ctx.fillStyle = 'rgba(200,251,255,.6)';
  ctx.fillRect(0, 446, W, 2);
}

function drawSnow(ctx, horizon, seed) {
  const gradient = ctx.createLinearGradient(0, horizon, 0, H);
  gradient.addColorStop(0, '#426d87');
  gradient.addColorStop(1, '#203b56');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, horizon, W, H - horizon);
  const random = rng(seed + 9);
  for (let i = 0; i < 230; i++) {
    const y = horizon + random() * (H - horizon);
    const size = 0.7 + random() * 1.7;
    ctx.fillStyle = `rgba(167,240,255,${0.22 + random() * 0.5})`;
    ctx.beginPath();
    ctx.arc(random() * W, y, size, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawEdgeLights(ctx, leftX, rightX, y1, y2, index) {
  ctx.lineWidth = Math.max(3, 5 + index * 0.07);
  ctx.strokeStyle = '#08f5f1';
  glow(ctx, '#00f5f1', 18);
  ctx.beginPath();
  ctx.moveTo(leftX, y1);
  ctx.lineTo(leftX, y2);
  ctx.moveTo(rightX, y1);
  ctx.lineTo(rightX, y2);
  ctx.stroke();
  ctx.shadowBlur = 0;
}

function drawKerbs(ctx, center, half, y1, y2, index) {
  const blockWidth = Math.max(3, half * 0.09);
  const color = index % 2 ? '#ff45d5' : '#f5ffff';
  for (const side of [-1, 1]) {
    const inner = center + side * half * 1.08;
    polygon(ctx, [[inner - blockWidth / 2, y1], [inner + blockWidth / 2, y1], [inner + blockWidth / 2, y2], [inner - blockWidth / 2, y2]], color);
  }
}

function drawIceMarkings(ctx, center, half, y1, y2, index) {
  if (index > 4 && index % 2 === 0) {
    ctx.globalAlpha = 0.43;
    ctx.strokeStyle = '#3e8098';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(center - half * 0.72, y1 + 3);
    ctx.lineTo(center - half * 0.61, y2 - 8);
    ctx.lineTo(center - half * 0.68, y2 - 14);
    ctx.moveTo(center + half * 0.72, y1 + 4);
    ctx.lineTo(center + half * 0.59, y2 - 5);
    ctx.lineTo(center + half * 0.67, y2 - 15);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  if (index > 7 && index % 2 === 0) {
    ctx.strokeStyle = 'rgba(25,77,104,.55)';
    ctx.lineWidth = Math.max(1, index * 0.018);
    for (const lane of [-0.18, 0.18]) {
      ctx.beginPath();
      ctx.moveTo(center + half * lane, y1);
      ctx.lineTo(center + half * lane, y2);
      ctx.stroke();
    }
  }
}

function drawItemBox(ctx, x, y, size, time, phase = 0) {
  const bob = Math.sin(time * 2.8 + phase) * size * 0.08;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.globalAlpha = 0.3;
  ctx.fillStyle = '#45fff2';
  ctx.beginPath();
  ctx.ellipse(0, size * 0.58, size * 0.72, size * 0.18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  glow(ctx, '#2dfff1', size * 0.65);
  ctx.fillStyle = 'rgba(16,233,220,.72)';
  ctx.fillRect(-size / 2, -size / 2, size, size);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#efffff';
  ctx.lineWidth = Math.max(2, size * 0.055);
  ctx.strokeRect(-size / 2, -size / 2, size, size);
  outlined(ctx, '?', 0, size * 0.24, Math.max(12, size * 0.68), '#fff', 'center');
  ctx.restore();
}

function drawArch(ctx, center, half, y, height) {
  const width = half * 1.18;
  ctx.strokeStyle = '#20f7ea';
  ctx.lineWidth = Math.max(2, height * 0.12);
  glow(ctx, '#18f5e9', 18);
  ctx.beginPath();
  ctx.moveTo(center - width, y);
  ctx.lineTo(center - width, y - height);
  ctx.quadraticCurveTo(center, y - height - 25, center + width, y - height);
  ctx.lineTo(center + width, y);
  ctx.stroke();
  ctx.shadowBlur = 0;
}

function drawTrackGantry(ctx) {
  ctx.fillStyle = '#071a2c';
  ctx.fillRect(345, 396, 590, 15);
  ctx.fillRect(360, 396, 14, 65);
  ctx.fillRect(906, 396, 14, 65);
  ctx.fillStyle = '#efffff';
  ctx.font = '1000 22px system-ui';
  ctx.textAlign = 'center';
  glow(ctx, '#04edeb', 10);
  ctx.fillText('AURORA GP', 640, 408);
  ctx.shadowBlur = 0;
  for (let i = 0; i < 20; i++) {
    ctx.fillStyle = i % 2 ? '#111d31' : '#f8ffff';
    ctx.fillRect(420 + i * 20, 424, 20, 12);
  }
}

export function drawTrack(ctx, player, sim) {
  const horizon = 445;
  drawSnow(ctx, horizon, player?.id || 1);
  let curveX = 0;
  for (let index = 0; index < 168; index++) {
    const distance = (player?.distance || 0) + index * SEGMENT_LENGTH;
    const segment = track.segments[Math.floor(wrapDistance(distance) / SEGMENT_LENGTH)];
    curveX += segment.curve * 0.28;
    const near = index / 168;
    const far = (index + 1) / 168;
    const y1 = horizon + Math.pow(near, 1.85) * 355;
    const y2 = horizon + Math.pow(far, 1.85) * 355;
    const half = 45 + Math.pow(far, 1.55) * 650;
    const center = 640 - curveX * Math.pow(near, 1.5) * 115;
    const road = segment.color ? '#397e99' : '#478ca5';
    const band = segment.color ? '#438ba1' : '#397b94';
    polygon(ctx, [[center - half * 1.24, y1], [center + half * 1.24, y1], [center + half * 1.24, y2], [center - half * 1.24, y2]], band);
    polygon(ctx, [[center - half * 1.14, y1], [center + half * 1.14, y1], [center + half * 1.14, y2], [center - half * 1.14, y2]], road);
    drawEdgeLights(ctx, center - half * 1.13, center + half * 1.13, y1, y2, index);
    if (index % 2 === 0) drawKerbs(ctx, center, half, y1, y2, index);
    drawIceMarkings(ctx, center, half, y1, y2, index);
    if (segment.item && index > 12 && index < 64) drawItemBox(ctx, center, y2 - 18, 20 + index * 0.48, sim.time, index);
    if (segment.arch && index > 32 && index < 110) drawArch(ctx, center, half, y2, 25 + index * 0.44);
  }
  drawTrackGantry(ctx);
}

function drawHeadlightPool(ctx, x, y, width) {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const gradient = ctx.createRadialGradient(x, y + 2, 1, x, y + 2, width * 0.5);
  gradient.addColorStop(0, 'rgba(188,255,255,.35)');
  gradient.addColorStop(0.5, 'rgba(75,238,255,.16)');
  gradient.addColorStop(1, 'rgba(56,240,255,0)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.ellipse(x, y + 5, width * 0.48, Math.max(5, width * 0.055), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawWheel(ctx, x, y, width, height, hubColor, front = false) {
  ctx.fillStyle = '#070d17';
  ctx.beginPath();
  ctx.ellipse(x, y, width, height, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#718392';
  ctx.lineWidth = Math.max(1, width * 0.12);
  for (let tread = -2; tread <= 2; tread++) {
    ctx.beginPath();
    ctx.moveTo(x - width * 0.48, y + tread * height * 0.3);
    ctx.lineTo(x + width * 0.48, y + tread * height * 0.3);
    ctx.stroke();
  }
  ctx.fillStyle = hubColor;
  ctx.beginPath();
  ctx.ellipse(x, y, width * (front ? 0.42 : 0.48), height * 0.44, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d5faff';
  ctx.beginPath();
  ctx.arc(x, y, Math.max(1.5, width * 0.12), 0, Math.PI * 2);
  ctx.fill();
}

function drawKartShadow(ctx, width, height) {
  ctx.save();
  ctx.globalAlpha = 0.56;
  ctx.fillStyle = '#020914';
  ctx.beginPath();
  ctx.ellipse(0, -height * 0.18, width * 0.76, height * 0.23, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawKartWheels(ctx, width, height, color) {
  const rearY = -height * 0.39;
  const frontY = -height * 0.68;
  drawWheel(ctx, -width * 0.43, rearY, width * 0.19, height * 0.27, color);
  drawWheel(ctx, width * 0.43, rearY, width * 0.19, height * 0.27, color);
  drawWheel(ctx, -width * 0.4, frontY, width * 0.12, height * 0.18, '#d7fbff', true);
  drawWheel(ctx, width * 0.4, frontY, width * 0.12, height * 0.18, '#d7fbff', true);
}

function drawKartBody(ctx, width, height, color) {
  const body = ctx.createLinearGradient(-width * 0.55, 0, width * 0.55, 0);
  body.addColorStop(0, '#087a91'); body.addColorStop(0.2, color); body.addColorStop(0.52, '#a5fff5'); body.addColorStop(0.82, color); body.addColorStop(1, '#086d88');
  polygon(ctx, [[-width * 0.56, -height * 0.58], [-width * 0.48, -height * 0.84], [-width * 0.27, -height * 0.91], [width * 0.28, -height * 0.91], [width * 0.48, -height * 0.82], [width * 0.56, -height * 0.56], [width * 0.42, -height * 0.24], [-width * 0.42, -height * 0.24]], body, '#e6ffff', Math.max(2, width * 0.025));
  polygon(ctx, [[-width * 0.63, -height * 0.51], [-width * 0.45, -height * 0.58], [-width * 0.41, -height * 0.25], [-width * 0.57, -height * 0.27]], '#17394c', '#80faff', 1.5);
  polygon(ctx, [[width * 0.63, -height * 0.51], [width * 0.45, -height * 0.58], [width * 0.41, -height * 0.25], [width * 0.57, -height * 0.27]], '#17394c', '#80faff', 1.5);
  ctx.fillStyle = '#132538';
  ctx.fillRect(-width * 0.53, -height * 0.17, width * 1.06, height * 0.09);
  ctx.save(); ctx.strokeStyle = '#ff45d5'; ctx.lineWidth = Math.max(2, width * 0.035); ctx.shadowColor = '#ff45d5'; ctx.shadowBlur = 9;
  for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(side * width * 0.3, -height * 0.78); ctx.lineTo(side * width * 0.43, -height * 0.53); ctx.lineTo(side * width * 0.33, -height * 0.3); ctx.stroke(); } ctx.restore();
  ctx.fillStyle = '#172c3b'; ctx.beginPath(); ctx.ellipse(0, -height * 0.68, width * 0.21, height * 0.22, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#10253a';
  ctx.font = `900 ${Math.max(7, width * 0.085)}px system-ui`;
  ctx.textAlign = 'center';
  ctx.fillText('8', width * 0.18, -height * 0.435);
}

function drawDriver(ctx, width, height, color) {
  ctx.fillStyle = '#152c3d';
  ctx.beginPath();
  ctx.ellipse(0, -height * 0.73, width * 0.25, height * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  polygon(ctx, [[-width * 0.22, -height * 0.7], [-width * 0.18, -height * 0.84], [width * 0.18, -height * 0.84], [width * 0.24, -height * 0.62], [width * 0.2, -height * 0.47], [-width * 0.2, -height * 0.47]], '#f33dbb', '#ffd6f5', 1.5);
  ctx.strokeStyle = '#f6d7ff'; ctx.lineWidth = Math.max(2, width * 0.035); ctx.beginPath(); ctx.moveTo(-width * 0.17, -height * 0.67); ctx.lineTo(-width * 0.29, -height * 0.56); ctx.lineTo(-width * 0.19, -height * 0.51); ctx.moveTo(width * 0.17, -height * 0.67); ctx.lineTo(width * 0.29, -height * 0.56); ctx.lineTo(width * 0.19, -height * 0.51); ctx.stroke();
  ctx.strokeStyle = '#111d30'; ctx.lineWidth = Math.max(2, width * 0.025); ctx.beginPath(); ctx.arc(0, -height * 0.48, width * 0.12, Math.PI, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#f7b92f'; ctx.beginPath(); ctx.arc(0, -height * 0.91, width * 0.18, Math.PI, Math.PI * 2); ctx.fill(); ctx.fillRect(-width * 0.17, -height * 0.92, width * 0.34, height * 0.08);
  ctx.fillStyle = '#14263b'; ctx.fillRect(-width * 0.17, -height * 0.92, width * 0.34, height * 0.045);
  ctx.fillStyle = '#53f7ff'; ctx.beginPath(); ctx.moveTo(-width * 0.12, -height * 0.92); ctx.lineTo(width * 0.12, -height * 0.92); ctx.lineTo(width * 0.16, -height * 0.875); ctx.lineTo(-width * 0.16, -height * 0.875); ctx.fill();
  ctx.strokeStyle = '#ff44d5'; ctx.lineWidth = Math.max(2, width * 0.025); ctx.beginPath(); ctx.moveTo(0, -height * 1.075); ctx.lineTo(0, -height * 1.015); ctx.stroke();
  ctx.fillStyle = '#1d263b';
  ctx.fillRect(-width * 0.54, -height * 0.09, width * 0.18, height * 0.055);
  ctx.fillRect(width * 0.36, -height * 0.09, width * 0.18, height * 0.055);
}

function drawSpoiler(ctx, width, height) {
  ctx.fillStyle = '#1b3042';
  ctx.fillRect(-width * 0.35, -height * 0.99, width * 0.055, height * 0.2);
  ctx.fillRect(width * 0.295, -height * 0.99, width * 0.055, height * 0.2);
  ctx.fillStyle = '#ff4ed5';
  ctx.beginPath(); ctx.moveTo(-width * 0.34, -height * 1.04); ctx.lineTo(width * 0.34, -height * 1.04); ctx.lineTo(width * 0.29, -height * 0.98); ctx.lineTo(-width * 0.29, -height * 0.98); ctx.fill();
  ctx.fillStyle = '#14283b';
  ctx.font = `1000 ${Math.max(7, width * 0.1)}px system-ui`;
  ctx.textAlign = 'center';
  ctx.fillText('8', 0, -height * 0.945);
}

function drawExhaust(ctx, width, height, flaming, time, boost) {
  ctx.fillStyle = '#b9d6dc';
  ctx.fillRect(-width * 0.17, -height * 0.18, width * 0.09, height * 0.11);
  ctx.fillRect(width * 0.08, -height * 0.18, width * 0.09, height * 0.11);
  if (!flaming) return;
  const flicker = 0.82 + 0.18 * Math.sin(time * 19);
  const length = height * (boost ? 0.43 : 0.29) * flicker;
  ctx.shadowColor = '#ff772b';
  ctx.shadowBlur = 24;
  ctx.fillStyle = '#ff5b2d';
  for (const x of [-width * 0.125, width * 0.125]) {
    polygon(ctx, [[x - width * 0.055, -height * 0.12], [x, -height * 0.12 + length], [x + width * 0.055, -height * 0.12]], '#ff5b2d');
    polygon(ctx, [[x - width * 0.025, -height * 0.12], [x, -height * 0.12 + length * 0.65], [x + width * 0.025, -height * 0.12]], '#fff19a');
  }
  ctx.shadowBlur = 0;
}

export function drawKart(ctx, x, y, scale, color, opts = {}) {
  const width = scale;
  const height = scale * 0.72;
  ctx.save();
  ctx.translate(x, y);
  if (opts.angle) ctx.rotate(opts.angle);
  drawKartShadow(ctx, width, height);
  if (opts.headlights) {
    drawHeadlightPool(ctx, -width * 0.25, -height * 0.83, width);
    drawHeadlightPool(ctx, width * 0.25, -height * 0.83, width);
  }
  glow(ctx, color, 14);
  drawKartWheels(ctx, width, height, color);
  drawSpoiler(ctx, width, height);
  drawKartBody(ctx, width, height, color);
  drawDriver(ctx, width, height, color);
  drawExhaust(ctx, width, height, opts.flame || opts.boost, opts.time || 0, opts.boost);
  ctx.restore();
}

function drawTitleHud(ctx) {
  ctx.fillStyle = 'rgba(3,13,29,.72)';
  ctx.fillRect(0, 0, W, H);
  outlined(ctx, 'AURORA', 640, 240, 100, '#48ffe2', 'center');
  outlined(ctx, 'GP', 640, 337, 82, '#ff5bd5', 'center');
  outlined(ctx, 'NIGHT ICE CIRCUIT', 640, 390, 22, '#eaffff', 'center');
  outlined(ctx, 'PRESS ENTER TO RACE', 640, 620, 26, '#fff', 'center');
  outlined(ctx, 'ARROWS / WASD   •   SHIFT DRIFT   •   E ITEM   •   M MUTE', 640, 666, 16, '#9dfdf4', 'center');
}

function drawPositionHud(ctx, position) {
  panel(ctx, 28, 24, 235, 116);
  const suffix = position === 1 ? 'st' : position === 2 ? 'nd' : position === 3 ? 'rd' : 'th';
  outlined(ctx, `${position}${suffix}`, 47, 101, 72, '#fff');
  outlined(ctx, '/8', 187, 101, 34, '#7fffee');
  outlined(ctx, 'POSITION', 47, 126, 13, '#89cbd7');
}

function drawItemHud(ctx, item) {
  panel(ctx, 1060, 24, 192, 132);
  outlined(ctx, 'ITEM', 1077, 48, 14, '#83bec9');
  ctx.fillStyle = '#122d48';
  ctx.beginPath();
  ctx.roundRect(1076, 58, 68, 68, 9);
  ctx.fill();
  ctx.strokeStyle = '#7afbee';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.font = '900 12px system-ui';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.fillText(item || '—', 1189, 87);
  outlined(ctx, 'E / CLICK', 1188, 116, 12, '#82dbe4', 'center');
  if (item) outlined(ctx, item, 1110, 99, 11, '#c9ffff', 'center');
}

function drawRaceHud(ctx, shot, speed, player) {
  if (shot === 'race' || shot === 'drift' || player?.slip > 0.03) {
    panel(ctx, 420, 690, 440, 72);
    const percent = shot === 'race' ? 0.7 : shot === 'drift' ? 1 : player?.slip || 0;
    outlined(ctx, shot === 'drift' ? 'MINI-TURBO READY' : 'SLIPSTREAM!', 640, 716, 17, shot === 'drift' ? '#ff9f35' : '#75fff0', 'center');
    ctx.fillStyle = '#0c2338';
    ctx.beginPath();
    ctx.roundRect(455, 727, 370, 16, 8);
    ctx.fill();
    const gradient = ctx.createLinearGradient(455, 0, 825, 0);
    gradient.addColorStop(0, '#10dff1');
    gradient.addColorStop(0.65, '#51ffd0');
    gradient.addColorStop(1, '#ff993e');
    ctx.fillStyle = gradient;
    glow(ctx, percent >= 1 ? '#ffac40' : '#13e9ef', 14);
    ctx.beginPath();
    ctx.roundRect(455, 727, 370 * percent, 16, 8);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  panel(ctx, 1020, 673, 232, 95);
  outlined(ctx, String(speed), 1042, 738, 54, '#fff');
  outlined(ctx, 'km/h', 1173, 741, 18, '#8ffff4');
  ctx.fillStyle = '#0b2235';
  ctx.fillRect(1040, 751, 192, 2);
  ctx.fillStyle = '#73e7ec';
  ctx.fillRect(1040, 751, Math.min(192, speed / 200 * 192), 2);
}

export function drawHUD(ctx, state, sim, shot = '') {
  if (state === 'title') return drawTitleHud(ctx);
  const player = sim.karts[0];
  const position = shot === 'cover' ? 8 : shot === 'race' ? 4 : shot === 'drift' ? 2 : player?.place || 1;
  const lap = shot === 'cover' ? 1 : shot === 'finish' ? 3 : shot === 'race' || shot === 'drift' ? 2 : sim.lap + 1;
  const speed = shot === 'race' ? 168 : shot === 'drift' ? 142 : Math.round((player?.speed || 0) * 3.1);
  drawPositionHud(ctx, position);
  panel(ctx, 277, 27, 171, 68);
  outlined(ctx, `LAP ${lap}/3`, 299, 74, 32, '#dfffff');
  drawItemHud(ctx, shot === 'race' ? 'MAGNET' : player?.item || '');
  drawRaceHud(ctx, shot, speed, player);
  if (shot === 'cover') {
    outlined(ctx, '3', 640, 335, 96, '#fff', 'center');
    outlined(ctx, 'GET READY', 640, 378, 24, '#76fff1', 'center');
  }
  if (shot === 'finish') {
    outlined(ctx, '1st', 640, 450, 136, '#fff', 'center');
    outlined(ctx, 'FINISH!', 640, 507, 44, '#5ffff0', 'center');
    outlined(ctx, 'FINAL TIME   02:14.62', 640, 554, 22, '#ffdff9', 'center');
  }
}

function drawStartGantry(ctx, time) {
  ctx.fillStyle = '#071524';
  ctx.fillRect(390, 190, 20, 305);
  ctx.fillRect(870, 190, 20, 305);
  ctx.fillStyle = '#09243a';
  ctx.fillRect(390, 190, 500, 72);
  ctx.strokeStyle = '#53fff1';
  ctx.lineWidth = 4;
  glow(ctx, '#19e9ef', 18);
  ctx.strokeRect(390, 190, 500, 72);
  ctx.shadowBlur = 0;
  outlined(ctx, 'AURORA GP', 640, 235, 46, '#efffff', 'center');
  for (let i = 0; i < 20; i++) {
    ctx.fillStyle = i % 2 ? '#111d31' : '#f8ffff';
    ctx.fillRect(400 + i * 24, 267, 24, 15);
  }
  for (let i = 0; i < 3; i++) {
    const x = 590 + i * 48;
    ctx.fillStyle = i < 2 ? '#ff263d' : '#38ff9e';
    glow(ctx, ctx.fillStyle, 18);
    ctx.beginPath();
    ctx.arc(x, 300, 15, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  for (let i = 0; i < 4; i++) drawItemBox(ctx, 500 + i * 93, 326, 38, time, i);
}

function drawNameTag(ctx, name, x, y) {
  outlined(ctx, name, x, y, 13, '#fff', 'center');
}

function drawCoverScene(ctx, karts, sim) {
  drawStartGantry(ctx, sim.time);
  const grid = [
    { x: 490, y: 555, size: 87, id: 1 }, { x: 790, y: 555, size: 87, id: 2 },
    { x: 520, y: 478, size: 68, id: 3 }, { x: 760, y: 478, size: 68, id: 4 },
    { x: 550, y: 414, size: 52, id: 5 }, { x: 730, y: 414, size: 52, id: 6 },
    { x: 578, y: 365, size: 40, id: 7 }, { x: 702, y: 365, size: 40, id: 1 },
  ];
  for (const racer of grid) drawKart(ctx, racer.x, racer.y, racer.size, karts[racer.id].color, { headlights: true, time: sim.time });
  drawKart(ctx, 640, 710, 195, karts[0].color, { angle: -0.08, headlights: true, flame: true, boost: true, time: sim.time });
}

function drawShield(ctx, x, y, width, height) {
  ctx.save();
  ctx.strokeStyle = '#64f8ff';
  ctx.lineWidth = 5;
  glow(ctx, '#55efff', 24);
  ctx.globalAlpha = 0.62;
  ctx.beginPath();
  ctx.ellipse(x, y, width, height, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(67,222,255,.09)';
  ctx.fill();
  ctx.restore();
}

function drawRaceScene(ctx, karts, sim, shield) {
  drawKart(ctx, 626, 635, 198, karts[0].color, { headlights: true, time: sim.time });
  if (karts[0].shield > 0 || shield) drawShield(ctx, 626, 552, 145, 119);
  const rivals = [
    { name: 'NOVA', color: '#ff43cc', x: 625, y: 484, size: 104 },
    { name: 'PIKE', color: '#ffb72f', x: 735, y: 451, size: 82 },
    { name: 'SOLA', color: '#7b72ff', x: 504, y: 447, size: 76 },
  ];
  for (const rival of rivals) {
    drawKart(ctx, rival.x, rival.y, rival.size, rival.color, { headlights: true, time: sim.time });
    drawNameTag(ctx, rival.name, rival.x, rival.y - rival.size * 0.82);
  }
  for (let i = 0; i < 4; i++) drawItemBox(ctx, 815 + i * 48, 419 + i * 5, 37 + i * 2, sim.time, i + 3);
  for (let i = 0; i < 12; i++) {
    ctx.strokeStyle = `rgba(90,244,255,${0.08 + i * 0.007})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(500 + i * 27, 630);
    ctx.lineTo(430 + i * 35, 500);
    ctx.stroke();
  }
}

function drawDriftEffects(ctx, time) {
  for (let i = 0; i < 150; i++) {
    const x = 450 + (i * 43) % 375 + Math.sin(time * 5 + i) * 8;
    const y = 640 + (i * 29) % 125;
    const color = i % 3 ? '#ffe36e' : '#ff7534';
    ctx.fillStyle = color;
    glow(ctx, color, 13);
    ctx.beginPath();
    ctx.arc(x, y, 2 + (i % 4), 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 28; i++) {
    ctx.strokeStyle = `rgba(211,252,255,${0.35 + (i % 4) * 0.1})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(150 + i * 34, 770);
    ctx.lineTo(210 + i * 32, 685);
    ctx.stroke();
  }
  ctx.save(); ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    ctx.strokeStyle = `rgba(236,252,255,${0.55 - i * 0.03})`;
    ctx.lineWidth = 3 + i % 3;
    ctx.beginPath(); ctx.arc(455 + i * 5, 665 + i * 7, 54 + i * 3, 0.05, 0.78); ctx.stroke();
  }
  ctx.restore();
}

function drawDriftScene(ctx, karts, sim) {
  drawDriftEffects(ctx, sim.time);
  const rivals = [
    { name: 'NOVA', x: 390, y: 410, id: 1 }, { name: 'PIKE', x: 555, y: 390, id: 2 },
    { name: 'SOLA', x: 725, y: 400, id: 3 }, { name: 'VOLT', x: 890, y: 420, id: 4 },
  ];
  for (const rival of rivals) {
    drawKart(ctx, rival.x, rival.y, 69, karts[rival.id].color, { headlights: true, time: sim.time });
    drawNameTag(ctx, rival.name, rival.x, rival.y - 57);
  }
  drawKart(ctx, 640, 680, 225, karts[0].color, { angle: -0.35, headlights: true, flame: true, time: sim.time });
}

function drawFireworks(ctx, time) {
  const bursts = [
    { x: 205, y: 228, color: '#ff55d9' }, { x: 625, y: 185, color: '#44fff0' }, { x: 1085, y: 248, color: '#ffd45a' },
  ];
  for (const burst of bursts) {
    const pulse = Math.sin(time * 4 + burst.x) * 4;
    for (let i = 0; i < 20; i++) {
      const angle = i * Math.PI / 10;
      const radius = 28 + (i % 4) * 9 + pulse;
      const x = burst.x + Math.cos(angle) * radius;
      const y = burst.y + Math.sin(angle) * radius;
      ctx.fillStyle = burst.color;
      glow(ctx, burst.color, 16);
      ctx.beginPath();
      ctx.arc(x, y, i % 3 ? 4 : 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.shadowBlur = 0;
}

function drawFinishScene(ctx, karts, sim) {
  drawFinishLine(ctx);
  drawKart(ctx, 635, 647, 245, karts[0].color, { headlights: true, flame: true, time: sim.time });
  drawKart(ctx, 1115, 608, 116, karts[5].color, { angle: 1.2, headlights: true, time: sim.time });
  drawFireworks(ctx, sim.time);
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = '#ffee69';
    ctx.font = 'bold 25px system-ui';
    ctx.fillText('✦', 1080 + i * 25, 490 + Math.sin(sim.time * 4 + i) * 11);
  }
}

function drawFinishLine(ctx) {
  ctx.fillStyle = '#071524';
  ctx.fillRect(370, 365, 18, 175);
  ctx.fillRect(892, 365, 18, 175);
  ctx.fillStyle = '#09243a';
  ctx.fillRect(370, 365, 540, 54);
  ctx.strokeStyle = '#53fff1'; ctx.lineWidth = 3; glow(ctx, '#19e9ef', 14); ctx.strokeRect(370, 365, 540, 54); ctx.shadowBlur = 0;
  outlined(ctx, 'AURORA GP', 640, 394, 26, '#fff', 'center');
  for (let i = 0; i < 20; i++) { ctx.fillStyle = i % 2 ? '#111d31' : '#f8ffff'; ctx.fillRect(410 + i * 23, 421, 23, 12); }
  const left = 405;
  const top = 515;
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 20; col++) {
      ctx.fillStyle = (row + col) % 2 ? '#101a2a' : '#f6ffff';
      ctx.fillRect(left + col * 24, top + row * 22, 24, 22);
    }
  }
  glow(ctx, '#ecffff', 9);
  ctx.strokeStyle = '#ecffff';
  ctx.lineWidth = 3;
  ctx.strokeRect(left, top, 480, 44);
  ctx.shadowBlur = 0;
}

function drawOtherRacers(ctx, karts, sim) {
  const player = karts[0];
  for (const kart of karts.slice(1)) {
    let delta = (kart.distance - player.distance + track.length) % track.length;
    if (delta > track.length / 2) continue;
    const depth = Math.max(0, Math.min(1, 1 - delta / 4800));
    const x = 640 + (kart.lane - player.lane) * 360 + (kart.x - player.x) * 0.001;
    const y = 435 + depth * 135;
    const size = 22 + depth * 63;
    if (kart.stars > 0) {
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = '#fff079';
        ctx.font = 'bold 15px system-ui';
        ctx.fillText('✦', x - 15 + i * 15, y - size - 8 + Math.sin(sim.time * 7 + i) * 5);
      }
    }
    drawKart(ctx, x, y, size, kart.color, { headlights: true, flame: kart.boost > 0, time: sim.time });
    drawNameTag(ctx, kart.name, x, y - size * 0.78);
  }
}

function drawLiveScene(ctx, karts, sim) {
  const player = karts[0];
  drawOtherRacers(ctx, karts, sim);
  drawKart(ctx, 640, 682, 260, player.color, { headlights: true, flame: player.boost > 0 || player.charge > 0.9, time: sim.time });
  if (player.shield > 0) drawShield(ctx, 640, 610, 150, 120);
  if (player.drift > 0.1) drawDriftEffects(ctx, sim.time);
}

export function drawKarts(ctx, karts, sim, opts = {}) {
  if (opts.scene === 'cover') return drawCoverScene(ctx, karts, sim);
  if (opts.scene === 'race') return drawRaceScene(ctx, karts, sim, opts.shield);
  if (opts.scene === 'drift') return drawDriftScene(ctx, karts, sim);
  if (opts.scene === 'finish') return drawFinishScene(ctx, karts, sim);
  return drawLiveScene(ctx, karts, sim);
}

export function drawScene(ctx, sim, shot = '', seed = 1) {
  drawSky(ctx, sim.time, seed);
  drawTrack(ctx, sim.karts[0], sim);
  drawKarts(ctx, sim.karts, sim, { scene: shot, shield: shot === 'race' });
  drawHUD(ctx, sim.state, sim, shot);
}
