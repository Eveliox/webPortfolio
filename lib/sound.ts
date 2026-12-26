/** Every sound is synthesised, and nothing is created until sound is switched on. */
let ctx: AudioContext | null = null;
let master: GainNode, hum: GainNode, roar: GainNode;
let noise: AudioBuffer;
let on = false;
let travelled = 0;

function setup() {
  ctx = new AudioContext();
  master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);

  noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

  hum = ctx.createGain();
  hum.gain.value = 0;
  hum.connect(master);
  for (const [f, v] of [[60, 0.5], [120, 0.3], [181, 0.12]]) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = f;
    g.gain.value = v;
    o.connect(g).connect(hum);
    o.start();
  }
  roar = ctx.createGain();
  roar.gain.value = 0;
  const src = ctx.createBufferSource(), low = ctx.createBiquadFilter();
  src.buffer = noise;
  src.loop = true;
  low.type = "lowpass";
  low.frequency.value = 320;
  src.connect(low).connect(roar).connect(master);
  src.start();
}

export function setSound(next: boolean) {
  on = next;
  if (on && !ctx) setup();
  if (!ctx) return;
  if (on) void ctx.resume();
  master.gain.setTargetAtTime(on ? 0.5 : 0, ctx.currentTime, 0.08);
}

function note(freq: number, at: number, len: number, type: OscillatorType = "square", vol = 0.12) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + len);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + len);
}

function clack() {
  if (!ctx) return;
  for (const at of [0, 0.09]) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime + at;
    s.buffer = noise;
    f.type = "bandpass";
    f.frequency.value = 900;
    g.gain.setValueAtTime(0.16, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    s.connect(f).connect(g).connect(master);
    s.start(t, Math.random(), 0.07);
  }
}

export const sfx = {
  collect: () => on && [660, 880, 1320].forEach((f, i) => note(f, i * 0.07, 0.18)),
  step: (i: number) => on && note(440 + i * 180, 0, 0.16, "triangle", 0.25),
  stop: () => on && [240, 150].forEach((f, i) => note(f, i * 0.12, 0.25, "sawtooth")),
  go: () => on && [330, 495].forEach((f, i) => note(f, i * 0.09, 0.16)),
  thump: () => on && note(70, 0, 0.35, "sine", 0.6),
};

/** Called every frame. servers and rocket are 0 to 1; moved is track distance since the last frame. */
export function ambience(servers: number, rocket: number, moved: number) {
  if (!on || !ctx) return;
  hum.gain.setTargetAtTime(servers * 0.16, ctx.currentTime, 0.2);
  roar.gain.setTargetAtTime(rocket * 0.9, ctx.currentTime, 0.1);
  travelled += Math.min(Math.abs(moved), 7);
  if (travelled > 7) { travelled = 0; clack(); }
}
