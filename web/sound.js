// Every sound in the game, made from oscillators, noise and plucked strings. No recordings.
import { speak } from './voice.js';

const hz = (note) => 440 * 2 ** ((note - 69) / 12);
const any = (list) => list[Math.floor(Math.random() * list.length)];

/// The instruments, for any audio context, so sounds can also be rendered and measured offline.
export function createKit(ctx, dry, wet) {
  const rate = ctx.sampleRate, noise = ctx.createBuffer(1, rate * 2, rate), strings = new Map();
  { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const out = (o) => {
    const g = ctx.createGain(), p = ctx.createStereoPanner(); p.pan.value = o.pan ?? 0;
    if (o.vol) { const v = ctx.createGain(); v.gain.value = o.vol; g.connect(v); v.connect(p); } else g.connect(p);
    p.connect(dry); if (o.room) { const s = ctx.createGain(); s.gain.value = o.room; p.connect(s); s.connect(wet); }
    return g;
  };
  // Rises for `a` seconds, then dies away until `d`.
  const shape = (g, o) => { const a = o.a ?? .004, top = o.g ?? .3; g.setValueAtTime(0, o.t); g.linearRampToValueAtTime(top, o.t + a); if (o.hold) g.setValueAtTime(top, o.t + a + o.hold); g.exponentialRampToValueAtTime(.0004, o.t + o.d); g.linearRampToValueAtTime(0, o.t + o.d + .01); };
  const filtered = (from, o, to) => { if (!o.lp && !o.bp && !o.hp) { from.connect(to); return; } const f = ctx.createBiquadFilter(); f.type = o.lp ? 'lowpass' : o.bp ? 'bandpass' : 'highpass'; f.frequency.setValueAtTime(o.lp ?? o.bp ?? o.hp, o.t); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, o.t + o.d); f.Q.value = o.q ?? .8; from.connect(f); f.connect(to); };
  const kit = {
    ctx, out, noise,
    tone(o) {
      const s = ctx.createOscillator(), g = out(o); s.type = o.type ?? 'sine'; s.frequency.setValueAtTime(o.f, o.t); if (o.f2) s.frequency.exponentialRampToValueAtTime(o.f2, o.t + (o.bend ?? o.d));
      if (o.shake) { const l = ctx.createOscillator(), m = ctx.createGain(); l.frequency.value = o.shake; m.gain.value = o.f * (o.depth ?? .03); l.connect(m); m.connect(s.frequency); l.start(o.t); l.stop(o.t + o.d + .02); }
      filtered(s, o, g); shape(g.gain, o); s.start(o.t); s.stop(o.t + o.d + .02);
    },
    hiss(o) { const s = ctx.createBufferSource(), g = out(o); s.buffer = noise; s.loop = true; s.playbackRate.value = o.rate ?? 1; filtered(s, o, g); shape(g.gain, o); s.start(o.t, Math.random() * 1.9); s.stop(o.t + o.d + .02); },
    /// A plucked string: a burst of noise going round a loop that softens it.
    pluck(o) {
      const n = o.note;
      if (!strings.has(n)) {
        const len = Math.floor(rate * 2.2), b = ctx.createBuffer(1, len, rate), d = b.getChannelData(0), size = rate / hz(n) - .44, loop = Math.floor(size), part = size - loop;
        for (let i = 0; i <= loop; i++) d[i] = Math.random() * 2 - 1;
        for (let i = 1; i <= loop; i++) d[i] = (d[i] + d[i - 1]) / 2;
        for (let i = loop + 2; i < len; i++) { const a = d[i - loop] * (1 - part) + d[i - loop - 1] * part, c = d[i - loop - 1] * (1 - part) + d[i - loop - 2 < 0 ? 0 : i - loop - 2] * part; d[i] = (a * .56 + c * .44) * .9975; }
        for (let i = 0; i < 2000; i++) d[len - 1 - i] *= i / 2000;
        strings.set(n, b);
      }
      const s = ctx.createBufferSource(), g = out(o), f = ctx.createBiquadFilter(); s.buffer = strings.get(n); f.type = 'lowpass'; f.frequency.value = o.lp ?? 2600; s.connect(f); f.connect(g); g.gain.value = o.g ?? .3; s.start(o.t);
    },
    drum(o) { kit.tone({ f: o.f * 2.2, f2: o.f, bend: .06, room: .15, ...o, d: o.d ?? .45, g: o.g ?? .5 }); kit.hiss({ ...o, d: .05, lp: 1400, g: (o.g ?? .5) * .35, room: 0 }); },
    /// A throat: a rough low tone through two resonances.
    growl(o) { for (const [bp, q, k] of [[o.mouth ?? 520, 5, 1], [(o.mouth ?? 520) * 2.1, 7, .5]]) kit.tone({ type: 'sawtooth', shake: 23, depth: .09, a: o.d * .3, ...o, bp, q, g: (o.g ?? .3) * k * 2.4 }); kit.hiss({ ...o, a: o.d * .3, bp: (o.mouth ?? 520) * 1.6, q: 2, g: (o.g ?? .3) * .35 }); },
    horn(o) { for (const k of [1, 1.004, .5]) kit.tone({ type: 'sawtooth', a: .07, room: .35, ...o, f: o.f * k, lp: o.f * 4.5, g: (o.g ?? .2) * .5 }); },
    bell(o) { for (const [k, v] of [[1, 1], [2.01, .5], [2.76, .32], [5.4, .14]]) kit.tone({ room: .5, ...o, f: o.f * k, d: o.d / Math.sqrt(k), g: (o.g ?? .2) * v }); },
  };
  return kit;
}

const metal = (k, t, o, f, g) => { for (const m of [1, 1.47, 2.09, 2.56, 3.9]) k.tone({ ...o, t, type: 'triangle', f: f * m * (.97 + Math.random() * .06), d: .28 / Math.sqrt(m), g: g / m }); };

/// Each effect: (kit, time, options with `pan`, `v` a small random change of pitch).
export const EFFECTS = {
  tap: (k, t, o) => { k.tone({ ...o, t, f: 520, f2: 320, d: .05, type: 'triangle', g: .16 }); k.hiss({ ...o, t, d: .025, bp: 2600, g: .1 }); },
  select: (k, t, o) => { k.pluck({ ...o, t, note: 69, g: .3 }); k.pluck({ ...o, t: t + .05, note: 76, g: .22 }); },
  refuse: (k, t, o) => { k.tone({ ...o, t, f: 170, f2: 120, d: .16, type: 'square', lp: 600, g: .2 }); },
  turn: (k, t, o) => { k.drum({ ...o, t, f: 72, g: .42 }); k.drum({ ...o, t: t + .13, f: 58, g: .5 }); },
  // One cell of walking: `o.gait` is who, `o.ground` is what is underfoot, `o.len` how long it takes.
  walk: (k, t, o) => {
    const { gait = 'boots', ground = 'grass', len = .19 } = o, heavy = gait === 'giant' ? 2.2 : gait === 'plate' ? 1.25 : gait === 'soft' ? .7 : 1;
    const falls = gait === 'hoof' ? [0, .3, .55] : gait === 'patter' ? [0, .33, .66] : gait === 'giant' ? [0] : [0, .5];
    falls.forEach((part, i) => {
      const at = t + part * len, v = o.v * (i % 2 ? .9 : 1.06);
      if (gait === 'drag') k.hiss({ ...o, t: at, a: .05, d: .19, bp: 480 * v, q: 1.2, g: .34 });
      if (gait === 'hoof') k.tone({ ...o, t: at, f: 240 * v, f2: 95, d: .06, type: 'triangle', g: .42 });
      else k.tone({ ...o, t: at, f: (gait === 'giant' ? 62 : 105) * v, f2: gait === 'giant' ? 32 : 58, d: .07 * heavy, g: .3 * heavy });
      if (ground === 'grass') k.hiss({ ...o, t: at, a: .008, d: .08, bp: 1100 * v, q: .7, g: .26 });
      if (ground === 'leaves') for (const late of [0, .02, .045]) k.hiss({ ...o, t: at + late, d: .05, bp: 3300 * v * (1 + late * 6), q: .9, g: .24 });
      if (ground === 'rock') { k.hiss({ ...o, t: at, d: .05, bp: 2100 * v, q: 1.6, g: .36 }); k.tone({ ...o, t: at + .03, f: 900 * v, f2: 500, d: .03, type: 'triangle', g: .1 }); }
      if (ground === 'wood') { k.tone({ ...o, t: at, f: 270 * v, f2: 150, d: .1, type: 'triangle', g: .42 }); k.hiss({ ...o, t: at, d: .03, bp: 900, g: .2 }); }
      if (gait === 'plate') for (const m of [2350, 3480, 4900]) k.tone({ ...o, t: at + .012, f: m * v, d: .07, type: 'triangle', g: .055 });
    });
    if (gait === 'staff') k.tone({ ...o, t: t + .02, f: 620 * o.v, f2: 380, d: .07, type: 'triangle', g: .24 });
    if (gait === 'tools') k.tone({ ...o, t: t + len * .5, f: 1850 * o.v, d: .09, type: 'triangle', g: .07 });
  },
  climb: (k, t, o) => { for (const at of [0, .14, .27, .4]) { k.hiss({ ...o, t: t + at, d: .08, bp: 1500 * o.v, q: 1.5, g: .22 }); k.tone({ ...o, t: t + at, f: 260 * o.v, f2: 130, d: .05, type: 'triangle', g: .12 }); } },
  blade: (k, t, o) => { k.hiss({ ...o, t, d: .11, bp: 3200, to: 900, q: 1.2, g: .3 }); metal(k, t + .015, { ...o, room: .1 }, 1150 * o.v, .1); k.tone({ ...o, t: t + .01, f: 150, f2: 62, d: .13, g: .4 }); },
  claw: (k, t, o) => { for (const at of [0, .035, .07]) k.hiss({ ...o, t: t + at, d: .07, bp: 1700 * o.v, to: 600, q: 1.4, g: .3 }); k.tone({ ...o, t, f: 130, f2: 55, d: .15, g: .4 }); },
  bow: (k, t, o) => { k.pluck({ ...o, t, note: 50, g: .4, lp: 1800 }); k.hiss({ ...o, t: t + .02, a: .03, d: .2, bp: 1800, to: 4200, q: 2, g: .14 }); },
  arrow: (k, t, o) => { k.tone({ ...o, t, f: 310 * o.v, f2: 95, d: .09, type: 'triangle', g: .42 }); k.hiss({ ...o, t, d: .05, bp: 1500, g: .3 }); },
  spit: (k, t, o) => { k.hiss({ ...o, t, a: .05, d: .24, bp: 500, to: 2400, q: 4, g: .6 }); k.tone({ ...o, t, f: 190, f2: 420, d: .18, shake: 31, depth: .2, g: .16 }); },
  splat: (k, t, o) => { k.hiss({ ...o, t, d: .2, lp: 2200, to: 300, g: .4 }); k.tone({ ...o, t, f: 240 * o.v, f2: 70, d: .14, shake: 40, depth: .3, g: .25 }); },
  stone: (k, t, o) => { k.hiss({ ...o, t, d: .16, lp: 1100, to: 250, g: .55 }); k.tone({ ...o, t, f: 120 * o.v, f2: 48, d: .2, g: .5 }); for (const at of [.08, .13, .21]) k.hiss({ ...o, t: t + at, d: .03, bp: 1300 + Math.random() * 1200, q: 3, g: .3 }); },
  bones: (k, t, o) => { k.growl({ ...o, t, f: 92 * o.v, f2: 48, d: .5, mouth: 430, g: .34 }); for (let i = 0; i < 7; i++) k.tone({ ...o, t: t + .12 + i * .045 + Math.random() * .02, f: 700 + Math.random() * 900, d: .04, type: 'triangle', g: .13 }); },
  fall: (k, t, o) => { k.tone({ ...o, t, f: 230 * o.v, f2: 95, d: .4, type: 'sawtooth', bp: 620, q: 3, a: .03, g: .55, room: .2 }); k.tone({ ...o, t: t + .3, f: 95, f2: 42, d: .22, g: .5 }); k.bell({ ...o, t: t + .35, f: 294, d: 1.3, g: .08 }); },
  collapse: (k, t, o) => { k.hiss({ ...o, t, d: 1.1, lp: 1500, to: 120, g: .6, room: .25 }); for (let i = 0; i < 9; i++) k.tone({ ...o, t: t + i * .06 + Math.random() * .05, f: 90 + Math.random() * 120, f2: 45, d: .12, g: .3 }); },
  hall: (k, t, o) => { k.drum({ ...o, t, f: 46, d: .8, g: .75, room: .3 }); k.hiss({ ...o, t, d: .35, lp: 900, to: 160, g: .55 }); k.bell({ ...o, t: t + .03, f: 196, d: 1.5, g: .1 }); },
  pick: (k, t, o) => { metal(k, t, { ...o, room: .2 }, 1750 * o.v, .13); k.hiss({ ...o, t, d: .05, bp: 2600, g: .22 }); k.tone({ ...o, t, f: 180, f2: 85, d: .07, g: .25 }); },
  chop: (k, t, o) => { k.tone({ ...o, t, f: 330 * o.v, f2: 120, d: .09, type: 'triangle', g: .5 }); k.hiss({ ...o, t, d: .06, bp: 1100, q: 1.5, g: .4 }); },
  coins: (k, t, o) => { [0, .05, .085, .15, .19].forEach((at, i) => k.tone({ ...o, t: t + at, f: [2100, 2650, 2350, 3150, 2800][i] * o.v, d: .16, type: 'triangle', g: .1, room: .1 })); },
  logs: (k, t, o) => { [0, .09, .16].forEach((at, i) => { k.tone({ ...o, t: t + at, f: [210, 260, 180][i] * o.v, f2: 95, d: .1, type: 'triangle', g: .4 }); k.hiss({ ...o, t: t + at, d: .04, bp: 700, g: .2 }); }); },
  heal: (k, t, o) => { [74, 78, 81, 86].forEach((n, i) => k.tone({ ...o, t: t + i * .07, f: hz(n), d: .6, a: .02, g: .1, room: .5 })); },
  recruit: (k, t, o) => { k.horn({ ...o, t, f: hz(57), d: .2, g: .22 }); k.horn({ ...o, t: t + .17, f: hz(62), d: .5, g: .26 }); k.drum({ ...o, t, f: 80, d: .25, g: .3 }); },
  build: (k, t, o) => { for (const at of [0, .17, .34]) { k.tone({ ...o, t: t + at, f: 420 * o.v, f2: 170, d: .07, type: 'triangle', g: .45 }); k.hiss({ ...o, t: t + at, d: .04, bp: 1900, g: .28 }); } k.hiss({ ...o, t: t + .45, d: .3, lp: 700, g: .25 }); },
  upgrade: (k, t, o) => { [50, 57, 62, 66, 69].forEach((n, i) => k.horn({ ...o, t: t + i * .11, f: hz(n), d: .9 - i * .06, g: .13 })); k.bell({ ...o, t: t + .5, f: hz(74), d: 1.8, g: .12 }); },
  promote: (k, t, o) => { [62, 69, 74].forEach((n, i) => k.horn({ ...o, t: t + i * .09, f: hz(n), d: .3 + i * .22, g: .15 })); k.bell({ ...o, t: t + .2, f: hz(86), d: 1.2, g: .1 }); },
  charge: (k, t, o) => { for (let i = 0; i < 9; i++) { const at = t + i * .075 + (i % 3) * .012; k.tone({ ...o, t: at, f: 200 - i * 3, f2: 80, d: .07, type: 'triangle', g: .16 + i * .03 }); k.hiss({ ...o, t: at, d: .05, bp: 800, g: .1 + i * .02 }); } [62, 69].forEach((n, i) => k.horn({ ...o, t: t + i * .16, f: hz(n), d: .5 + i * .3, g: .16 })); },
  hammer: (k, t, o) => { k.drum({ ...o, t, f: 52, d: .7, g: .6 }); metal(k, t + .02, { ...o, room: .35 }, 760, .22); metal(k, t + .16, { ...o, room: .35 }, 1010, .16); k.hiss({ ...o, t, d: .3, lp: 1500, to: 200, g: .4 }); },
  testudo: (k, t, o) => { for (let i = 0; i < 7; i++) { const at = t + i * .065 + (i % 2) * .02; k.drum({ ...o, t: at, f: 120 - i * 5, d: .12, g: .3 }); k.hiss({ ...o, t: at, d: .05, bp: 1100 + i * 90, g: .22 }); } k.drum({ ...o, t: t + .56, f: 70, d: .4, g: .6 }); metal(k, t + .56, { ...o, room: .3 }, 620, .16); },
  ballista: (k, t, o) => { for (let i = 0; i < 4; i++) k.tone({ ...o, t: t + i * .03, f: 260 + i * 60, d: .03, type: 'square', g: .07 }); k.drum({ ...o, t: t + .13, f: 105, d: .22, g: .55 }); k.tone({ ...o, t: t + .13, f: 190, f2: 90, d: .3, type: 'sawtooth', shake: 34, depth: .1, bp: 600, q: 2, g: .4 }); k.hiss({ ...o, t: t + .14, d: .24, bp: 2400, to: 700, g: .3 }); },
  machines: (k, t, o) => { k.horn({ ...o, t, f: hz(55), d: .22, g: .26 }); k.horn({ ...o, t: t + .24, f: hz(55), d: .22, g: .26 }); k.horn({ ...o, t: t + .48, f: hz(62), d: .7, g: .32 }); k.drum({ ...o, t: t + .48, f: 66, d: .4, g: .5 }); },
  retreat: (k, t, o) => { [67, 64, 60].forEach((n, i) => k.horn({ ...o, t: t + i * .2, f: hz(n), d: i === 2 ? .8 : .2, g: .24 })); for (let i = 0; i < 10; i++) k.tone({ ...o, t: t + .45 + i * .085 + (i % 3) * .015, f: 210 - i * 4, f2: 85, d: .06, type: 'triangle', g: .3 - i * .022 }); },
  volley: (k, t, o) => { for (let i = 0; i < 9; i++) { const at = t + i * .055 + (i % 3) * .02; k.hiss({ ...o, t: at, a: .03, d: .26, bp: 2600 + (i % 4) * 300, to: 900, q: 1.6, g: .2 }); if (i % 3 === 0) k.tone({ ...o, t: at, f: 1500 + i * 60, f2: 900, a: .03, d: .34, shake: 27, depth: .05, g: .05 }); } },
  banner: (k, t, o) => { for (let i = 0; i < 4; i++) k.hiss({ ...o, t: t + i * .11, a: .03, d: .13, bp: 700 + i * 160, q: 1.2, g: .26 }); [62, 69, 74, 78].forEach((n, i) => k.horn({ ...o, t: t + .12 + i * .1, f: hz(n), d: .9 - i * .1, g: .15 })); k.bell({ ...o, t: t + .5, f: hz(86), d: 1.8, g: .1 }); },
  relic: (k, t, o) => { [69, 74, 78, 81, 86].forEach((n, i) => k.bell({ ...o, t: t + i * .08, f: hz(n), d: 1.8, g: .11, room: .5 })); [50, 57, 62].forEach((n) => k.horn({ ...o, t: t + .3, f: hz(n), d: 1.1, g: .1 })); },
  omen: (k, t, o) => { [50, 53, 57].forEach((n, i) => k.bell({ ...o, t: t + i * .34, f: hz(n), d: 2.6, g: .17, room: .5 })); k.hiss({ ...o, t, a: .8, d: 2.4, lp: 420, g: .3 }); },
  help: (k, t, o) => { for (const at of [0, .75]) { k.horn({ ...o, t: t + at, f: hz(62), d: .24, g: .2, room: .7 }); k.horn({ ...o, t: t + at + .26, f: hz(69), d: .42, g: .22, room: .7 }); } },
  flood: (k, t, o) => { k.hiss({ ...o, t, a: .7, d: 3, lp: 700, to: 1500, g: .55, room: .3 }); k.hiss({ ...o, t: t + .3, a: .5, d: 2.4, bp: 380, g: .35 }); for (let i = 0; i < 10; i++) k.tone({ ...o, t: t + .4 + i * .16 + Math.random() * .1, f: 260 + Math.random() * 300, f2: 520, d: .08, g: .06 }); },
  storm: (k, t, o) => { k.hiss({ ...o, t, a: 1, d: 3.2, bp: 520, to: 1300, q: 1.4, g: .55, room: .3 }); k.hiss({ ...o, t: t + .8, a: .8, d: 2.6, bp: 900, to: 420, q: 2, g: .4 }); },
  relicFalls: (k, t, o) => { [81, 74, 69, 62].forEach((n, i) => k.bell({ ...o, t: t + i * .1, f: hz(n), d: 1.1, g: .1, room: .4 })); k.tone({ ...o, t, f: 140, f2: 60, d: .25, g: .3 }); },
  miracle: (k, t, o) => { k.tone({ ...o, t, f: 95, f2: 45, d: .3, g: .5 }); [74, 81, 86, 90, 93].forEach((n, i) => { k.bell({ ...o, t: t + .3 + i * .1, f: hz(n), d: 2.4, g: .09, room: .6 }); k.tone({ ...o, t: t + .3 + i * .1, f: hz(n - 12), a: .2, d: 1.4, g: .06, room: .6 }); }); },
  fury: (k, t, o) => { for (let i = 0; i < 6; i++) k.drum({ ...o, t: t + i * .09, f: 78 + (i % 2) * 14, d: .2, g: .32 + i * .05 }); [45, 46, 52].forEach((n, i) => k.horn({ ...o, t: t + .5 + i * .03, f: hz(n), f2: hz(n + 1), d: 1.1, g: .24 })); k.growl({ ...o, t: t + .5, f: 140, f2: 210, d: .8, mouth: 700, g: .3 }); },
  fire: (k, t, o) => { k.hiss({ ...o, t, a: .12, d: 1.6, lp: 500, to: 2600, g: .5, room: .2 }); k.hiss({ ...o, t: t + .1, a: .2, d: 1.5, bp: 380, g: .4 }); for (let i = 0; i < 16; i++) k.hiss({ ...o, t: t + .2 + i * .075 + Math.random() * .05, d: .025, hp: 2400, g: .2 + Math.random() * .2 }); },
  gallop: (k, t, o) => { for (let i = 0; i < 12; i++) { const at = t + Math.floor(i / 3) * .23 + (i % 3) * .06, v = 1 - Math.abs(i - 5) * .07; k.tone({ ...o, t: at, f: 230 - (i % 3) * 18, f2: 85, d: .07, type: 'triangle', g: .4 * v }); k.hiss({ ...o, t: at, d: .05, bp: 700, g: .16 * v }); } },
  trumpet: (k, t, o) => { k.tone({ ...o, t, f: 330, f2: 620, bend: .25, d: .95, a: .06, type: 'sawtooth', shake: 19, depth: .06, bp: 1300, q: 2, g: .8, room: .5 }); k.tone({ ...o, t: t + .05, f: 495, f2: 900, bend: .3, d: .8, a: .06, type: 'sawtooth', shake: 23, depth: .08, bp: 2100, q: 3, g: .5, room: .5 }); },
  whirl: (k, t, o) => { for (const at of [0, .09, .18]) k.hiss({ ...o, t: t + at, a: .05, d: .2, bp: 900, to: 3600, q: 1.6, g: .42 }); metal(k, t + .22, { ...o, room: .25 }, 900, .15); },
  cry: (k, t, o) => { k.horn({ ...o, t, f: hz(50), d: .55, g: .32 }); k.horn({ ...o, t: t + .3, f: hz(57), d: 1.1, g: .36 }); k.horn({ ...o, t: t + .3, f: hz(62), d: 1.1, g: .22 }); k.drum({ ...o, t: t + .3, f: 62, g: .5 }); },
  flash: (k, t, o) => { k.hiss({ ...o, t, a: .16, d: .9, hp: 3000, g: .22, room: .5 }); [81, 86, 90, 93].forEach((n, i) => k.bell({ ...o, t: t + .12 + i * .03, f: hz(n), d: 1.6, g: .07 })); k.tone({ ...o, t, f: 130, f2: 900, d: .3, a: .1, g: .16 }); },
  slam: (k, t, o) => { k.drum({ ...o, t, f: 36, d: 1.2, g: .85, room: .45 }); k.hiss({ ...o, t, d: .8, lp: 1200, to: 90, g: .6, room: .3 }); k.growl({ ...o, t: t + .05, f: 58, f2: 40, d: .9, mouth: 300, g: .35, room: .4 }); },
  rise: (k, t, o) => { k.hiss({ ...o, t, a: .5, d: 1.8, lp: 240, g: .6 }); [0, .25, .6].forEach((at, i) => k.growl({ ...o, pan: [.7, .3, .55][i], t: t + at, f: [82, 66, 104][i], f2: [60, 78, 70][i], d: 1.1, mouth: [430, 360, 560][i], g: .2, room: .6 })); },
  king: (k, t, o) => { k.drum({ ...o, t, f: 32, d: 2.2, g: .8, room: .6 }); k.hiss({ ...o, t, a: .9, d: 3, lp: 300, g: .5, room: .3 }); for (const n of [38, 44, 45, 50]) k.horn({ ...o, t: t + .35, f: hz(n), a: .7, d: 3, g: .2 }); k.growl({ ...o, t: t + .5, f: 62, f2: 44, d: 2.2, mouth: 330, g: .5, room: .6 }); k.bell({ ...o, t, f: hz(38), d: 3.2, g: .18 }); },
  dawn: (k, t, o) => { [62, 66, 69, 74, 78].forEach((n, i) => { k.pluck({ ...o, t: t + i * .13, note: n, g: .32, room: .4 }); k.tone({ ...o, t: t + i * .13, f: hz(n), a: .2, d: 1.6, g: .05, room: .5 }); }); },
  dusk: (k, t, o) => { k.bell({ ...o, t, f: hz(45), d: 3, g: .26 }); k.bell({ ...o, t: t + .9, f: hz(41), d: 3, g: .24 }); k.tone({ ...o, t: t + .3, f: 180, f2: 330, bend: .8, d: 2.4, a: .6, shake: 5, depth: .015, g: .07, room: .8 }); },
  win: (k, t, o) => { [[0, 62], [.22, 62], [.44, 66], [.66, 69], [1.1, 66], [1.32, 74]].forEach(([at, n]) => { k.horn({ ...o, t: t + at, f: hz(n), d: at > 1.2 ? 2.6 : .5, g: .24 }); k.horn({ ...o, t: t + at, f: hz(n - 12), d: at > 1.2 ? 2.6 : .5, g: .16 }); }); [50, 57, 66, 69].forEach((n) => k.horn({ ...o, t: t + 1.32, f: hz(n), d: 2.8, g: .1 })); k.drum({ ...o, t, f: 60 }); k.drum({ ...o, t: t + 1.32, f: 50, d: .9, g: .6 }); [74, 78, 81, 86].forEach((n, i) => k.bell({ ...o, t: t + 1.6 + i * .12, f: hz(n), d: 2, g: .08 })); },
  lose: (k, t, o) => { [[0, 57], [.55, 56], [1.1, 53], [1.75, 50]].forEach(([at, n]) => { k.horn({ ...o, t: t + at, f: hz(n), d: at > 1.5 ? 3 : .9, g: .24 }); k.horn({ ...o, t: t + at, f: hz(n - 12), d: at > 1.5 ? 3 : .9, g: .2 }); }); k.drum({ ...o, t: t + 1.75, f: 38, d: 1.8, g: .8, room: .5 }); k.bell({ ...o, t: t + 1.75, f: hz(38), d: 3.4, g: .2 }); },
};

// Brings effects to a like loudness: small actions soft, blows clear, the hall and the king loudest.
export const LEVEL = { volley: 4, gallop: 2.4, retreat: 2, charge: 2.2, trumpet: 1.5, tap: 1.5, select: 1.5, walk: 1, climb: 2.6, bow: 1.8, spit: 2.2, bones: 1.8, splat: 1.3, coins: 2.8, heal: 1.3, rise: 2.4, whirl: 1.6, recruit: 1.2, collapse: 1.4, turn: .7, dusk: .8, hall: .85, slam: .8, king: .9, win: .8, lose: .5 };

/// Writes one bar of music at `t` and returns its length in seconds. `n` counts bars since the mood began.
export const MOODS = {
  day(k, t, n) { // a lute in D, with room to breathe between phrases
    const beat = .62, chord = [[50, 57, 62, 66], [48, 55, 60, 64], [43, 55, 59, 62], [45, 57, 61, 64]][n % 4], part = n % 16;
    if (part < 12) {
      [0, 2, 1, 3, 2, 1].forEach((i, s) => { if (s === 0 || Math.random() < .85) k.pluck({ t: t + s * beat / 1.5 + Math.random() * .012, note: chord[i], g: s ? .24 : .38, pan: -.25, room: .25, lp: 1900 }); });
      if (part > 3) { let at = 0; while (at < 3.4) { const long = any([.5, .5, 1, 1, 1.5]); if (Math.random() < .72) k.pluck({ t: t + at * beat, note: any([...chord.slice(2), 69, 74, 76, 78, 81]), g: .32, pan: .25, room: .4, lp: 3000 }); at += long; } }
    } else if (part === 12) for (const m of chord) k.tone({ t, f: hz(m), a: 1.2, d: beat * 12, g: .035, room: .6 });
    if (part % 8 > 3) for (const m of chord.slice(1)) k.tone({ t, f: hz(m), type: 'triangle', lp: 700, a: .8, d: beat * 4.6, g: .035, room: .5 });
    return beat * 4;
  },
  night(k, t, n) { // a low drone, a slow heart, a few lost notes
    const len = 4.4, root = [38, 38, 34, 33][Math.floor(n / 2) % 4];
    for (const [m, g] of [[root, .13], [root + 7, .06], [root + 12, .05]]) k.tone({ t, f: hz(m), type: 'sawtooth', lp: 260, a: 1.6, hold: 1.4, d: len + 1.6, g, shake: .3, depth: .004, room: .3 });
    k.drum({ t, f: 40, g: .22 }); k.drum({ t: t + .34, f: 36, g: .15 });
    if (n % 2) for (const at of [.8, 2.1, 3]) if (Math.random() < .6) k.bell({ t: t + at, f: hz(any([62, 65, 69, 70, 74])), d: 2.4, g: .035, pan: Math.random() - .5, room: .8 });
    if (n % 4 === 2) k.tone({ t: t + 1, f: hz(root + 25), f2: hz(root + 24), a: 1, d: 3, g: .035, shake: 5, depth: .012, room: .9 });
    return len;
  },
  boss(k, t, n) { // war drums and low brass
    const step = .21, root = [38, 38, 41, 37][Math.floor(n / 2) % 4];
    [1, 0, .5, .7, 0, .8, .4, .6].forEach((g, i) => { if (g) k.drum({ t: t + i * step, f: i % 3 ? 62 : 44, g: .32 * g, pan: i % 2 ? .3 : -.2 }); });
    [0, 0, 12, 0, 3, 0, 7, 6].forEach((m, i) => k.tone({ t: t + i * step, f: hz(root + m), type: 'sawtooth', lp: 620, d: step * .95, g: .1 }));
    if (n % 2 === 0) for (const m of [root + 12, root + 19, root + (n % 8 === 4 ? 24 : 15)]) k.horn({ t, f: hz(m), a: .12, d: step * (n % 4 ? 7 : 13), g: .09 });
    if (n % 4 === 3) for (let i = 0; i < 4; i++) k.drum({ t: t + (6 + i / 2) * step, f: 75 - i * 6, g: .3 });
    return step * 8;
  },
};

/// How far ahead sounds are set. A sound set too late begins in the middle of its rise, which is heard as a pop.
const SOON = .04;
const BUSES = ['music', 'effects', 'voices', 'ambience'];
export function createSound() {
  const KEEP = 'ultima-alvorada-som', mix = { music: .6, effects: .8, voices: .8, ambience: .6, muted: false };
  try { const kept = JSON.parse(localStorage.getItem(KEEP)); for (const k in mix) if (typeof kept?.[k] === typeof mix[k]) mix[k] = kept[k]; } catch { /* the usual volumes will do */ }
  let ctx = null, bus = null, sends = null, kits = null, mood = null, wantedMood = 'day', bars = 0, next = 0, dark = 0, winds = null, shower = null, raining = false, nextBird = 0;
  const last = new Map(), played = {}; let talk = null, talkEnd = 0;

  function apply() {
    if (!ctx) return;
    // Squared, so the middle of a slider sounds like the middle.
    for (const k of BUSES) for (const b of [bus, sends]) b[k].gain.setTargetAtTime(mix[k] ** 2, ctx.currentTime, .05);
    bus.all.gain.setTargetAtTime(mix.muted ? 0 : .9, ctx.currentTime, .03);
  }
  /// Browsers only allow sound after a click or a key, so everything is built then.
  function wake() {
    if (ctx) { if (ctx.state === 'suspended' && !document.hidden) ctx.resume(); return; }
    const Context = window.AudioContext ?? window.webkitAudioContext; if (!Context) return;
    // A longer buffer than usual: a busy computer then has time to fill it, and nothing here needs a quick answer.
    ctx = new Context({ latencyHint: .1 });
    const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -14; limit.ratio.value = 6; limit.attack.value = .004; limit.release.value = .2; limit.connect(ctx.destination);
    const gain = (to) => { const g = ctx.createGain(); g.connect(to); return g; };
    const all = gain(limit); all.gain.value = 0; bus = { all, music: gain(all), effects: gain(all), voices: gain(all), ambience: gain(all) };
    // One echo for everything, as it is the most work of all; each part sends to it at its own volume.
    const hall = ctx.createConvolver(); hall.buffer = echo(ctx); hall.connect(all); kits = {}; sends = {};
    for (const k of BUSES) { sends[k] = gain(hall); kits[k] = createKit(ctx, bus[k], sends[k]); }
    winds = [[320, .5, .16], [900, .7, .05]].map(([f, q, g]) => {
      const s = ctx.createBufferSource(), b = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const w = ctx.createBiquadFilter(), v = gain(bus.ambience), l = ctx.createOscillator(), m = ctx.createGain(); w.type = 'bandpass'; w.frequency.value = f; w.Q.value = q; v.gain.value = g; l.frequency.value = .07 + g / 3; m.gain.value = g * .5;
      s.buffer = b; s.loop = true; s.connect(w); w.connect(v); l.connect(m); m.connect(v.gain); s.start(); l.start();
      return w;
    });
    { const s = ctx.createBufferSource(), b = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < .004 ? 1 : .32);
      const h = ctx.createBiquadFilter(), l = ctx.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = 900; l.type = 'lowpass'; l.frequency.value = 6500; shower = gain(bus.ambience); shower.gain.value = raining ? .3 : 0; s.buffer = b; s.loop = true; s.connect(h); h.connect(l); l.connect(shower); s.start(); }
    next = ctx.currentTime + .4; nextBird = ctx.currentTime + 1; apply();
    setInterval(tick, 200);
  }
  function tick() {
    if (ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (mood !== wantedMood) { mood = wantedMood; bars = 0; next = Math.max(next, now + .1); }
    if (next < now) next = now + .1;
    if (mood && next < now + 1) next += MOODS[mood](kits.music, next, bars++);
    if (nextBird < now && raining && !dark) nextBird = now + 3; else if (nextBird < now) { nextBird = now + life(kits.ambience, now + .05, dark); }
  }
  addEventListener('visibilitychange', () => { if (ctx) { if (document.hidden) ctx.suspend(); else ctx.resume(); } });
  for (const e of ['pointerdown', 'keydown']) addEventListener(e, wake, { capture: true });

  return {
    mix, played, get state() { return ctx?.state ?? 'none'; }, get mood() { return mood; },
    /// Plays an effect; `pan` goes from -1 (left) to 1. The same sound twice at once plays once.
    play(name, pan = 0, more = {}) {
      played[name] = (played[name] ?? 0) + 1;
      if (ctx?.state !== 'running' || mix.muted) return;
      const now = ctx.currentTime + SOON, key = name + (more.gait ?? '');
      if (now - (last.get(key) ?? -1) < (more.gait ? .09 : .045)) return;
      last.set(key, now); EFFECTS[name](kits.effects, now, { vol: LEVEL[name] ?? 1, pan: Math.max(-.8, Math.min(.8, pan)), v: .92 + Math.random() * .16, ...more });
    },
    /// Someone says a line. `main` lines cut off whoever is talking; the others wait their turn and are dropped.
    /// Returns whether it was said, so the words are only shown when they are.
    say(v, line, pan = 0, { main = false, grunt = false, soft = 1 } = {}) {
      if (ctx?.state !== 'running' || mix.muted) return main;
      const now = ctx.currentTime;
      if (grunt) { if (now - (last.get('grunt') ?? -1) < .18) return false; last.set('grunt', now); }
      else { if (!main && now < talkEnd) return false; if (now < talkEnd) talk.setTargetAtTime(0, now, .015); }
      played.say = (played.say ?? 0) + 1;
      const said = speak(kits.voices, { t: now + SOON, pan: Math.max(-.8, Math.min(.8, pan)), room: v.room ?? .08, vol: (v.level ?? 1) * soft }, line, { ...v, f: v.f * (.96 + Math.random() * .08) });
      if (!grunt) { talk = said.gain; talkEnd = now + said.seconds; }
      return true;
    },
    /// 'day', 'night', 'boss', or null for silence. The change comes with the next bar.
    music(name) { wantedMood = name; },
    setDark(on) { dark = on ? 1 : 0; if (winds) winds.forEach((w, i) => w.frequency.setTargetAtTime([320, 900][i] * (on ? .6 : 1), ctx.currentTime, 2)); },
    setRain(on) { raining = on; shower?.gain.setTargetAtTime(on ? .3 : 0, ctx.currentTime, 1.2); },
    set(name, value) { mix[name] = value; try { localStorage.setItem(KEEP, JSON.stringify(mix)); } catch { /* it just will not be remembered */ } apply(); },
  };
}

export function echo(ctx) {
  const len = Math.floor(ctx.sampleRate * 1.7), b = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let low = 0; for (let i = 0; i < len; i++) { low += (Math.random() * 2 - 1 - low) * .45; d[i] = low * (1 - i / len) ** 3; } }
  return b;
}

/// Something alive nearby: birds by day; crickets, an owl and far moans by night. Returns the wait until the next.
export function life(k, t, dark) {
  const pan = Math.random() * 1.6 - .8;
  if (!dark) {
    const f = 2300 + Math.random() * 1700, notes = 2 + Math.floor(Math.random() * 4);
    for (let i = 0; i < notes; i++) k.tone({ t: t + i * (.09 + Math.random() * .06), f: f * (.9 + Math.random() * .25), f2: f * (1.05 + Math.random() * .3), d: .09, a: .02, g: .08, pan, room: .4 });
    return 1.5 + Math.random() * 4.5;
  }
  const what = Math.random();
  if (what < .74) { const f = 3900 + Math.random() * 500; for (let i = 0; i < 9; i++) k.tone({ t: t + i * .055 + Math.floor(i / 3) * .16, f, d: .04, a: .01, g: .045, pan }); return .7 + Math.random() * 1.3; }
  if (what < .88) { for (const [at, d] of [[0, .28], [.42, .5]]) k.tone({ t: t + at, f: 390, f2: 345, a: .08, d, g: .12, pan, room: .7 }); return 2 + Math.random() * 3; }
  k.growl({ t, f: 90 + Math.random() * 30, f2: 70, d: 1.8, mouth: 420, g: .05, pan, room: 1 }); return 3 + Math.random() * 3;
}
