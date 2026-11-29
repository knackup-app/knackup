"use client";

/**
 * All KnackUp sounds are made in code with the Web Audio API.
 * No audio files, so there are no licence questions and nothing extra to download.
 */

type Sfx = "tap" | "correct" | "wrong" | "coin" | "crash" | "heal" | "levelUp" | "whoosh" | "tick";

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let musicGain: GainNode | null = null;
let musicTimer: ReturnType<typeof setInterval> | null = null;
let muted = false;

function audio() {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.6;
    master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function tone(
  freq: number,
  start: number,
  dur: number,
  {
    type = "sine",
    vol = 0.25,
    slideTo,
  }: { type?: OscillatorType; vol?: number; slideTo?: number } = {},
) {
  const a = audio();
  if (!a || !master) return;
  const t = a.currentTime + start;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

function noise(start: number, dur: number, vol = 0.2) {
  const a = audio();
  if (!a || !master) return;
  const t = a.currentTime + start;
  const buf = a.createBuffer(1, Math.floor(a.sampleRate * dur), a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = a.createBufferSource();
  const g = a.createGain();
  const f = a.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.value = 900;
  src.buffer = buf;
  g.gain.value = vol;
  src.connect(f).connect(g).connect(master);
  src.start(t);
}

export function play(s: Sfx) {
  if (muted) return;
  switch (s) {
    case "tap":
      tone(660, 0, 0.06, { type: "triangle", vol: 0.12 });
      break;
    case "tick":
      tone(1200, 0, 0.03, { type: "square", vol: 0.04 });
      break;
    case "correct":
      tone(660, 0, 0.12, { type: "triangle", vol: 0.22 });
      tone(990, 0.09, 0.22, { type: "triangle", vol: 0.22 });
      break;
    case "wrong":
      tone(220, 0, 0.22, { type: "sawtooth", vol: 0.1, slideTo: 150 });
      break;
    case "coin":
      tone(988, 0, 0.08, { type: "square", vol: 0.08 });
      tone(1319, 0.07, 0.25, { type: "square", vol: 0.08 });
      break;
    case "crash":
      noise(0, 0.35, 0.35);
      tone(140, 0, 0.3, { type: "sawtooth", vol: 0.12, slideTo: 60 });
      break;
    case "heal":
      tone(523, 0, 0.12, { type: "sine", vol: 0.2 });
      tone(659, 0.08, 0.12, { type: "sine", vol: 0.2 });
      tone(784, 0.16, 0.25, { type: "sine", vol: 0.2 });
      break;
    case "levelUp":
      [523, 659, 784, 1047].forEach((f, i) =>
        tone(f, i * 0.1, 0.3, { type: "triangle", vol: 0.2 }),
      );
      tone(1568, 0.42, 0.5, { type: "sine", vol: 0.15 });
      break;
    case "whoosh":
      noise(0, 0.25, 0.12);
      break;
  }
}

/** Soft, slow harbor music: a few warm chords that loop. */
const chords = [
  [261.6, 329.6, 392.0],
  [220.0, 261.6, 329.6],
  [174.6, 220.0, 261.6],
  [196.0, 246.9, 293.7],
];

export function startMusic() {
  const a = audio();
  if (!a || !master || musicTimer) return;
  musicGain = a.createGain();
  musicGain.gain.value = 0.05;
  musicGain.connect(master);
  let i = 0;
  const playChord = () => {
    if (!ctx || !musicGain) return;
    const t = ctx.currentTime;
    for (const f of chords[i % chords.length]) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.5, t + 1.2);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 4.2);
      o.connect(g).connect(musicGain);
      o.start(t);
      o.stop(t + 4.3);
    }
    i++;
  };
  playChord();
  musicTimer = setInterval(playChord, 4000);
}

export function stopMusic() {
  if (musicTimer) clearInterval(musicTimer);
  musicTimer = null;
  musicGain?.disconnect();
  musicGain = null;
}

export function setMuted(m: boolean) {
  muted = m;
  if (master && ctx) master.gain.setTargetAtTime(m ? 0 : 0.6, ctx.currentTime, 0.05);
}
