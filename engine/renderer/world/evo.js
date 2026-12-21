// Evolution-format overlay (IteraExplains style): a small dark era tag top-left, one bold yellow keyword pinned to the object
// that changed, and a short dark fade for jumps between worlds. Usage: const evo = makeEvo({ eras, keys, fades }); call evo(t) each frame.
//   eras:  [[t0, t1, '1868 · LONDON'], ...]            (only verified dates)
//   keys:  [[t0, t1, 'GAS', () => Vector3 anchor], ...]
//   fades: [tCut, ...]                                   (a 0.35 s dip to dark centred on each hard cut)
import { toScreen, span, easeOut, W, H } from './base.js';

export function makeEvo({ eras = [], keys = [], fades = [] }) {
  const wrap = document.getElementById('wrap'), before = document.getElementById('lines');
  const mk = (css, html = '') => { const d = document.createElement('div'); Object.assign(d.style, { position: 'absolute', fontFamily: 'Montserrat, sans-serif', opacity: 0, pointerEvents: 'none', ...css }); d.innerHTML = html; wrap.insertBefore(d, before); return d; };
  const era = mk({ left: '64px', top: '190px', background: 'rgba(20,20,24,0.9)', color: '#fff', fontWeight: 900, fontSize: '50px', letterSpacing: '2px', padding: '12px 26px 10px', borderRadius: '8px', boxShadow: '0 8px 24px rgba(0,0,0,.3)', transformOrigin: 'left center' });
  const key = mk({ left: '0px', top: '0px', background: 'rgba(20,20,24,0.9)', color: '#FFD21F', fontWeight: 900, fontSize: '76px', letterSpacing: '3px', padding: '12px 30px 8px', borderRadius: '10px', boxShadow: '0 10px 30px rgba(0,0,0,.35)', whiteSpace: 'nowrap' });
  const fade = mk({ left: 0, top: 0, width: W + 'px', height: H + 'px', background: '#000' });
  return (t) => {
    const e = eras.find(([a, b]) => t >= a - 0.1 && t < b);
    if (e) { era.textContent = e[2]; const k = easeOut(span(t, e[0] - 0.1, e[0] + 0.2)); era.style.opacity = k * (1 - span(t, e[1] - 0.2, e[1])); era.style.transform = `scale(${0.85 + 0.15 * k})`; } else era.style.opacity = 0;
    const kk = keys.find(([a, b]) => t >= a - 0.05 && t < b);
    if (kk) { key.textContent = kk[2]; const k = easeOut(span(t, kk[0] - 0.05, kk[0] + 0.18)); const [x, y] = toScreen(kk[3]());
      const w = key.offsetWidth || 300, h = key.offsetHeight || 100; let bx = Math.min(W - w / 2 - 40, Math.max(w / 2 + 40, x)), by = Math.min(H - 200, Math.max(330, y));
      if (by > 1060 && by < 1330) by = by < 1195 ? 1060 : 1330;          // keep clear of the caption band
      key.style.left = (bx - w / 2) + 'px'; key.style.top = (by - h / 2) + 'px'; key.style.opacity = k * (1 - span(t, kk[1] - 0.15, kk[1])); key.style.transform = `scale(${0.6 + 0.4 * k})`; }
    else key.style.opacity = 0;
    let f = 0; for (const c of fades) f = Math.max(f, 1 - Math.abs(t - c) / 0.2); fade.style.opacity = Math.max(0, f) * 0.95;
  };
}
