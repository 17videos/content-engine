// Procedural, tileable, deterministic fabric textures for toy_cloth.js (no Math.random: seeded integer hash).
// Output: { data: Uint8Array RGBA, size } with R,G = normal x,y (0.5 = flat), B = albedo factor, A = roughness factor.

// Per-kind look. tile / macroTile = world units covered by one texture repeat (characters are ~1.8 units tall).
// normal / macroNormal = bump strength, albedo / macroAlbedo = +-colour variation, roughAmp = +-roughness variation.
export const FABRIC_SPECS = {
  cotton:  { sheen: 0.3, sheenRoughness: 0.7, sheenWhite: 0.1, tile: 0.16, macroTile: 0.9, roughness: 0.86, normal: 0.15, macroNormal: 0.4, albedo: 0.05, macroAlbedo: 0.07, roughAmp: 0.05 },
  denim:   { tile: 0.16, macroTile: 1.0, roughness: 0.90, normal: 0.26, macroNormal: 0.26, albedo: 0.30, macroAlbedo: 0.14, roughAmp: 0.06 },
  wool:    { sheen: 0.35, sheenRoughness: 0.7, sheenWhite: 0.1, tile: 0.14, macroTile: 1.0, roughness: 0.92, normal: 0.22, macroNormal: 0.24, albedo: 0.09, macroAlbedo: 0.06, roughAmp: 0.05 },
  twill:   { sheen: 0.2, sheenRoughness: 0.7, sheenWhite: 0.1, tile: 0.14, macroTile: 1.0, roughness: 0.84, normal: 0.16, macroNormal: 0.26, albedo: 0.05, macroAlbedo: 0.06, roughAmp: 0.05 },
  leather: { tile: 0.14, macroTile: 0.9, roughness: 0.55, normal: 0.12, macroNormal: 0.22, albedo: 0.05, macroAlbedo: 0.06, roughAmp: 0.18, macroRough: 0.12 },
  rubber:  { tile: 0.40, macroTile: 1.0, roughness: 0.62, normal: 0.08, macroNormal: 0.06, albedo: 0.03, macroAlbedo: 0.03, roughAmp: 0.08 },
  satin:   { tile: 0.20, macroTile: 1.4, roughness: 0.36, normal: 0.06, macroNormal: 0.22, albedo: 0.02, macroAlbedo: 0.04, roughAmp: 0.22, macroRough: 0.15 },
};

const N = 256;
function hash(i, j, s) {
  let h = Math.imul(i | 0, 0x27d4eb2d) ^ Math.imul(j | 0, 0x165667b1) ^ Math.imul(s | 0, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
const mod = (a, n) => ((a % n) + n) % n;
const sstep = t => t * t * (3 - 2 * t);
// tileable value noise: `cells` lattice cells across the N-pixel tile
function vnoise(x, y, cells, s, cy = cells) {
  const fx = x / N * cells, fy = y / N * cy, i = Math.floor(fx), j = Math.floor(fy), u = sstep(fx - i), v = sstep(fy - j);
  const a = hash(mod(i, cells), mod(j, cy), s), b = hash(mod(i + 1, cells), mod(j, cy), s);
  const c = hash(mod(i, cells), mod(j + 1, cy), s), d = hash(mod(i + 1, cells), mod(j + 1, cy), s);
  return (a + (b - a) * u) + ((c + (d - c) * u) - (a + (b - a) * u)) * v;
}
function fbm(x, y, cells, oct, s, cy = cells) { let v = 0, a = 0.5, t = 0; for (let o = 0; o < oct; o++) { v += a * vnoise(x, y, cells << o, s + o * 101, cy << o); t += a; a *= 0.5; } return v / t; }
// tileable worley: returns [F1, F2] in cell units
function worley(x, y, cells, s) {
  const fx = x / N * cells, fy = y / N * cells, i = Math.floor(fx), j = Math.floor(fy); let f1 = 9, f2 = 9;
  for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
    const ci = i + di, cj = j + dj, px = ci + 0.15 + 0.7 * hash(mod(ci, cells), mod(cj, cells), s), py = cj + 0.15 + 0.7 * hash(mod(ci, cells), mod(cj, cells), s + 7);
    const d = Math.hypot(fx - px, fy - py); if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
  }
  return [f1, f2];
}

// woven cloth: threads every p pixels; over(i,j) says whether the vertical (warp) thread is on top at cell (i,j)
function weave(p, over, o = {}) {
  const H = new Float32Array(N * N), A = new Float32Array(N * N), R = new Float32Array(N * N), cells = N / p;
  const jw = i => hash(mod(i, cells), 0, 11), jf = j => hash(0, mod(j, cells), 13);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = Math.floor(x / p), j = Math.floor(y / p), fx = x / p - i, fy = y / p - j, top = over(mod(i, cells), mod(j, cells));
    const across = top ? fx : fy, along = top ? fy : fx;
    const prof = Math.pow(Math.sin(Math.PI * across), 0.7) * (0.8 + 0.2 * Math.sin(Math.PI * along));
    const jit = top ? jw(i) : jf(j);
    // slubs: slow brightness drift along each thread
    const slub = top ? vnoise(i * 7.3, y, 8, 17 + (i % 64)) : vnoise(x, j * 7.3, 8, 29 + (j % 64));
    const k = y * N + x;
    H[k] = prof * (0.85 + 0.15 * jit);
    A[k] = (top ? (o.warpTone ?? 1) : (o.weftTone ?? 1)) * (1 + (jit - 0.5) * (o.jitter ?? 0.3) + (slub - 0.5) * (o.slub ?? 0.3)) * (0.82 + 0.18 * prof);
    R[k] = 0.5 + (0.5 - prof) * 0.6;
    if (o.fuzz) { const f = fbm(x, y, 64, 2, 41); H[k] = H[k] * (1 - o.fuzz) + f * o.fuzz; A[k] *= 1 + (f - 0.5) * o.fuzz * 0.6; }
  }
  return { H, A, R };
}

function pack(H, A, R, gain) {
  // B and A are normalised: mean -> 0.5 and the largest deviation -> 0 or 1, so the spec amps are the max +- change
  const norm = X => { let m = 0, d = 1e-6; for (let k = 0; k < N * N; k++) m += X[k]; m /= N * N; for (let k = 0; k < N * N; k++) d = Math.max(d, Math.abs(X[k] - m)); return v => 0.5 + (v - m) / d * 0.5; };
  const data = new Uint8Array(N * N * 4), nA = norm(A), nR = norm(R);
  const at = (x, y) => H[mod(y, N) * N + mod(x, N)];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const k = y * N + x, dx = (at(x + 1, y) - at(x - 1, y)) * gain, dy = (at(x, y + 1) - at(x, y - 1)) * gain;
    const c = v => Math.max(0, Math.min(255, Math.round(v * 255)));
    data[k * 4] = c(0.5 - Math.max(-1, Math.min(1, dx)) * 0.5);
    data[k * 4 + 1] = c(0.5 - Math.max(-1, Math.min(1, dy)) * 0.5);
    data[k * 4 + 2] = c(nA(A[k]));   // centred on 0.5 so the mean colour ~= passed colour
    data[k * 4 + 3] = c(nR(R[k]));
  }
  return { data, size: N };
}

// twill: continuous diagonal ridges (2 px right per 1 px up = the steep denim angle) broken into warp threads
function twillRidges(P, o) {
  const H = new Float32Array(N * N), A = new Float32Array(N * N), R = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const k = y * N + x, t = mod(x + 2 * y, P) / P, ridge = Math.pow(Math.sin(Math.PI * t), 1.5);
    const warp = Math.pow(Math.sin(Math.PI * mod(x, 4) / 4), 0.5);
    const streak = fbm(x, y, 64, 2, 21, 2) * 0.5 + fbm(x, y, 12, 2, 23, 3) * (o.slub ?? 0.5), fuzz = fbm(x, y, 32, 2, 33);
    H[k] = ridge * 0.75 + warp * 0.25 + (fuzz - 0.5) * (o.fuzz ?? 0.2);
    A[k] = 1 + (ridge - 0.5) * (o.ridgeTone ?? 0.3) + (streak - 0.5) * (o.streak ?? 0.3) + (fuzz - 0.5) * 0.2;
    R[k] = 0.5 - (ridge - 0.5) * 0.4 + (fuzz - 0.5) * 0.3;
  }
  return { H, A, R };
}

export function makeDetail(kind) {
  if (kind === 'denim') {        // 3/1 right-hand twill, indigo warp over white weft -> diagonal lines + vertical slubs
    const w = twillRidges(8, { ridgeTone: 0.6, streak: 1.0, slub: 1.0, fuzz: 0.15 });
    return pack(w.H, w.A, w.R, 1.4);
  }
  if (kind === 'twill') {        // 2/1 twill, same-colour yarns: soft fine diagonal
    const w = twillRidges(8, { ridgeTone: 0.3, streak: 0.25, slub: 0.2, fuzz: 0.2 });
    return pack(w.H, w.A, w.R, 1.2);
  }
  if (kind === 'wool') {         // fine 2/2 twill with fuzzy, heathered yarn
    const w = weave(8, (i, j) => mod(i - j, 4) < 2, { jitter: 0.2, slub: 0.35, fuzz: 0.45 });
    return pack(w.H, w.A, w.R, 1.2);
  }
  if (kind === 'leather' || kind === 'rubber') {
    const H = new Float32Array(N * N), A = new Float32Array(N * N), R = new Float32Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const k = y * N + x;
      if (kind === 'leather') {
        const [f1, f2] = worley(x, y, 18, 5), pebble = sstep(Math.min(1, (f2 - f1) * 2.2)), lo = fbm(x, y, 4, 3, 9);
        H[k] = pebble * 0.8 + lo * 0.4; A[k] = 0.85 + 0.15 * pebble + (lo - 0.5) * 0.2; R[k] = 0.5 - (pebble - 0.5) * 0.5;
      } else {
        const n = fbm(x, y, 16, 3, 3); H[k] = n; A[k] = 1 + (n - 0.5) * 0.2; R[k] = 0.5 + (n - 0.5) * 0.6;
      }
    }
    return pack(H, A, R, kind === 'leather' ? 3.0 : 2.0);
  }
  if (kind === 'satin') {        // long warp floats: very fine vertical striations, glossy floats / duller gaps
    const H = new Float32Array(N * N), A = new Float32Array(N * N), R = new Float32Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const k = y * N + x, s = 0.5 + 0.5 * Math.sin(2 * Math.PI * x / 4), d = vnoise(x, y, 8, 77);
      H[k] = s * 0.6 + d * 0.4; A[k] = 1 + (d - 0.5) * 0.1; R[k] = 0.5 + (0.5 - s) * 0.4 + (d - 0.5) * 0.5;
    }
    return pack(H, A, R, 1.0);
  }
  // cotton: plain weave, soft and even
  const w = weave(8, (i, j) => ((i + j) & 1) === 0, { jitter: 0.2, slub: 0.25 });
  return pack(w.H, w.A, w.R, 1.3);
}

// shared low-frequency layer: soft lumps + creases read as gentle folds and give the colour some life
export function makeMacro() {
  const H = new Float32Array(N * N), A = new Float32Array(N * N), R = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const k = y * N + x, n = fbm(x, y, 3, 3, 1234, 4), r = 1 - Math.abs(2 * fbm(x, y, 2, 2, 555, 3) - 1);
    H[k] = n * 0.65 + sstep(r) * 0.35; A[k] = 0.75 + 0.5 * H[k]; R[k] = 0.5;
  }
  return pack(H, A, R, 20);
}
