import { makeGrid, updateRacers } from './kart.js';
import { updateItems, useItem, collectItem } from './items.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { drawScene } from './render.js';
import { shotName, shotSimulation } from './shots.js';

const canvas = document.querySelector('#game');
const context = canvas.getContext('2d');
const input = createInput(canvas);
const audio = createAudio();
const scene = shotName();
const seed = Number(new URLSearchParams(location.search).get('seed') || 1);

let simulation = {
  time: 0,
  lap: 0,
  state: scene ? 'race' : 'title',
  karts: makeGrid(),
  finishTime: 0,
  countdown: 3,
  boxCooldown: 0,
};
if (scene) simulation = shotSimulation(scene, seed);

window.addEventListener('toggle-mute', () => audio.toggle());
let lastFrameTime = performance.now();
const frozenScene = !!scene;

function restartRace() {
  simulation = {
    time: 0,
    lap: 0,
    state: 'countdown',
    karts: makeGrid(),
    finishTime: 0,
    countdown: 3,
    boxCooldown: 0,
  };
  audio.start();
}

function updateTitle() {
  const controls = input.read();
  if (controls.up || controls.item || window.__start) {
    window.__start = false;
    restartRace();
  }
}

function updateCountdown(dt) {
  simulation.countdown -= dt;
  if (simulation.countdown <= 0) simulation.state = 'race';
}

function collectAvailableItem(player) {
  simulation.boxCooldown -= frameDelta;
  if (simulation.boxCooldown > 0) return;
  if (Math.sin(simulation.time * 0.43) > 0.96 && collectItem(player, simulation)) {
    simulation.boxCooldown = 4;
    audio.tone(810, 0.2);
  }
}

let frameDelta = 0;
function updateRace(dt) {
  simulation.time += dt;
  const controls = input.read();
  const player = simulation.karts[0];
  if (controls.item && player.item) {
    useItem(player, simulation.karts);
    audio.tone(420, 0.24, 'sawtooth');
  }
  updateRacers(simulation.karts, dt, controls, simulation);
  updateItems(simulation.karts, dt, simulation);
  collectAvailableItem(player);
  audio.engine(player.speed);
  if (player.boost > dt) audio.tone(170, 0.07, 'sawtooth', 0.025);
  if (player.finished) simulation.state = 'finish';
}

function updateSimulation(dt) {
  if (simulation.state === 'title') updateTitle();
  else if (simulation.state === 'countdown') updateCountdown(dt);
  else if (simulation.state === 'race') updateRace(dt);
  else if (simulation.state === 'finish') simulation.time += dt;
}

function drawCountdown() {
  if (scene || simulation.state !== 'countdown') return;
  const count = Math.ceil(simulation.countdown);
  const label = count > 0 ? String(count) : 'GO!';
  context.save();
  context.textAlign = 'center';
  context.font = '1000 130px system-ui';
  context.lineJoin = 'round';
  context.lineWidth = 20;
  context.strokeStyle = '#06101e';
  context.strokeText(label, 640, 350);
  context.shadowColor = '#4cfff0';
  context.shadowBlur = 30;
  context.fillStyle = '#fff';
  context.fillText(label, 640, 350);
  context.restore();
}

function frame(now) {
  frameDelta = Math.min(0.04, (now - lastFrameTime) / 1000);
  lastFrameTime = now;
  if (!frozenScene) updateSimulation(frameDelta);
  drawScene(context, simulation, scene, seed);
  drawCountdown();
  requestAnimationFrame(frame);
}

function handleGlobalKeydown(event) {
  if (event.key === 'Enter' && !scene && simulation.state === 'title') restartRace();
  if (event.key.toLowerCase() === 'e' && simulation.state === 'title' && !scene) restartRace();
}

window.addEventListener('keydown', handleGlobalKeydown);
requestAnimationFrame(frame);
