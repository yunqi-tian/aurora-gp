export function createAudio() {
  let context = null;
  let muted = false;
  let engineOscillator = null;
  let engineGain = null;

  function start() {
    if (context) return;
    context = new (window.AudioContext || window.webkitAudioContext)();
    engineOscillator = context.createOscillator();
    engineGain = context.createGain();
    engineOscillator.type = 'sawtooth';
    engineGain.gain.value = 0;
    engineOscillator.connect(engineGain).connect(context.destination);
    engineOscillator.start();
  }

  function tone(frequency, duration = 0.16, type = 'triangle', volume = 0.09) {
    if (muted) return;
    start();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(volume, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + duration);
  }

  function engine(speed) {
    if (!context || !engineOscillator) return;
    engineOscillator.frequency.setTargetAtTime(58 + speed * 4, context.currentTime, 0.06);
    engineGain.gain.setTargetAtTime(muted ? 0 : 0.012, context.currentTime, 0.08);
  }

  function toggle() {
    muted = !muted;
    if (engineGain) engineGain.gain.setTargetAtTime(muted ? 0 : 0.012, context.currentTime, 0.04);
  }

  return { start, tone, engine, toggle, get muted() { return muted; } };
}
