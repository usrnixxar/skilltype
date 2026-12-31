// Every sound is made in the browser, so there are no audio files to load.
let ctx: AudioContext | null = null, sfxGain: GainNode, musicGain: GainNode, noise: AudioBuffer, step = 0, nextAt = 0;
let sfx = 0.7, music = 0.35;

export function setVolumes(s: number, m: number) {
  sfx = s / 100; music = m / 100;
  if (ctx) { sfxGain.gain.value = sfx * 0.6; musicGain.gain.value = music * 0.32; }
}
/** Browsers allow sound only after a tap or key press. */
export function wakeAudio() {
  if (!ctx) {
    try { ctx = new AudioContext(); } catch { return; }
    sfxGain = ctx.createGain(); musicGain = ctx.createGain(); sfxGain.connect(ctx.destination); musicGain.connect(ctx.destination); setVolumes(sfx * 100, music * 100);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    window.setInterval(tune, 90);
    document.addEventListener('visibilitychange', () => { if (document.hidden) void ctx?.suspend(); else void ctx?.resume(); });
  }
  if (ctx.state === 'suspended' && !document.hidden) void ctx.resume();
}
function tone(type: OscillatorType, f0: number, f1: number, dur: number, vol: number, at = 0, out: GainNode = sfxGain) {
  if (!ctx) return;
  const t = Math.max(ctx.currentTime, at), o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g).connect(out); o.start(t); o.stop(t + dur);
}
function hiss(dur: number, vol: number, freq: number, at = 0, out: GainNode = sfxGain) {
  if (!ctx) return;
  const t = Math.max(ctx.currentTime, at), s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noise; f.type = 'bandpass'; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 0.5); s.stop(t + dur);
}
const melody = (notes: number[], gap: number, type: OscillatorType = 'square') => { if (ctx) notes.forEach((n, i) => tone(type, n, n, gap * 2.2, 0.16, ctx!.currentTime + i * gap)); };
export const play = {
  shot: () => { tone('square', 980 + Math.random() * 120, 190, 0.09, 0.16); hiss(0.06, 0.3, 2600); },
  foeShot: () => { tone('sawtooth', 520, 110, 0.1, 0.1); hiss(0.05, 0.14, 1400); },
  miss: () => tone('triangle', 170, 110, 0.1, 0.35),
  pop: () => { tone('sine', 340, 1100, 0.16, 0.25); hiss(0.18, 0.35, 900); },
  hurt: () => { tone('sawtooth', 200, 50, 0.3, 0.35); hiss(0.25, 0.5, 400); },
  click: () => tone('square', 520, 740, 0.05, 0.1),
  clear: () => { tone('sine', 90, 900, 0.35, 0.4); hiss(0.5, 0.6, 700); }, vs: () => { tone('sawtooth', 110, 40, 0.5, 0.4); hiss(0.35, 0.6, 1200); },
  count: () => tone('square', 440, 440, 0.14, 0.18), go: () => tone('square', 880, 880, 0.35, 0.2),
  level: () => melody([523, 659, 784, 1047], 0.08), win: () => melody([523, 659, 784, 1047, 784, 1047, 1319], 0.11), lose: () => melody([392, 370, 330, 262], 0.2, 'triangle'),
};
const BASS = [55, 55, 65.4, 55, 73.4, 65.4, 55, 49], LEAD = [440, 0, 523, 0, 659, 587, 0, 523, 440, 0, 392, 0, 440, 0, 0, 0];
function tune() {
  if (!ctx || ctx.state !== 'running' || music <= 0) return;
  if (nextAt < ctx.currentTime) nextAt = ctx.currentTime + 0.05;
  while (nextAt < ctx.currentTime + 0.25) {
    const s = step % 64;
    if (s % 2 === 0) tone('sawtooth', BASS[Math.floor(s / 8)], BASS[Math.floor(s / 8)], 0.16, 0.3, nextAt, musicGain);
    if (s % 4 === 0) tone('sine', 130, 40, 0.14, 0.8, nextAt, musicGain);
    if (s % 4 === 2) hiss(0.04, 0.4, 7000, nextAt, musicGain);
    const n = LEAD[s % 16]; if (n && s >= 16) tone('square', n * (s >= 48 ? 1.122 : 1), n * (s >= 48 ? 1.122 : 1), 0.18, 0.11, nextAt, musicGain);
    step++; nextAt += 0.125;
  }
}
