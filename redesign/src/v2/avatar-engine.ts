// @ts-nocheck
// Ported verbatim from moniwise-avatar-studio/avatar.js (the Avatar Studio engine). Edit it there, then copy it here.
/**
 * Moniwise avatar engine: shapes, moods, reactions and a pure SVG renderer.
 *
 * Every frame is a pure function of (config, time, mood, reaction, gaze), so the timeline can be scrubbed
 * and exports are reproducible. Idle motion is a port of open-bot-avatar's rest pose (MIT,
 * github.com/DominikScholz/open-bot-avatar), the same numbers the Expo app's src/ui/avatar.tsx uses.
 *
 * Coordinates: the avatar is a 100×100 disc. The body is drawn in its own 100×100 box, placed in the disc by
 * cfg.layout.box {x, y, w, h}. Eyes are given in body-box percent.
 */

/* ───────────── shapes ───────────── */

function blob(cx, cy, rx, ry, n = 2.4) {
  const pts = [];
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    const c = Math.cos(a), s = Math.sin(a);
    pts.push(`${(cx + rx * Math.sign(c) * Math.abs(c) ** (2 / n)).toFixed(2)},${(cy + ry * Math.sign(s) * Math.abs(s) ** (2 / n)).toFixed(2)}`);
  }
  return `M${pts.join(' L')} Z`;
}
function rounded([tl, tr, br, bl], x0 = 2, y0 = 2, x1 = 98, y1 = 98) {
  const m = Math.min(x1 - x0, y1 - y0) / 2;
  const [a, b, c, d] = [tl, tr, br, bl].map((r) => Math.min(m, r));
  return `M${x0 + a},${y0} L${x1 - b},${y0} Q${x1},${y0} ${x1},${y0 + b} L${x1},${y1 - c} Q${x1},${y1} ${x1 - c},${y1} L${x0 + d},${y1} Q${x0},${y1} ${x0},${y1 - d} L${x0},${y0 + a} Q${x0},${y0} ${x0 + a},${y0} Z`;
}

/** Rounded rect x, y, w, h, radius — clockwise, so parts union cleanly in one fill. */
function rr(x, y, w, h, r) {
  return rounded([r, r, r, r], x, y, x + w, y + h);
}
/** Circle as two clockwise arcs. */
function circ(cx, cy, r) {
  return `M${cx - r},${cy} A${r},${r} 0 1 1 ${cx + r},${cy} A${r},${r} 0 1 1 ${cx - r},${cy} Z`;
}
function ell(cx, cy, rx, ry) {
  return `M${cx - rx},${cy} A${rx},${ry} 0 1 1 ${cx + rx},${cy} A${rx},${ry} 0 1 1 ${cx - rx},${cy} Z`;
}

/**
 * Each shape is one flat silhouette (every layer is body tone; the renderer outlines the union, so overlapping
 * parts read as one piece). eyes: centre of the pair (x, y), centre-to-centre spacing, each eye w × h, all in
 * body-box %. top: where accessories sit. tilt: a small resting lean in degrees, as in the reference set.
 */
const EYES_SM = { w: 6.4, h: 17 };
export const SHAPES = [
  {
    id: 'coin', name: 'Coin',
    glossAt: { x: 16, y: 10, s: 0.6 }, ear: { x: 86, y: 16 },
    layers: [{ d: blob(51.6, 49.9, 46.2, 47.1), tone: 'body' }],
    eyes: { x: 54.75, y: 43.3, spacing: 18.3, w: 7.6, h: 23.8 },
    top: { x: 52, y: 4 },
  },
  {
    id: 'piggy', name: 'Piggy',
    glossAt: { x: 14, y: 31, s: 0.5 }, ear: { x: 40, y: 18 },
    layers: [
      { d: 'M27,36 L31,14 Q32.5,8.5 37.5,11.5 L52,28 Z', tone: 'body' },
      { d: rr(20, 70, 14, 24, 6), tone: 'body' },
      { d: rr(56, 70, 14, 24, 6), tone: 'body' },
      { d: ell(47, 54, 41, 30), tone: 'body' },
      { d: rr(80, 40, 17, 24, 7), tone: 'body' },
    ],
    eyes: { x: 60, y: 45, spacing: 15, ...EYES_SM },
    top: { x: 46, y: 22 },
    tilt: -6,
  },
  {
    id: 'wallet', name: 'Wallet',
    glossAt: { x: 6, y: 31, s: 0.55 }, ear: { x: 64, y: 13 },
    layers: [
      { d: rr(20, 10, 46, 30, 8), tone: 'body' },
      { d: rr(2, 28, 86, 60, 11), tone: 'body' },
      { d: rr(82, 46, 15, 26, 5), tone: 'body' },
    ],
    eyes: { x: 46, y: 56, spacing: 17, ...EYES_SM },
    top: { x: 43, y: 10 },
    tilt: 4,
  },
  {
    id: 'coins', name: 'Coins',
    glossAt: { x: 42, y: 22, s: 0.5 }, ear: { x: 84, y: 24 },
    layers: [
      { d: rr(10, 34, 42, 17, 8.5), tone: 'body' },
      { d: rr(4, 50, 46, 17, 8.5), tone: 'body' },
      { d: rr(8, 66, 44, 17, 8.5), tone: 'body' },
      { d: circ(64, 50, 33), tone: 'body' },
    ],
    eyes: { x: 66, y: 42, spacing: 15, ...EYES_SM },
    top: { x: 64, y: 17 },
  },
  {
    id: 'jar', name: 'Jar',
    glossAt: { x: 12, y: 25, s: 0.55 }, ear: { x: 80, y: 12 },
    layers: [
      { d: rr(20, 6, 60, 22, 7), tone: 'body', transform: 'rotate(4 50 17)' },
      { d: rr(8, 22, 84, 74, 12), tone: 'body' },
    ],
    eyes: { x: 50, y: 44, spacing: 17, ...EYES_SM },
    top: { x: 50, y: 6 },
    tilt: 3,
  },
  {
    id: 'pot', name: 'Pot',
    glossAt: { x: 13, y: 33, s: 0.55 }, ear: { x: 76, y: 22 },
    layers: [
      { d: circ(50, 12, 8), tone: 'body' },
      { d: rr(22, 16, 56, 24, 10), tone: 'body' },
      { d: rounded([20, 20, 32, 32], 8, 30, 92, 97), tone: 'body' },
    ],
    eyes: { x: 52, y: 58, spacing: 17, ...EYES_SM },
    top: { x: 50, y: 4 },
  },
  {
    id: 'pie', name: 'Pie',
    glossAt: { x: 14, y: 28, s: 0.55 }, ear: { x: 80, y: 22 },
    layers: [
      { d: 'M44,58 L44,18 A40,40 0 1 0 84,58 Z', tone: 'body' },
      { d: 'M48.5,53.5 L88.5,53.5 A40,40 0 0 0 48.5,13.5 Z', tone: 'body' },
    ],
    eyes: { x: 40, y: 62, spacing: 15, ...EYES_SM },
    top: { x: 30, y: 22 },
  },
  {
    id: 'bag', name: 'Money bag',
    glossAt: { x: 20, y: 50, s: 0.5 }, ear: { x: 68, y: 14 },
    layers: [
      { d: 'M28,22 C24,14 30,6 37,9 C41,3 48,3 50,8 C53,3 60,3 63,9 C70,6 76,14 72,22 C68,28 62,31 58,33 H42 C38,31 32,28 28,22 Z', tone: 'body' },
      { d: rr(39, 26, 22, 18, 6), tone: 'body' },
      { d: 'M36,40 H64 C82,48 93,64 90,79 C88,90 79,96 67,96 H33 C21,96 12,90 10,79 C7,64 18,48 36,40 Z', tone: 'body' },
    ],
    eyes: { x: 52, y: 66, spacing: 17, ...EYES_SM },
    top: { x: 50, y: 6 },
  },
  {
    id: 'cash', name: 'Cash',
    glossAt: { x: 7, y: 37, s: 0.5 }, ear: { x: 90, y: 18 },
    layers: [
      { d: rr(30, 14, 66, 50, 7), tone: 'body', transform: 'rotate(-3 63 39)' },
      { d: rr(4, 34, 72, 52, 7), tone: 'body', transform: 'rotate(-4 40 60)' },
    ],
    eyes: { x: 46, y: 56, spacing: 16, ...EYES_SM },
    top: { x: 62, y: 14 },
  },
  {
    id: 'receipt', name: 'Receipt',
    glossAt: { x: 15, y: 8, s: 0.55 }, ear: { x: 86, y: 10 },
    layers: [{
      d: 'M18,4 L84,8 Q90,8.5 90,14 L90,84 Q90,88 87,91 L82,96 Q80,98 78,96 L71,87 L63,96 Q61,98 59,96 L52,87 L44,96 Q42,98 40,96 L33,87 L25,95 Q23,97 21,95 L12,85 L12,10 Q12,3.6 18,4 Z',
      tone: 'body',
    }],
    eyes: { x: 54, y: 34, spacing: 17, ...EYES_SM },
    top: { x: 52, y: 5 },
    tilt: -4,
  },
  {
    // Traced from the user's Figma drawing (Moniwise file, Section 1): a soft trapezoid, narrower at the top,
    // with a curved gloss stroke at the top-left. Glasses, blush and colour come in as shape defaults.
    id: 'nerd', name: 'Nerd',
    glossAt: { x: 9.88, y: 3.09, s: 0.6173 }, ear: { x: 90, y: 10 },
    layers: [
      { d: 'M10.5867 43.7208C12.445 22.9591 13.3742 12.5782 20.2514 6.28912C27.1285 0 37.5509 0 58.3956 0H105.061C126.143 0 136.685 0 143.585 6.38874C150.486 12.7775 151.297 23.2874 152.919 44.3073L158.011 110.307C159.879 134.509 160.812 146.609 153.688 154.305C146.564 162 134.427 162 110.154 162H52.4882C27.9424 162 15.6695 162 8.53322 154.196C1.39693 146.393 2.49106 134.169 4.67931 109.721L10.5867 43.7208Z', tone: 'body', transform: 'scale(0.6173)' },
    ],
    eyes: { x: 75.31, y: 30.56, spacing: 20.37, w: 8.02, h: 12.96 },
    glassesAt: { x: 75.06, y: 33.64, s: 0.6173 },
    top: { x: 50, y: 1 },
    defaults: { color: '#B285F9', eyewear: 'nerd', cheeks: true, gloss: true },
  },
  {
    id: 'mochi', name: 'Mochi',
    glossAt: { x: 9, y: 6, s: 0.6 }, ear: { x: 86, y: 14 },
    layers: [{ d: rounded([36, 36, 48, 48]), tone: 'body' }],
    eyes: { x: 54, y: 46, spacing: 18, w: 7.6, h: 22 },
    top: { x: 50, y: 2 },
  },
  {
    id: 'drop', name: 'Drop',
    glossAt: { x: 12, y: 10, s: 0.6 }, ear: { x: 88, y: 14 },
    layers: [{ d: rounded([48, 48, 48, 8]), tone: 'body' }],
    eyes: { x: 54, y: 46, spacing: 18, w: 7.6, h: 22 },
    top: { x: 50, y: 2 },
  },
  {
    id: 'bun', name: 'Bun',
    glossAt: { x: 12, y: 10, s: 0.6 }, ear: { x: 88, y: 14 },
    layers: [{ d: rounded([48, 48, 18, 18]), tone: 'body' }],
    eyes: { x: 54, y: 50, spacing: 18, w: 7.6, h: 22 },
    top: { x: 50, y: 2 },
  },
];

/** Ids from earlier versions of the studio. */
export const SHAPE_ALIASES = { card: 'cash' };

export const COLORS = [
  '#FF2D55', '#EC4899', '#E040FB', '#A855F7', '#6346FF',
  '#0A84FF', '#06A6E8', '#00B4FF', '#00B8C4', '#00B67A',
  '#00C746', '#6BCB00', '#F5B100', '#FF9500', '#FF6A00',
  '#D4B04E', '#CC8A4C', '#002E62', '#1A1A1A',
];

export const LAYOUTS = {
  peek: { label: 'Peek', box: { x: -12.4, y: 25.4, w: 95.55, h: 83.05 }, disc: true },
  center: { label: 'Centered', box: { x: 15, y: 18, w: 70, h: 70 }, disc: true },
  bare: { label: 'No disc', box: { x: 8, y: 8, w: 84, h: 84 }, disc: false },
};

export const ACCESSORIES = {
  none: { label: 'None' },
  partyhat: {
    label: 'Party hat',
    svg: (c) => `<path d="M-10,0 L0,-25 L10,0 Z" fill="${c.accent}"/><path d="M-6,-10 L6,-6 M-3.5,-17 L3.5,-14.5" stroke="#fff" stroke-opacity=".55" stroke-width="2.2" stroke-linecap="round"/><circle cx="0" cy="-26" r="3.6" fill="#fff"/>`,
  },
  crown: {
    label: 'Crown',
    svg: () => `<path d="M-13,0 L-14,-15 L-6.5,-8 L0,-18 L6.5,-8 L14,-15 L13,0 Z" fill="#F5B100" stroke="#E09A00" stroke-width="1" stroke-linejoin="round"/><circle cx="0" cy="-5" r="2.2" fill="#FF2D55"/>`,
  },
  sprout: {
    label: 'Sprout',
    svg: () => `<path d="M0,1 C0,-6 -1,-10 0,-14" stroke="#00A36C" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M0,-12 C-3,-20 -12,-21 -15,-16 C-11,-11 -4,-10 0,-12 Z" fill="#00B67A"/><path d="M0,-14 C3,-23 12,-24 15,-19 C11,-13 4,-12 0,-14 Z" fill="#00C746"/>`,
  },
  cap: {
    label: 'Cap',
    svg: (c) => `<path d="M-15,0 C-15,-12 -8,-17 0,-17 C8,-17 15,-12 15,0 Z" fill="${c.accent}"/><path d="M8,-2 L25,-2 Q27,0 25,2 L8,2 Z" fill="${c.accent}"/><circle cx="0" cy="-17" r="2" fill="${c.shade}"/>`,
  },
  pencil: { label: 'Pencil', behind: true },
  bow: {
    label: 'Bow',
    svg: () => `<path d="M0,-6 L-13,-14 Q-15,-6 -13,2 Z M0,-6 L13,-14 Q15,-6 13,2 Z" fill="#FF2D55" stroke-linejoin="round"/><circle cx="0" cy="-6" r="3.6" fill="#E0103C"/>`,
  },
};

export const EYEWEAR = {
  none: { label: 'None' },
  nerd: { label: 'Nerd' },
  square: { label: 'Square' },
  round: { label: 'Round' },
};

/* ───────────── colour helpers ───────────── */

function hexToRgb(h) {
  let s = h.replace('#', '');
  if (s.length === 3) s = s.split('').map((c) => c + c).join('');
  const n = parseInt(s, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function lerpHex(a, b, t) {
  try {
    const A = hexToRgb(a), B = hexToRgb(b);
    return `#${A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
  } catch {
    return t < 0.5 ? a : b;
  }
}
/** Apply the a→b difference to c: keeps a gradient's feel when the base colour changes with mood. */
function shiftLike(c, a, b) {
  try {
    const C = hexToRgb(c), A = hexToRgb(a), B = hexToRgb(b);
    return `#${C.map((v, i) => Math.min(255, Math.max(0, Math.round(v + B[i] - A[i]))).toString(16).padStart(2, '0')).join('')}`;
  } catch {
    return b;
  }
}
export function shadeOf(hex, k = 0.14) {
  try {
    const [r, g, b] = hexToRgb(hex).map((v) => Math.round(v * (1 - k)));
    return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
  } catch {
    return hex;
  }
}

/* ───────────── motion primitives ───────────── */

const TAU = Math.PI * 2;
const clamp01 = (x) => Math.min(1, Math.max(0, x));
function hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
function wave(t, period, phase = 0) { return Math.sin((TAU * t) / period + phase); }
function smoothstep(x) { const c = clamp01(x); return c * c * (3 - 2 * c); }
export const easeOut = (x) => 1 - (1 - clamp01(x)) ** 3;
function easeOutBack(x) { const c1 = 1.5, c3 = c1 + 1; const u = clamp01(x) - 1; return 1 + c3 * u ** 3 + c1 * u ** 2; }

/** 0 open → 1 shut. One blink per slot at a seeded offset; doubleChance of them blink twice 0.34s apart. */
function blinkAt(t, seed, slot, dur, doubleChance) {
  const k = Math.floor(t / slot);
  let b = 0;
  for (let s = k - 1; s <= k; s++) {
    const n = hash(s * 7.13 + seed);
    const start = s * slot + slot * 0.12 + slot * 0.69 * n;
    const offs = hash(s * 1.91 + seed) < doubleChance ? 2 : 1;
    for (let j = 0; j < offs; j++) {
      const u = (t - start - j * 0.34) / dur;
      if (u > 0 && u < 1) b = Math.max(b, Math.sin(Math.PI * u));
    }
  }
  return b;
}
function gazeTarget(slot, seed, axis, centred) {
  if (hash(slot * 3.7 + seed) < centred) return 0;
  return axis === 0 ? (2 * hash(slot * 5.1 + seed + 1) - 1) * 0.6 : (2 * hash(slot * 9.3 + seed + 2) - 1) * 0.35;
}
/** Snappy: quick glances that hold still. Smooth: the eyes glide most of the way to the next spot and keep drifting. */
function gazeAt(t, seed, axis, slot, centred, smooth = false) {
  const k = Math.floor(t / slot);
  const a = gazeTarget(k - 1, seed, axis, centred);
  const b = gazeTarget(k, seed, axis, centred);
  if (!smooth) return a + (b - a) * smoothstep((t - k * slot) / 0.16);
  const drift = (axis ? 0.05 : 0.08) * Math.sin(t * (axis ? 0.71 : 0.93) + seed * (axis + 1));
  return a + (b - a) * smoothstep((t - k * slot) / Math.max(0.3, slot * 0.7)) + drift;
}

/* ───────────── moods ───────────── */

const P = (key, label, min, max, step, def, unit = '') => ({ key, label, min, max, step, def, unit });

/** Rest pose shared by the calm moods. Units: x/lift in body-box %, roll in degrees. */
function rest(t, breath, amp, sway) {
  const b = wave(t, breath, -Math.PI / 2);
  return {
    x: 2.8 * sway * wave(t, 6.1),
    roll: 1.6 * sway * wave(t, 5.3, 2),
    lift: -0.45 * sway * (1 - Math.cos((TAU * t) / breath)),
    sx: 1 - 0.008 * b * amp,
    sy: 1 + 0.012 * b * amp,
  };
}

export const MOODS = {
  steady: {
    label: 'Steady', hint: 'Default idle: breathe, sway, look around, blink.',
    params: [P('breath', 'Breath period', 1.5, 8, 0.1, 3.4, 's'), P('amp', 'Breath depth', 0, 4, 0.05, 1, '×'), P('sway', 'Sway', 0, 3, 0.05, 1, '×')],
    pose: (t, p) => ({ ...rest(t, p.breath, p.amp, p.sway), look: 'open' }),
  },
  chill: {
    label: 'Chill', hint: 'Slower breathing, a relaxed lean and heavy lids.',
    params: [P('breath', 'Breath period', 2, 9, 0.1, 4.8, 's'), P('lean', 'Lean', -12, 12, 0.5, 4, '°'), P('lid', 'Lids', 0, 0.8, 0.01, 0.38), P('sway', 'Sway', 0, 3, 0.05, 0.6, '×')],
    pose: (t, p) => {
      const r = rest(t, p.breath, 1.4, p.sway);
      return { ...r, roll: r.roll + p.lean, lid: p.lid, gazeSlow: 1.8, look: 'open' };
    },
  },
  happy: {
    label: 'Happy', hint: 'Hops on the spot with ^ ^ eyes. Squash on landing.',
    params: [P('period', 'Hop period', 0.4, 2, 0.01, 0.92, 's'), P('height', 'Hop height', 0, 12, 0.1, 3.2), P('squash', 'Squash', 0, 0.3, 0.005, 0.09), P('roll', 'Rock', 0, 14, 0.1, 4.5, '°')],
    pose: (t, p) => {
      const u = (t % p.period) / p.period;
      const air = 4 * u * (1 - u);
      const land = clamp01(1 - Math.min(u, 1 - u) / 0.12);
      return {
        x: 4 * wave(t, p.period * 2, 0.6),
        roll: p.roll * wave(t, p.period * 2),
        lift: -p.height * air,
        sx: 1 + p.squash * 0.78 * land - 0.015 * air,
        sy: 1 - p.squash * land + 0.03 * air,
        look: 'happy',
      };
    },
  },
  thinking: {
    label: 'Thinking', hint: 'Tilts its head and looks up and away. Three dots tick.',
    params: [P('tilt', 'Tilt', -14, 14, 0.5, -5, '°'), P('lookX', 'Look across', -1, 1, 0.01, 0.55), P('lookY', 'Look up', -1, 1, 0.01, -0.8), P('squint', 'Squint', 0, 0.6, 0.01, 0.22), P('dots', 'Dot tick', 0.2, 1.2, 0.01, 0.42, 's')],
    pose: (t, p) => {
      const r = rest(t, 3.4, 1, 0.7);
      return { ...r, roll: p.tilt + 1.4 * wave(t, 4.1), gx: p.lookX + 0.3 * wave(t, 5.6) * 0.4, gy: p.lookY, lid: p.squint, look: 'open', marks: [{ kind: 'dots', tick: p.dots }] };
    },
  },
  sweaty: {
    label: 'Sweaty', hint: 'Nervous: quick shallow breaths, darting eyes, a sweat drop.',
    params: [P('breath', 'Breath period', 0.4, 3, 0.05, 1.1, 's'), P('amp', 'Breath depth', 0, 5, 0.05, 2.2, '×'), P('dart', 'Eye dart every', 0.25, 2, 0.01, 0.62, 's'), P('squint', 'Squint', 0, 0.5, 0.01, 0.12), P('drop', 'Drop every', 0.8, 4, 0.05, 1.8, 's')],
    pose: (t, p) => {
      const r = rest(t, p.breath, p.amp, 0.4);
      return { ...r, gazeEvery: p.dart, gazeRange: 1.3, lid: p.squint, look: 'open', marks: [{ kind: 'sweat', every: p.drop }] };
    },
  },
  dizzy: {
    label: 'Dizzy', hint: 'Wobbles in a slow circle with spiral eyes and orbiting stars.',
    params: [P('period', 'Wobble period', 0.8, 4, 0.05, 1.7, 's'), P('wobble', 'Wobble', 0, 14, 0.1, 6, '°'), P('drift', 'Drift', 0, 8, 0.1, 3), P('spin', 'Spiral spin', 0, 3, 0.05, 1, '×')],
    pose: (t, p) => ({
      x: p.drift * Math.cos((TAU * t) / p.period),
      roll: p.wobble * Math.sin((TAU * t) / p.period),
      lift: -0.8 * (1 + Math.sin((TAU * t) / p.period * 2)),
      sx: 1, sy: 1,
      look: 'spiral', spin: p.spin,
      marks: [{ kind: 'stars', period: p.period * 1.6 }],
    }),
  },
  asleep: {
    label: 'Asleep', hint: 'Deep slow breaths, drooping, closed eyes, rising z’s.',
    params: [P('breath', 'Breath period', 2, 9, 0.1, 4.6, 's'), P('depth', 'Breath depth', 0, 0.08, 0.001, 0.03), P('droop', 'Droop', -14, 14, 0.5, 7, '°'), P('z', 'Z every', 0.8, 4, 0.05, 1.6, 's')],
    pose: (t, p) => {
      const b = wave(t, p.breath, -Math.PI / 2);
      return {
        x: 0, roll: p.droop + 1.2 * b, lift: 1.5 - 0.6 * b,
        sx: 1 - p.depth * 0.6 * b, sy: 1 + p.depth * b,
        look: 'closed', blinkOff: true,
        marks: [{ kind: 'z', every: p.z }],
      };
    },
  },
  working: {
    label: 'Working', hint: 'Focused eyes looking down, writing on a clipboard. As drawn in Figma (Moniwise, node 2290:2178).',
    params: [P('line', 'Write a line in', 0.6, 4, 0.05, 1.6, 's'), P('scribble', 'Scribble speed', 0.12, 0.6, 0.01, 0.26, 's'), P('lean', 'Lean', -10, 10, 0.5, -2, '°'), P('bob', 'Bob', 0, 2, 0.05, 0.5)],
    pose: (t, p) => {
      const u = (t % p.line) / p.line; // 0→1 across one line, then back
      const back = u > 0.88 ? smoothstep((u - 0.88) / 0.12) : 0;
      const along = u * (1 - back);
      const r = rest(t, 3.4, 1, 0.35);
      return {
        ...r,
        roll: r.roll + p.lean,
        lift: r.lift + p.bob * 0.5 * (1 + Math.sin((TAU * t) / p.scribble)) * 0.4,
        gx: 0.28 + 0.35 * (along - 0.5),
        gy: 0.62,
        look: 'focus',
        props: { writing: { along, scribble: p.scribble } },
      };
    },
  },
  party: {
    label: 'Party', hint: 'Bounces on the beat, rocks side to side, confetti.',
    params: [P('beat', 'Beat', 0.3, 1.2, 0.01, 0.5, 's'), P('bounce', 'Bounce', 0, 8, 0.1, 2.6), P('roll', 'Rock', 0, 16, 0.1, 7, '°'), P('confetti', 'Confetti', 0, 24, 1, 12)],
    pose: (t, p) => {
      const ph = (t / p.beat) % 1;
      const hop = Math.sin(Math.PI * ph);
      const land = clamp01(1 - Math.min(ph, 1 - ph) / 0.14);
      return {
        x: 3 * Math.sin((Math.PI * t) / p.beat),
        roll: p.roll * Math.sin((Math.PI * t) / p.beat),
        lift: -p.bounce * hop,
        sx: 1 + 0.05 * land, sy: 1 - 0.06 * land + 0.02 * hop,
        look: 'happy', hat: true,
        marks: [{ kind: 'confetti', n: p.confetti }],
      };
    },
  },
};

/* ───────────── one-shot reactions ───────────── */

export const REACTIONS = {
  peek: { label: 'Peek in', dur: 0.75, hint: 'Entrance: slides up from the bottom-left corner.' },
  cheer: { label: 'Cheer', dur: 1.7, hint: 'Two hops with ^ ^ eyes, then back to the mood.' },
  surprise: { label: 'Surprise', dur: 0.9, hint: 'Pops up with wide eyes.' },
  wink: { label: 'Wink', dur: 0.7, hint: 'Closes one eye with a small tilt.' },
  nod: { label: 'Nod', dur: 0.9, hint: 'Two small dips: yes.' },
  look: { label: 'Look around', dur: 2.2, hint: 'Glances left, then right, then back.' },
};

/** Deltas added on top of the mood pose. u = 0..1 progress, s = strength. */
function reactionPose(id, u, s) {
  const env = Math.sin(Math.PI * clamp01(u)); // in and out
  switch (id) {
    case 'peek': {
      const k = easeOutBack(u);
      return { x: -35 * (1 - k), lift: 55 * (1 - k), roll: -14 * (1 - k), env: 0 };
    }
    case 'cheer': {
      const hopP = 0.8, t = u * 1.7;
      const q = (t % hopP) / hopP;
      const air = t < 1.6 ? 4 * q * (1 - q) : 0;
      const land = t < 1.6 ? clamp01(1 - Math.min(q, 1 - q) / 0.12) : 0;
      const e = smoothstep(u / 0.1) * (1 - smoothstep((u - 0.85) / 0.15));
      return { lift: -5 * s * air, sx: 0.07 * s * land, sy: -0.09 * s * land + 0.03 * air, roll: 4 * s * Math.sin(TAU * t / 1.6), happy: e, env: e };
    }
    case 'surprise': {
      const pop = Math.sin(Math.PI * clamp01(u / 0.45));
      const e = smoothstep(u / 0.12) * (1 - smoothstep((u - 0.7) / 0.3));
      return { lift: -6 * s * pop, sx: -0.05 * s * pop, sy: 0.08 * s * pop, eyeScale: 0.4 * s * e, env: e };
    }
    case 'wink': {
      const e = smoothstep(u / 0.2) * (1 - smoothstep((u - 0.75) / 0.25));
      return { roll: 3 * s * e, wink: e, env: e };
    }
    case 'nod': {
      const d = Math.max(0, Math.sin(TAU * 2 * u));
      return { lift: 2.2 * s * d, sy: -0.03 * s * d, gy: 0.5 * env, env };
    }
    case 'look': {
      const gx = u < 0.33 ? -smoothstep(u / 0.08) : u < 0.7 ? -1 + 2 * smoothstep((u - 0.33) / 0.08) : 1 - smoothstep((u - 0.7) / 0.1);
      return { gx: gx * 0.9, x: gx * 3 * s, env: smoothstep(u / 0.05) * (1 - smoothstep((u - 0.85) / 0.15)), gazeOverride: true };
    }
  }
  return { env: 0 };
}

/* ───────────── defaults ───────────── */

/** Suggested colour per mood when "Colour changes with mood" is on. Empty = the body colour. */
export const MOOD_COLORS = {
  steady: '', chill: '#00B67A', happy: '#F5B100', thinking: '#A855F7', working: '#0A84FF',
  sweaty: '#FF6A00', dizzy: '#00B8C4', asleep: '#6346FF', party: '#EC4899',
};

export function moodDefaults() {
  const out = {};
  for (const [id, m] of Object.entries(MOODS)) out[id] = Object.fromEntries(m.params.map((p) => [p.key, p.def]));
  return out;
}

export function defaultConfig(shapeId = 'coin') {
  const s = SHAPES.find((x) => x.id === shapeId) ?? SHAPES[0];
  return {
    version: 1,
    name: s.name,
    shape: s.id,
    customPath: '',
    color: '#F5B100',
    accent: '#FFCF7B',
    ink: '#343433',
    eyeColor: '#FFFFFF',
    eyes: { ...s.eyes },
    cheeks: false,
    blushColor: '#EB4799',
    blushStrength: 0.22,
    eyewear: 'none',
    glasses: '#001C33',
    glassesFit: { x: 0, y: 0, scale: 1, tilt: 0 },
    gloss: false,
    glossStrength: 0.14,
    fill: { type: 'solid', color2: '#FFD36B', angle: 135 },
    moodColors: { on: false, colors: { ...MOOD_COLORS } },
    mouth: 'none',
    accessory: 'none',
    accessoryOffset: { x: 0, y: 0, scale: 1 },
    shine: false,
    outline: true,
    layout: 'peek',
    box: { ...LAYOUTS.peek.box },
    disc: { fill: '#F2F2F2', hatch: '#E4E4E4', hatched: true, gradient: false, fill2: '#FFFFFF' },
    motion: {
      speed: 1,
      blinkEvery: 4.2,
      blinkDur: 0.19,
      doubleBlink: 0.2,
      gazeEvery: 1.9,
      gazeRange: 1,
      gazeCentred: 0.4,
      blend: 0.35,
      idleFeel: 'smooth',
      transition: 'bring',
      reactionStrength: 1,
      moods: moodDefaults(),
    },
  };
}

export function shapeOf(cfg) {
  if (cfg.shape === 'custom') {
    return { id: 'custom', name: 'Custom', layers: [{ d: cfg.customPath || rounded([30, 30, 30, 30]), tone: 'body' }], eyes: cfg.eyes, top: { x: 50, y: 4 } };
  }
  return SHAPES.find((s) => s.id === cfg.shape) ?? SHAPES[0];
}

/* ───────────── frame computation ───────────── */

const NUM = ['x', 'roll', 'lift', 'sx', 'sy', 'lid'];

function moodPose(cfg, id, t) {
  const m = MOODS[id] ?? MOODS.steady;
  const p = { ...Object.fromEntries(m.params.map((q) => [q.key, q.def])), ...(cfg.motion.moods?.[id] ?? {}) };
  const out = m.pose(t, p);
  return { x: 0, roll: 0, lift: 0, sx: 1, sy: 1, lid: 0, marks: [], ...out };
}

/**
 * clock: { t, mood, prev, since (seconds since the mood switched), reaction: {id, u} | null,
 *          pointer: {x, y} | null, reduced, seed }
 */
export function computeFrame(cfg, clock) {
  const M = cfg.motion;
  const reduced = !!clock.reduced;
  const t = reduced ? 0 : clock.t * M.speed + (clock.seed ?? 0) * 0.83;
  const seed = (clock.seed ?? 0) * 17.3 + 3.1;

  const cur = moodPose(cfg, clock.mood, t);
  let w = 1;
  let pose = cur;
  let prev = null;
  // Fade: one look dissolves into the next. Bring out: everything moves; the old look tucks away, then the new
  // one (and anything the mood carries, like the clipboard) comes out of the body with a small overshoot.
  const bring = M.transition === 'bring';
  let lin = 1;
  if (clock.prev && clock.prev !== clock.mood && M.blend > 0) {
    lin = clamp01((clock.since ?? 99) / (bring ? Math.max(M.blend, 0.55) : M.blend));
    w = bring ? smoothstep(lin) : easeOut(lin);
    if (lin < 1) {
      prev = moodPose(cfg, clock.prev, t);
      pose = { ...cur };
      for (const k of NUM) pose[k] = prev[k] + (cur[k] - prev[k]) * w;
    }
  }
  const smooth = (M.idleFeel ?? 'smooth') === 'smooth';
  if (smooth && !reduced) {
    // A slow, continuous float so the body is never fully still between breaths.
    pose = { ...pose, lift: pose.lift + 0.7 * Math.sin((TAU * t) / 3.9), roll: pose.roll + 0.5 * Math.sin((TAU * t) / 5.7 + 1), x: pose.x + 0.6 * Math.sin((TAU * t) / 7.3) };
  }
  if (reduced) Object.assign(pose, { x: 0, lift: 0, sx: 1, sy: 1, roll: Math.abs(pose.roll) > 3 ? pose.roll * 0.4 : 0 });

  // Gaze: wander (or mood/pointer override), in -1..1.
  const gEvery = (cur.gazeEvery ?? M.gazeEvery) * (cur.gazeSlow ?? 1);
  let gx = reduced ? 0 : gazeAt(t, seed, 0, gEvery, M.gazeCentred, smooth);
  let gy = reduced ? 0 : gazeAt(t, seed, 1, gEvery, M.gazeCentred, smooth);
  const gr = M.gazeRange * (cur.gazeRange ?? 1);
  gx *= gr; gy *= gr;
  if (cur.gx != null) { gx = cur.gx; gy = cur.gy; }
  if (prev && prev.gx != null && lin < 1) { gx = prev.gx + (gx - prev.gx) * w; gy = prev.gy + (gy - prev.gy) * w; }
  if (clock.pointer) { gx = clock.pointer.x; gy = clock.pointer.y; }

  let blink = reduced || cur.blinkOff ? 0 : blinkAt(t, seed, M.blinkEvery, M.blinkDur, M.doubleBlink);

  // One-shot reaction on top.
  let happy = 0, eyeScale = 0, wink = 0;
  if (clock.reaction && clock.reaction.u >= 0 && clock.reaction.u <= 1) {
    const r = reactionPose(clock.reaction.id, clock.reaction.u, M.reactionStrength);
    if (!reduced || clock.reaction.id === 'wink') {
      pose = { ...pose, x: pose.x + (r.x ?? 0), lift: pose.lift + (r.lift ?? 0), roll: pose.roll + (r.roll ?? 0), sx: pose.sx + (r.sx ?? 0), sy: pose.sy + (r.sy ?? 0) };
    }
    happy = r.happy ?? 0;
    eyeScale = r.eyeScale ?? 0;
    wink = r.wink ?? 0;
    if (r.gazeOverride) { gx = gx + (r.gx - gx) * r.env; gy = gy * (1 - r.env); }
    else if (r.gy != null) gy += r.gy;
    if (happy > 0.5 || eyeScale > 0.05) blink = 0;
  }

  // Colour with mood (optional, per avatar): blends with the same easing as the pose.
  const mc = cfg.moodColors;
  const colorFor = (id) => (mc?.on && mc.colors?.[id]) || cfg.color;
  let color = colorFor(clock.mood);
  if (prev && lin < 1) color = lerpHex(colorFor(clock.prev), color, w);
  const color2 = cfg.fill?.type && cfg.fill.type !== 'solid' ? shiftLike(color, cfg.color, cfg.fill.color2) : null;

  // Bring out: what leaves tucks away first (ease in), what arrives comes out after it (overshoot).
  const pout = prev ? 1 - smoothstep(lin / 0.45) : 0;
  const pin = prev ? easeOutBack((lin - 0.35) / 0.65) : 1;
  // Props a mood brings in (pencil, clipboard) fade or come out with the switch.
  const props = {};
  for (const k of new Set([...Object.keys(cur.props ?? {}), ...Object.keys(prev?.props ?? {})])) {
    const inCur = !!cur.props?.[k], inPrev = !!prev?.props?.[k];
    props[k] = { spec: cur.props?.[k] ?? prev?.props?.[k], o: inCur ? (inPrev || !prev ? 1 : bring ? pin : w) : inPrev ? (bring ? pout : 1 - w) : 0 };
  }

  return {
    color, color2, props,
    pose, gx, gy, blink, happy, eyeScale, wink, t,
    look: cur.look, prevLook: prev?.look ?? cur.look, w, lin, bring: bring && !!prev, pin, pout,
    spin: cur.spin ?? 1,
    marks: cur.marks ?? [], prevMarks: prev?.marks ?? [],
    hat: cur.hat || (prev?.hat && lin < 1),
    hatOpacity: cur.hat ? (prev?.hat ? 1 : bring ? pin : w) : prev?.hat ? (bring ? pout : 1 - w) : 0,
    reduced,
  };
}

/* ───────────── SVG rendering ───────────── */

/* The Nerd glasses exactly as drawn in Figma (Moniwise, node 2290:2171), in the 162-unit frame. */
const NERD_GLASSES = {
  left: 'M70.0057 47.4896C70.2393 40.168 70.3562 36.5073 72.6829 34.2536C75.0096 32 78.6722 32 85.9975 32H105C112.542 32 116.314 32 118.657 34.3431C121 36.6863 121 40.4575 121 48V63C121 70.5425 121 74.3137 118.657 76.6569C116.314 79 112.542 79 105 79H85.5188C77.7534 79 73.8707 79 71.513 76.5659C69.1554 74.1318 69.2792 70.2511 69.5269 62.4896L70.0057 47.4896Z',
  right: 'M124 46C124 38.4575 124 34.6863 126.343 32.3431C128.686 30 132.458 30 140 30H154.304C161.28 30 164.768 30 167.064 32.1082C169.359 34.2164 169.655 37.692 170.246 44.6432L171.523 59.6432C172.214 67.7633 172.559 71.8234 170.182 74.4117C167.805 77 163.73 77 155.58 77H140C132.458 77 128.686 77 126.343 74.6569C124 72.3137 124 68.5425 124 61V46Z',
  bridge: { x: 115, y: 52, w: 17, h: 8 },
  glints: [
    { x: 73.5916, y: 35, w: 4, h: 9, rx: 2, rot: 10.1857 },
    { x: 128, y: 62, w: 4, h: 9, rx: 2, rot: 0 },
  ],
  centres: [95.3, 147.9], // lens centres (x); the pair sits on the eye centres
  cy: 54.5,
  stroke: 8, lensW: 51, lensH: 47,
};
/* The glow ("Vector 1" in the same frame): a soft highlight stroke at the top-left. */
const GLOSS_PATH = 'M43.9038 5.16389C37.1868 6.27976 24.5392 10.2998 20 19L16.4484 27.8789C16.1569 28.6077 16.1025 29.4099 16.2929 30.1714L16.5215 31.0859C16.8027 32.2108 17.8134 33 18.973 33C20.1573 33 21.1828 32.1774 21.4397 31.0212L22.6825 25.4288C22.893 24.4817 23.2448 23.5716 23.7262 22.7292L24.5342 21.3152C26.1544 18.4798 28.4309 16.0741 31.1727 14.3L31.8231 13.8792C34.2536 12.3065 36.9527 11.1942 39.7856 10.5978L44.7212 9.55869C44.9063 9.51972 45.0856 9.45718 45.2548 9.3726C46.6053 8.69733 46.8974 6.89742 45.8297 5.82973L45.7866 5.78664C45.2907 5.29072 44.5956 5.04896 43.9038 5.16389Z';

/** A pencil along +x, centred on 0,0, about 34 units long: eraser, ferrule, yellow body, wood, graphite. */
function pencilSvg() {
  return (
    '<rect x="-17" y="-3" width="4.5" height="6" rx="1.6" fill="#FF8FB1"/>' +
    '<rect x="-13" y="-3.1" width="3.4" height="6.2" fill="#C9C9C9"/>' +
    '<rect x="-9.8" y="-3" width="20" height="6" fill="#F5B100"/>' +
    '<rect x="-9.8" y="-0.5" width="20" height="1" fill="#E09A00"/>' +
    '<path d="M10.2,-3 L16.4,0 L10.2,3 Z" fill="#F2D2A5"/>' +
    '<path d="M14.3,-1 L16.8,0 L14.3,1 Z" fill="#343433"/>'
  );
}

/* Working props as drawn in Figma (Moniwise, node 2290:2178), in the 162-unit frame. The clipboard is turned
   in 3D there (rotateX -18°, rotateY 52°, rotateZ 12°, no perspective); flattened, that is one 2D matrix. */
const WRITING = {
  board: 'matrix(0.6022 -0.0405 -0.1280 0.9809 140.436 90.985)',
  boardCentre: [167, 131],
  pencil: [
    { d: 'M50.5 36C49.5 35.8333 39.3 30.7 6.5 11.5L0 0L13 1.5L55.5 23.5C55.5 23.5 62.5 27 58 33.5C53.5 40 50.5 36 50.5 36Z', fill: '#FF9845' },
    { d: 'M12.9099 1.50038L55.5001 23.5002L54 26.5L11.0002 4.00011L12.9099 1.50038Z', fill: '#FFC107' },
    { d: 'M8.90972 8.95894L51.4999 30.9588L48.5 35L28.0001 24.0001L6.99999 11.5L8.90972 8.95894Z', fill: '#FFC107' },
  ],
};
/** Focused eye (Figma 2291:2197 / 2291:2198): a 23×10.6 pill with a slightly sloped top. */
const FOCUS_EYE = [
  'M0 5.32107C0 2.2462 2.59876 -0.1886 5.66712 0.0115098L18.4145 0.842859C20.9939 1.01108 23 3.1523 23 5.73719C23 8.44599 20.8041 10.6419 18.0953 10.6419H5.32084C2.38222 10.6419 0 8.25969 0 5.32107Z',
  'M0 5.73719C0 3.1523 2.00612 1.01108 4.58553 0.842859L17.3329 0.0115098C20.4012 -0.1886 23 2.2462 23 5.32107C23 8.25969 20.6178 10.6419 17.6792 10.6419H4.90473C2.19592 10.6419 0 8.44599 0 5.73719Z',
];

/** The Working pencil: your Figma outline, painted like the ear pencil (wood tip, graphite, yellow body,
 *  metal band, pink eraser). Bands are drawn along the pencil's own axis and clipped to the outline. */
function writingPencilSvg(uid) {
  const outline = WRITING.pencil[0].d;
  const along = 'matrix(0.888 0.46 -0.46 0.888 0 0)'; // u runs from the tip to the eraser, v across
  return (
    `<defs><clipPath id="wp-${uid}"><path d="${outline}"/></clipPath></defs>` +
    `<g clip-path="url(#wp-${uid})">` +
    `<path d="${outline}" fill="#F5B100"/>` +
    `<path d="${WRITING.pencil[1].d}" fill="#FFCF4D"/>` + // light facet (your top stripe)
    `<path d="${WRITING.pencil[2].d}" fill="#E09A00"/>` + // shaded facet (your lower stripe)
    `<g transform="${along}">` +
    '<rect x="49" y="-12" width="7.5" height="26" fill="#C9C9C9"/>' +
    '<rect x="51.6" y="-12" width="1.1" height="26" fill="#AFAFAF"/>' +
    '<rect x="53.9" y="-12" width="1.1" height="26" fill="#AFAFAF"/>' +
    '<rect x="56.5" y="-12" width="16" height="26" fill="#FF8FB1"/>' +
    '</g></g>' +
    '<path d="M0 0L13 1.5L6.5 11.5Z" fill="#F2D2A5"/>' + // sharpened wood
    '<path d="M0 0L4.4 0.5L2.2 3.9Z" fill="#343433"/>' // graphite point
  );
}

function writingSvg(spec, t, still, uid = 'w') {
  const along = still ? 0.5 : spec.along;
  const sway = still ? 0 : 1.2 * Math.sin((TAU * t) / 2.6);
  const scrib = still ? 0 : 0.9 * Math.sin((TAU * t) / spec.scribble);
  const [bx, by] = WRITING.boardCentre;
  const board =
    `<g transform="rotate(${f(sway)} ${bx} ${by})"><g transform="${WRITING.board}">` +
    '<rect x="10.35" y="5" width="87" height="61" fill="#FFFFFF"/>' +
    '<rect x="0" y="5.99" width="107" height="80" rx="8" fill="#896E32"/>' +
    '<rect x="43.35" y="0" width="30" height="14" rx="3" fill="#C7DAEA"/>' +
    '</g></g>';
  const dx = 7 * (along - 0.5), dy = -2.4 * (along - 0.5) + scrib;
  const pencil =
    `<g transform="translate(${f(103.53 + dx)} ${f(108.61 + dy)}) rotate(-174.02) translate(-29.754 -18.609)">` +
    writingPencilSvg(uid) +
    '</g>';
  return board + pencil;
}

const f = (n) => (Math.round(n * 100) / 100).toString();
/** Finer rounding for motion: scales/rotations of ~1% must not snap to 0.01 steps (that made breathing judder). */
const f4 = (n) => (Math.round(n * 10000) / 10000).toString();
/** Wrap inner SVG so it appears by `o`: fading, or (bring out) growing from the point (ox, oy) with no fade. */
function appear(inner, o, bring, ox, oy, sy = false) {
  if (o <= 0.001) return '';
  if (bring) return o > 0.999 && o < 1.001 ? inner : `<g transform="translate(${f(ox)} ${f(oy)}) scale(${sy ? `1 ${f4(o)}` : f4(o)}) translate(${f(-ox)} ${f(-oy)})">${inner}</g>`;
  return o < 0.999 ? `<g opacity="${f(o)}">${inner}</g>` : inner;
}

function eyeSvg(look, cx, cy, ew, eh, f0, color, opacity, side) {
  if (opacity <= 0.001) return '';
  const o = opacity < 0.999 ? ` opacity="${f(opacity)}"` : '';
  if (look === 'happy') {
    const sw = ew * 0.7, aw = ew * 1.45, ah = ew * 0.95;
    const y0 = cy - eh * 0.1;
    return `<path d="M${f(cx - aw / 2)},${f(y0 + ah / 2)} Q${f(cx)},${f(y0 - ah)} ${f(cx + aw / 2)},${f(y0 + ah / 2)}" stroke="${color}" stroke-width="${f(sw)}" stroke-linecap="round" fill="none"${o}/>`;
  }
  if (look === 'focus') {
    const w = ew * 1.77, h = Math.max(ew * 0.3, eh * 0.507 * (1 - 0.85 * f0.blinkHere));
    return `<path d="${FOCUS_EYE[side ? 1 : 0]}" fill="${color}" transform="translate(${f(cx - w / 2)} ${f(cy - h / 2)}) scale(${f(w / 23)} ${f(h / 10.6419)})"${o}/>`;
  }
  if (look === 'closed') {
    const sw = ew * 0.6, aw = ew * 1.5, ah = ew * 0.7;
    const y0 = cy + eh * 0.12;
    return `<path d="M${f(cx - aw / 2)},${f(y0 - ah / 2)} Q${f(cx)},${f(y0 + ah)} ${f(cx + aw / 2)},${f(y0 - ah / 2)}" stroke="${color}" stroke-width="${f(sw)}" stroke-linecap="round" fill="none"${o}/>`;
  }
  if (look === 'spiral') {
    const r = Math.max(ew, eh * 0.45) * 0.95 * (f0.spiralK ?? 1);
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * TAU * 2.2 + f0.spinA * (side ? 1 : -1);
      const rr = (r * i) / 40;
      pts.push(`${f(cx + Math.cos(a) * rr)},${f(cy + Math.sin(a) * rr)}`);
    }
    return `<path d="M${pts.join(' L')}" stroke="${color}" stroke-width="${f(ew * 0.42)}" stroke-linecap="round" stroke-linejoin="round" fill="none"${o}/>`;
  }
  // open pill with lids + blink
  const lid = clamp01(f0.lid);
  const scale = 1 + f0.eyeScale;
  const w = ew * scale;
  const hFull = eh * scale;
  const h = Math.max(ew * 0.32, hFull * (1 - lid) * (1 - f0.blinkHere));
  const y = cy + (hFull * lid) / 2;
  return `<rect x="${f(cx - w / 2)}" y="${f(y - h / 2)}" width="${f(w)}" height="${f(h)}" rx="${f(Math.min(w, h) / 2)}" fill="${color}"${o}/>`;
}

function marksSvg(marks, fr, anchor, opacity, cfg) {
  if (!marks.length || opacity <= 0.001) return '';
  const t = fr.t;
  const still = fr.reduced;
  const out = [];
  const { x: ax, y: ay } = anchor;
  const ink = '#9C9C98';
  for (const m of marks) {
    if (m.kind === 'dots') {
      for (let i = 0; i < 3; i++) {
        const on = still ? 1 : ((t / m.tick) % 4) > i ? 1 : 0.25;
        out.push(`<circle cx="${f(ax + 3 + i * 5.2)}" cy="${f(ay - 4 - i * 1.4)}" r="1.9" fill="${ink}" opacity="${on}"/>`);
      }
    } else if (m.kind === 'sweat') {
      const u = still ? 0.3 : (t % m.every) / m.every;
      const y = ay + 2 + u * 12;
      const op = Math.sin(Math.PI * clamp01(u * 1.15));
      out.push(`<path d="M${f(ax + 4)},${f(y - 5)} C${f(ax + 7)},${f(y - 1)} ${f(ax + 7.4)},${f(y + 1.6)} ${f(ax + 4)},${f(y + 2)} C${f(ax + 0.6)},${f(y + 1.6)} ${f(ax + 1)},${f(y - 1)} ${f(ax + 4)},${f(y - 5)} Z" fill="#7DC4FF" opacity="${f(op)}"/>`);
    } else if (m.kind === 'stars') {
      const cx = ax - 8, cy = ay - 6;
      for (let i = 0; i < 3; i++) {
        const a = (still ? 0 : (TAU * t) / m.period) + (i * TAU) / 3;
        const x = cx + Math.cos(a) * 11, y = cy + Math.sin(a) * 3.2;
        const s = 1.5 + 0.6 * (Math.sin(a) + 1);
        out.push(`<path d="M${f(x)},${f(y - s * 1.6)} L${f(x + s * 0.5)},${f(y - s * 0.5)} L${f(x + s * 1.6)},${f(y)} L${f(x + s * 0.5)},${f(y + s * 0.5)} L${f(x)},${f(y + s * 1.6)} L${f(x - s * 0.5)},${f(y + s * 0.5)} L${f(x - s * 1.6)},${f(y)} L${f(x - s * 0.5)},${f(y - s * 0.5)} Z" fill="#F5B100"/>`);
      }
    } else if (m.kind === 'z') {
      for (let i = 0; i < 3; i++) {
        const u = still ? 0.35 + i * 0.2 : ((t / m.every + i / 3) % 1);
        const s = 2.2 + u * 2.6;
        const x = ax + 2 + u * 8 + Math.sin(u * 5) * 1.2, y = ay - 2 - u * 16;
        const op = Math.sin(Math.PI * u);
        out.push(`<path d="M${f(x)},${f(y)} h${f(s)} l${f(-s)},${f(s)} h${f(s)}" stroke="${ink}" stroke-width="${f(0.9 + s * 0.12)}" stroke-linecap="round" stroke-linejoin="round" fill="none" opacity="${f(op)}"/>`);
      }
    } else if (m.kind === 'confetti') {
      const cols = ['#FF2D55', '#0A84FF', '#F5B100', '#00B67A', '#A855F7'];
      for (let i = 0; i < m.n; i++) {
        const sp = 1.6 + hash(i * 3.3) * 1.4;
        const u = still ? hash(i * 9.1) : ((t / sp + hash(i * 1.7)) % 1);
        const x = 6 + hash(i * 5.9) * 88 + Math.sin(u * 6 + i) * 3;
        const y = -6 + u * 110;
        const r = u * 720 * (hash(i) > 0.5 ? 1 : -1);
        out.push(`<rect x="${f(x - 1.4)}" y="${f(y - 0.8)}" width="2.8" height="1.6" rx="0.4" fill="${cols[i % cols.length]}" transform="rotate(${f(r)} ${f(x)} ${f(y)})"/>`);
      }
    }
  }
  const o = opacity < 0.999 ? ` opacity="${f(opacity)}"` : '';
  const k = anchor.k ?? 1;
  const tr = k !== 1 ? ` transform="translate(${f(ax)} ${f(ay)}) scale(${f(k)}) translate(${f(-ax)} ${f(-ay)})"` : '';
  return `<g${o}${tr}>${out.join('')}</g>`;
}

/**
 * Render one frame to an SVG string. opts: { size (px, optional), uid (unique id suffix), background (css colour|null) }
 */
export function renderSVG(cfg, fr, opts = {}) {
  const uid = opts.uid ?? 'a';
  const shape = shapeOf(cfg);
  const lay = LAYOUTS[cfg.layout] ?? LAYOUTS.peek;
  const box = cfg.box ?? lay.box;
  const disc = lay.disc;
  const bodyColor = fr.color ?? cfg.color;
  const tones = { body: bodyColor, shade: shadeOf(bodyColor), accent: cfg.accent, ink: cfg.ink };
  const p = fr.pose;

  // Pose transform pivots on the body's bottom centre (in disc units).
  const pivX = box.x + box.w / 2;
  const pivY = box.y + box.h;
  const dx = (p.x / 100) * box.w;
  const dy = (p.lift / 100) * box.h;
  const poseT = `translate(${f4(pivX + dx)} ${f4(pivY + dy)}) rotate(${f4(p.roll)}) scale(${f4(p.sx)} ${f4(p.sy)}) translate(${f(-pivX)} ${f(-pivY)})`;
  const boxT = `translate(${f(box.x)} ${f(box.y)}) scale(${f(box.w / 100)} ${f(box.h / 100)})`;

  const tilt = shape.tilt ? ` transform="rotate(${shape.tilt} 50 50)"` : '';
  const part = (l, extra) => `<path d="${l.d}" fill="${l.tone === 'gloss' ? '#FFFFFF' : tones[l.tone] ?? bodyColor}"${l.tone === 'gloss' ? ' fill-opacity=".14"' : ''}${l.transform ? ` transform="${l.transform}"` : ''}${extra}/>`;
  // Hairline outline drawn as a wider stroke under the fills, so overlapping parts show only their outer edge.
  const outlinePass = cfg.outline ? shape.layers.filter((l) => l.tone !== 'gloss').map((l) => part(l, ` stroke="rgba(0,0,0,0.08)" stroke-width="1.2" vector-effect="non-scaling-stroke" stroke-linejoin="round"`)).join('') : '';
  const boxClip = shape.layers.filter((l) => l.tone === 'body').map((l) => `<path d="${l.d}"${l.transform ? ` transform="${l.transform}"` : ''}/>`).join('');
  const ga = shape.glossAt ?? { x: 12, y: 7, s: 0.6 };
  const glossSvg = cfg.gloss
    ? `<g clip-path="url(#bcb-${uid})"><path d="${GLOSS_PATH}" fill="#FFFFFF" fill-opacity="${f(cfg.glossStrength ?? 0.14)}" transform="translate(${f(ga.x - 16 * ga.s)} ${f(ga.y - 5 * ga.s)}) scale(${f(ga.s)})"/></g>`
    : '';
  const layers = `<g${tilt}>${outlinePass}${shape.layers.map((l) => part(l, '')).join('')}${glossSvg}</g>`;
  const bodyClip = shape.layers.filter((l) => l.tone === 'body').map((l) => `<path d="${l.d}" transform="${boxT}${shape.tilt ? ` rotate(${shape.tilt} 50 50)` : ''}${l.transform ? ' ' + l.transform : ''}"/>`).join('');
  // Gradient fill: one gradient across the whole body (not per part), painted over the solid parts.
  let gradDefs = '', gradFill = '';
  if (fr.color2 && cfg.fill?.type !== 'solid') {
    const c1 = bodyColor, c2 = fr.color2;
    if (cfg.fill.type === 'radial') {
      gradDefs = `<radialGradient id="bf-${uid}" gradientUnits="userSpaceOnUse" cx="${f(box.x + box.w * 0.32)}" cy="${f(box.y + box.h * 0.22)}" r="${f(Math.max(box.w, box.h) * 0.95)}"><stop offset="0" stop-color="${c2}"/><stop offset="1" stop-color="${c1}"/></radialGradient>`;
    } else {
      const a = ((cfg.fill.angle ?? 135) * Math.PI) / 180;
      const cxg = box.x + box.w / 2, cyg = box.y + box.h / 2;
      const L = (Math.abs(Math.cos(a)) * box.w + Math.abs(Math.sin(a)) * box.h) / 2;
      gradDefs = `<linearGradient id="bf-${uid}" gradientUnits="userSpaceOnUse" x1="${f(cxg - Math.cos(a) * L)}" y1="${f(cyg - Math.sin(a) * L)}" x2="${f(cxg + Math.cos(a) * L)}" y2="${f(cyg + Math.sin(a) * L)}"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>`;
    }
    gradFill = `<g clip-path="url(#bc-${uid})"><rect x="-60" y="-60" width="220" height="220" fill="url(#bf-${uid})"/></g>`;
  }
  const shine = cfg.shine ? `<g clip-path="url(#bc-${uid})"><rect x="22" y="-40" width="16" height="190" fill="#fff" opacity=".22" transform="rotate(35 50 50)"/></g>` : '';

  // Eyes in disc units (so they stay round when the box is stretched).
  const e = cfg.eyes;
  const ew = (e.w / 100) * box.w;
  let eh = (e.h / 100) * box.h;
  const ecx = box.x + (e.x / 100) * box.w;
  const ecy = box.y + (e.y / 100) * box.h;
  const half = ((e.spacing / 100) * box.w) / 2;
  // Glasses are their own object on the face (not tied to the eyes): placed per shape, nudged by glassesFit.
  // The eyes move freely underneath and can slide under the frame, as in the Figma drawing.
  const glasses = cfg.eyewear && cfg.eyewear !== 'none';
  const se = shape.eyes ?? e;
  const gAt = shape.glassesAt ?? { x: se.x, y: se.y + 3.1, s: (se.spacing * 1.595) / 52.6 };
  const fit = cfg.glassesFit ?? { x: 0, y: 0, scale: 1, tilt: 0 };
  const glassesT = `translate(${f(box.x + (gAt.x / 100) * box.w + fit.x)} ${f(box.y + (gAt.y / 100) * box.h + fit.y)}) rotate(${f(fit.tilt ?? 0)}) scale(${f(((gAt.s * box.w) / 100) * (fit.scale ?? 1))}) translate(-121.6 -54.5)`;
  const gx = fr.gx * box.w * 0.1;
  const gy = fr.gy * box.h * 0.12;
  const spinA = fr.reduced ? 0 : fr.t * TAU * 0.9 * fr.spin;
  const eyeParts = [];
  const focusW = (fr.look === 'focus' ? fr.w : 0) + (fr.prevLook === 'focus' && fr.look !== 'focus' ? 1 - fr.w : 0);
  const spread = 1 + 0.21 * focusW;
  for (const [side, ox] of [[0, -half * spread], [1, half * spread]]) {
    const cx = ecx + ox + (fr.look === 'spiral' ? 0 : gx);
    const cy = ecy + (fr.look === 'spiral' ? 0 : gy);
    const winkHere = side === 1 ? fr.wink : 0;
    const base = { lid: p.lid, blinkHere: fr.blink, eyeScale: fr.eyeScale, spinA };
    const hap = Math.max(fr.happy, 0);
    const lookW = (look, op) => {
      if (look === 'open') {
        const closedW = Math.max(winkHere, 0);
        return (
          eyeSvg('open', cx, cy, ew, eh, base, cfg.eyeColor, op * (1 - hap) * (1 - closedW), side) +
          eyeSvg('closed', cx, cy, ew, eh, base, cfg.eyeColor, op * closedW * (1 - hap), side) +
          eyeSvg('happy', cx - gx * 0.5, cy - gy * 0.5, ew, eh, base, cfg.eyeColor, op * hap, side)
        );
      }
      return eyeSvg(look, cx, cy, ew, eh, base, cfg.eyeColor, op * (look === 'happy' ? 1 : 1 - hap), side) + (look !== 'happy' ? eyeSvg('happy', cx, cy, ew, eh, base, cfg.eyeColor, op * hap, side) : '');
    };
    if (fr.look !== fr.prevLook && fr.lin < 1) {
      if (fr.bring) {
        // The old eyes squash shut, then the new ones open out (vertical scale about the eye centre).
        eyeParts.push(appear(lookW(fr.prevLook, 1), 1 - smoothstep(fr.lin / 0.45), true, cx, cy, true));
        eyeParts.push(appear(lookW(fr.look, 1), easeOutBack((fr.lin - 0.4) / 0.6), true, cx, cy, true));
      } else eyeParts.push(lookW(fr.prevLook, 1 - fr.w), lookW(fr.look, fr.w));
    }
    else eyeParts.push(lookW(fr.look, 1));
  }

  // Cheeks + mouth. Blush sits where the Figma drawing puts it when glasses are on, and is clipped to the body.
  let face = '';
  let blush = '';
  if (cfg.cheeks) {
    const bc = cfg.blushColor ?? '#EB4799', bo = f(cfg.blushStrength ?? 0.22);
    if (glasses) {
      blush = `<g transform="${glassesT}"><ellipse cx="67.5" cy="79" rx="13.5" ry="6" fill="${bc}" opacity="${bo}"/><ellipse cx="155.5" cy="79" rx="13.5" ry="6" fill="${bc}" opacity="${bo}"/></g>`;
    } else {
      for (const sg of [-1, 1]) blush += `<ellipse cx="${f(ecx + sg * half * 1.55)}" cy="${f(ecy + eh * 0.62)}" rx="${f(ew * 0.95)}" ry="${f(ew * 0.48)}" fill="${bc}" opacity="${bo}"/>`;
    }
    blush = `<g clip-path="url(#bc-${uid})"><g${shape.tilt ? ` transform="rotate(${shape.tilt} ${f(box.x + box.w / 2)} ${f(box.y + box.h / 2)})"` : ''}>${blush}</g></g>`;
  }
  if (cfg.mouth !== 'none') {
    const my = ecy + eh * 0.72, mw = half * 0.55;
    const mx = ecx + gx * 0.4;
    const happyish = fr.look === 'happy' || fr.happy > 0.5;
    if (cfg.mouth === 'smile' || happyish) face += `<path d="M${f(mx - mw)},${f(my)} Q${f(mx)},${f(my + mw * (happyish ? 1.2 : 0.8))} ${f(mx + mw)},${f(my)}" stroke="${cfg.eyeColor}" stroke-width="${f(ew * 0.42)}" stroke-linecap="round" fill="none"/>`;
    else if (cfg.mouth === 'o') face += `<ellipse cx="${f(mx)}" cy="${f(my + mw * 0.3)}" rx="${f(mw * 0.42)}" ry="${f(mw * (0.5 + fr.eyeScale))}" fill="${cfg.eyeColor}"/>`;
  }

  // Glasses frame over the eyes (inner stroke, like the Figma frame), a bridge, and a small glint on each rim.
  let specs = '';
  if (glasses) {
    const G = NERD_GLASSES, gcol = cfg.glasses ?? '#001C33';
    const glint = lerpHex(gcol, '#FFFFFF', 0.14);
    // Square and Round reuse the Nerd lens boxes; Nerd is the exact drawn pair.
    const lenses = cfg.eyewear === 'nerd' ? [G.left, G.right]
      : cfg.eyewear === 'round' ? [ell(95.25, 55.5, 25.75, 23.5), ell(148, 53.5, 24, 23.5)]
      : [rounded([12, 12, 12, 12], 69.5, 32, 121, 79), rounded([12, 12, 12, 12], 124, 30, 172, 77)];
    // Inner stroke, as in Figma: a double-width stroke clipped to the lens.
    specs =
      `<g transform="${glassesT}">` +
      `<defs><clipPath id="glL-${uid}"><path d="${lenses[0]}"/></clipPath><clipPath id="glR-${uid}"><path d="${lenses[1]}"/></clipPath></defs>` +
      `<path d="${lenses[0]}" fill="none" stroke="${gcol}" stroke-width="${G.stroke * 2}" clip-path="url(#glL-${uid})"/>` +
      `<path d="${lenses[1]}" fill="none" stroke="${gcol}" stroke-width="${G.stroke * 2}" clip-path="url(#glR-${uid})"/>` +
      `<rect x="${G.bridge.x}" y="${G.bridge.y}" width="${G.bridge.w}" height="${G.bridge.h}" fill="${gcol}"/>` +
      G.glints.map((g) => `<rect x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" rx="${g.rx}" fill="${glint}"${g.rot ? ` transform="rotate(${g.rot} ${g.x} ${g.y})"` : ''}/>`).join('') +
      `</g>`;
  }

  // Accessory sits on the body's top anchor and moves with the pose.
  let acc = '';
  const top = shape.top ?? { x: 50, y: 4 };
  const ax = box.x + (top.x / 100) * box.w + (cfg.accessoryOffset?.x ?? 0);
  const ay = box.y + (top.y / 100) * box.h + 1.5 + (cfg.accessoryOffset?.y ?? 0);
  const accS = (cfg.accessoryOffset?.scale ?? 1) * (box.w / 95);
  const accCtx = { accent: cfg.accent, shade: shadeOf(cfg.accent, 0.2) };
  if (cfg.accessory !== 'none' && ACCESSORIES[cfg.accessory]?.svg && !ACCESSORIES[cfg.accessory].behind) {
    acc = `<g transform="translate(${f(ax)} ${f(ay)}) scale(${f(accS)})">${ACCESSORIES[cfg.accessory].svg(accCtx)}</g>`;
  } else if (fr.hat && fr.hatOpacity > 0) {
    acc = appear(`<g transform="translate(${f(ax)} ${f(ay)}) scale(${f(accS)})">${ACCESSORIES.partyhat.svg(accCtx)}</g>`, fr.hatOpacity, fr.bring, ax, ay + 4);
  }

  // Pencil tucked behind the head at the ear: drawn before the body so the body hides its tip.
  const ear = shape.ear ?? { x: 86, y: 14 };
  const ex = box.x + (ear.x / 100) * box.w, ey = box.y + (ear.y / 100) * box.h;
  const pencilK = (box.w / 95) * (cfg.accessory === 'pencil' ? cfg.accessoryOffset?.scale ?? 1 : 1);
  const pencilO = cfg.accessory === 'pencil' ? 1 : fr.props?.pencil?.o ?? 0;
  const pencilAt = cfg.accessory === 'pencil' ? { x: ex + (cfg.accessoryOffset?.x ?? 0), y: ey + (cfg.accessoryOffset?.y ?? 0) } : { x: ex, y: ey };
  const pencil = appear(`<g transform="translate(${f(pencilAt.x)} ${f(pencilAt.y)}) rotate(122) scale(${f(pencilK)})">${pencilSvg()}</g>`, pencilO, fr.bring && cfg.accessory !== 'pencil', pencilAt.x, pencilAt.y);

  let board = '';
  const wr = fr.props?.writing;
  if (wr && wr.o > 0.001) {
    // Bring out: the board and pencil come out from the middle of the body.
    board = appear(`<g transform="${boxT} scale(${f(100 / 162)})">${writingSvg(wr.spec, fr.t, fr.reduced, uid)}</g>`, wr.o, fr.bring, box.x + box.w * 0.62, box.y + box.h * 0.62);
  }

  // Marks anchor: near the head, toward the open side of the disc.
  const anchor = { x: box.x + box.w * 0.8, y: box.y + box.h * 0.08, k: 1.45 * Math.min(1.4, box.w / 95) };
  const isConf = (m) => m.kind === 'confetti';
  const mk = (list, a, o) => (fr.bring ? appear(marksSvg(list, fr, a, 1, cfg), o, true, a.x, a.y + 6) : marksSvg(list, fr, a, o, cfg));
  const oIn = fr.bring ? fr.pin : fr.w, oOut = fr.bring ? fr.pout : 1 - fr.w;
  const marksBody = mk(fr.marks.filter((m) => !isConf(m)), anchor, oIn) + (fr.lin < 1 ? mk(fr.prevMarks.filter((m) => !isConf(m)), anchor, oOut) : '');
  const world = { ...anchor, k: 1 };
  const marksWorld = mk(fr.marks.filter(isConf), world, oIn) + (fr.lin < 1 ? mk(fr.prevMarks.filter(isConf), world, oOut) : '');

  const discDefs = disc
    ? `<clipPath id="dc-${uid}"><circle cx="50" cy="50" r="50"/></clipPath>` +
      (cfg.disc.hatched ? `<pattern id="hp-${uid}" width="8.475" height="8.475" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="8.475" stroke="${cfg.disc.hatch}" stroke-width="0.565"/></pattern>` : '')
    : '';
  const discGrad = disc && cfg.disc.gradient ? `<linearGradient id="dg-${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${cfg.disc.fill2 ?? '#FFFFFF'}"/><stop offset="1" stop-color="${cfg.disc.fill}"/></linearGradient>` : '';
  const discBg = disc ? `<circle cx="50" cy="50" r="50" fill="${discGrad ? `url(#dg-${uid})` : cfg.disc.fill}"/>${cfg.disc.hatched ? `<circle cx="50" cy="50" r="50" fill="url(#hp-${uid})"/>` : ''}` : '';
  const size = opts.size ? ` width="${opts.size}" height="${opts.size}"` : '';
  const bg = opts.background ? `<rect x="-10" y="-10" width="120" height="120" fill="${opts.background}"/>` : '';

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"${size} overflow="${disc ? 'hidden' : 'visible'}">` +
    `<defs>${discDefs}<clipPath id="bc-${uid}">${bodyClip}</clipPath><clipPath id="bcb-${uid}">${boxClip}</clipPath>${gradDefs}${discGrad}</defs>` +
    bg +
    `<g${disc ? ` clip-path="url(#dc-${uid})"` : ''}>${discBg}` +
    `<g transform="${poseT}">${pencil}<g transform="${boxT}">${layers}</g>${gradFill}${shine}${blush}<g${shape.tilt ? ` transform="rotate(${shape.tilt} ${f(box.x + box.w / 2)} ${f(box.y + box.h / 2)})"` : ''}>${face}${eyeParts.join('')}${specs}</g>${board}${acc}${marksBody}</g>` +
    `${marksWorld}</g></svg>`
  );
}
