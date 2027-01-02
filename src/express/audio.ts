// Every sound is made in the browser, so there are no audio files to load.
let ctx: AudioContext | null = null, sfxOut: GainNode, musicOut: GainNode, noise: AudioBuffer, sfx = 0.7, music = 0.35, step = 0, nextAt = 0, playing = false;

export function setVolumes(s: number, m: number) { sfx = s / 100; music = m / 100; if (ctx) { sfxOut.gain.value = sfx * 0.6; musicOut.gain.value = music * 0.4; } }
/** Browsers allow sound only after a tap or key press. */
export function wakeAudio() {
  if (!ctx) {
    try { ctx = new AudioContext(); } catch { return; }
    sfxOut = ctx.createGain(); musicOut = ctx.createGain(); sfxOut.connect(ctx.destination); musicOut.connect(ctx.destination); setVolumes(sfx * 100, music * 100);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    window.setInterval(tune, 100);
    document.addEventListener('visibilitychange', () => { if (document.hidden) void ctx?.suspend(); else void ctx?.resume(); });
  }
  if (ctx.state === 'suspended' && !document.hidden) void ctx.resume();
}
export const setMusic = (on: boolean) => { playing = on; };
function tone(type: OscillatorType, from: number, to: number, length: number, volume: number, wait = 0, out?: GainNode, at?: number) {
  if (!ctx || ctx.state !== 'running') return;
  const t = at ?? ctx.currentTime + wait, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + length);
  g.gain.setValueAtTime(0.001, t); g.gain.exponentialRampToValueAtTime(volume, t + 0.012); g.gain.exponentialRampToValueAtTime(0.001, t + length); o.connect(g).connect(out ?? sfxOut); o.start(t); o.stop(t + length + 0.02);
}
function hiss(length: number, volume: number, pitch: number) {
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noise; f.type = 'bandpass'; f.frequency.value = pitch; g.gain.setValueAtTime(volume, t); g.gain.exponentialRampToValueAtTime(0.001, t + length); s.connect(f).connect(g).connect(sfxOut); s.start(t, Math.random() * 0.5); s.stop(t + length);
}
const whistle = (length: number, wait = 0) => { for (const f of [587, 740, 880]) tone('triangle', f * 0.97, f, length, 0.13, wait); hiss(length, 0.05, 2400); };
export const play = {
  letter: () => { tone('square', 900, 240, 0.08, 0.1); hiss(0.05, 0.22, 2600); }, hit: () => { hiss(0.08, 0.35, 900); tone('triangle', 210, 90, 0.08, 0.2); }, blast: () => { hiss(0.55, 0.75, 480); hiss(0.25, 0.4, 1900); tone('sine', 150, 38, 0.45, 0.6); }, wrong: () => tone('triangle', 190, 120, 0.13, 0.35), chug: () => hiss(0.09, 0.2, 420),
  bell: () => { tone('sine', 784, 784, 0.14, 0.25); tone('sine', 1175, 1175, 0.3, 0.25, 0.1); }, crash: () => { hiss(0.9, 0.35, 3200); tone('sawtooth', 340, 90, 0.7, 0.12); tone('sine', 120, 40, 0.3, 0.6); },
  arrived: () => { whistle(0.28); whistle(0.7, 0.36); }, stopped: () => [392, 349, 311, 262].forEach((f, i) => tone('triangle', f, f, 0.34, 0.25, i * 0.2)), click: () => tone('sine', 520, 700, 0.06, 0.15), start: () => whistle(0.5),
};
// A light tune in a major key that keeps the beat of the wheels.
const BASS = [131, 131, 175, 196], LEAD = [523, 0, 659, 587, 523, 0, 440, 392, 0, 440, 523, 0, 587, 523, 440, 0];
function tune() {
  if (!ctx || ctx.state !== 'running' || music <= 0 || !playing) { nextAt = 0; return; }
  if (nextAt < ctx.currentTime) nextAt = ctx.currentTime + 0.05;
  while (nextAt < ctx.currentTime + 0.28) {
    const b = BASS[Math.floor(step / 8) % 4], n = LEAD[step % 16];
    if (step % 4 === 0) tone('triangle', b, b, 0.24, 0.5, 0, musicOut, nextAt); else if (step % 4 === 2) tone('triangle', b * 1.5, b * 1.5, 0.16, 0.3, 0, musicOut, nextAt);
    if (n && step % 64 >= 16) tone('sine', n, n, 0.22, 0.22, 0, musicOut, nextAt);
    step++; nextAt += 0.19;
  }
}
