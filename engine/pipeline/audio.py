"""Narration (Kokoro, open-source, Apache-2.0), caption timing, synthesized SFX and music.
All sounds are generated from scratch here, so there are no music/SFX licensing issues."""
import re, numpy as np, soundfile as sf
from pathlib import Path

ENGINE = Path(__file__).resolve().parent.parent
SR = 24000
_k = None

def kokoro():
    global _k
    if _k is None:
        from kokoro_onnx import Kokoro
        _k = Kokoro(str(ENGINE / "models/kokoro-v1.0.onnx"), str(ENGINE / "models/voices-v1.0.bin"))
    return _k

def syllables(w):
    w = re.sub(r"[^a-z]", "", w.lower())
    if not w: return 1
    if w.isdigit(): return 2
    n = len(re.findall(r"[aeiouy]+", w))
    if w.endswith("e") and n > 1 and not w.endswith("le"): n -= 1
    return max(1, n)

def trim(a, thr=0.01):
    idx = np.where(np.abs(a) > thr)[0]
    if len(idx) == 0: return a, 0.0
    s, e = max(0, idx[0] - int(0.02 * SR)), min(len(a), idx[-1] + int(0.06 * SR))
    return a[s:e], s / SR

def speech_spans(a, min_gap=0.07):
    """Find runs of speech separated by pauses (used to anchor word timing at commas)."""
    hop = int(0.01 * SR); env = np.array([np.sqrt(np.mean(a[i:i + hop] ** 2)) for i in range(0, len(a), hop)])
    on = env > max(0.008, env.max() * 0.06)
    spans, start, gap = [], None, 0
    for i, v in enumerate(on):
        if v:
            if start is None: start = i
            gap = 0
        elif start is not None:
            gap += 1
            if gap * 0.01 >= min_gap: spans.append((start * 0.01, (i - gap + 1) * 0.01)); start, gap = None, 0
    if start is not None: spans.append((start * 0.01, len(on) * 0.01))
    return spans

def narrate(text, voice, lang, speed, method="prefix"):
    """Returns audio and per-word (word, start, end) timing within the clip.
    method="prefix": measure each word's end by synthesizing growing prefixes of the sentence
    (the voice model gives no timings; this measures them with the same model).
    method="syllable": fast estimate from syllable counts (fallback)."""
    k = kokoro()
    a, sr = k.create(text, voice=voice, speed=speed, lang=lang)
    assert sr == SR
    a, _ = trim(np.asarray(a, dtype=np.float32))
    words = text.split(); dur = len(a) / SR
    if method == "prefix" and len(words) > 1:
        ends = []
        for i in range(1, len(words)):
            pa, _ = k.create(" ".join(words[:i]), voice=voice, speed=speed, lang=lang)
            pa, _ = trim(np.asarray(pa, dtype=np.float32))
            ends.append(len(pa) / SR)
        ends.append(dur)
        # prefixes end with sentence-final lengthening, so shrink a little and keep monotonic
        ends = [min(e * 0.97, dur) for e in ends[:-1]] + [dur]
        for i in range(1, len(ends)):
            ends[i] = max(ends[i], ends[i - 1] + 0.08)
        scale = dur / ends[-1]; ends = [e * scale for e in ends]
        # snap each boundary to the quietest 10 ms within +/-100 ms (word gaps are quiet)
        hop = int(0.01 * SR); env = np.array([np.sqrt(np.mean(a[j:j + hop] ** 2)) for j in range(0, len(a), hop)])
        for i in range(len(ends) - 1):
            c = int(ends[i] * 100); lo, hi = max(1, c - 10), min(len(env) - 1, c + 10)
            if hi > lo: ends[i] = (lo + int(np.argmin(env[lo:hi]))) / 100
        for i in range(1, len(ends)):
            ends[i] = max(ends[i], ends[i - 1] + 0.06)
        ends[-1] = max(ends[-1], dur)
        starts = [0.0] + ends[:-1]
        return a, list(zip(words, starts, ends))
    # syllable estimate
    weights = [syllables(w) + 0.6 for w in words]; tot = sum(weights); t = 0.0; timing = []
    for w, wt in zip(words, weights):
        d = dur * wt / tot; timing.append((w, t, t + d)); t += d
    return a, timing

# ---------- SFX (synthesized) ----------
def _env(n, attack=0.005, decay=0.2):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(attack, 1e-4)) * np.exp(-t / decay)

def sfx(name):
    rng = np.random.default_rng(7)
    if name == "pop":
        n = int(0.12 * SR); t = np.arange(n) / SR
        f = 900 - 500 * t / 0.12; return 0.6 * np.sin(2 * np.pi * np.cumsum(f) / SR) * _env(n, 0.002, 0.03)
    if name == "whoosh":
        n = int(0.45 * SR); noise = rng.standard_normal(n)
        out, y = np.zeros(n), 0.0
        for i in range(n):
            a = 0.02 + 0.25 * np.sin(np.pi * i / n); y += a * (noise[i] - y); out[i] = y
        return 0.9 * out * np.sin(np.pi * np.arange(n) / n) ** 2
    if name == "ding":
        n = int(1.2 * SR); t = np.arange(n) / SR
        return 0.35 * sum(np.sin(2 * np.pi * f * t) * a for f, a in [(1318, 1), (2637, 0.4), (3951, 0.15)]) * _env(n, 0.002, 0.35)
    if name == "boing":
        n = int(0.5 * SR); t = np.arange(n) / SR
        f = 220 + 160 * np.sin(2 * np.pi * 9 * t) * np.exp(-t * 5); return 0.5 * np.sin(2 * np.pi * np.cumsum(f) / SR) * _env(n, 0.005, 0.18)
    if name == "thud":
        n = int(0.35 * SR); t = np.arange(n) / SR
        return 0.9 * np.sin(2 * np.pi * (60 + 80 * np.exp(-t * 30)) * t) * _env(n, 0.002, 0.09)
    if name == "tick":
        n = int(0.05 * SR); return 0.5 * rng.standard_normal(n) * _env(n, 0.0005, 0.006)
    if name == "cash":
        a = sfx("ding")[: int(0.6 * SR)]; b = np.zeros(int(0.08 * SR)); return np.concatenate([b, a]) * 0.8 + np.pad(sfx("tick"), (0, len(a) + len(b) - len(sfx("tick"))))
    return np.zeros(1)

# ---------- Music (synthesized playful marimba + bass + shaker loop) ----------
def music_dark(seconds, bpm=72, key=-3, seed=1):
    """Uneasy ambient bed for fiction: a slow minor drone, a detuned pad and sparse music-box plucks."""
    rng = np.random.default_rng(seed)
    n = int(seconds * SR); t = np.arange(n) / SR
    base = 110 * 2 ** (key / 12)
    swell = 0.6 + 0.4 * np.sin(2 * np.pi * t / 9.0)
    out = 0.35 * swell * (np.sin(2 * np.pi * base * t) + 0.5 * np.sin(2 * np.pi * base * 1.5 * t + 0.3))
    for det in (0.997, 1.0, 1.004):   # minor-third pad, slightly detuned: unsettling beating
        out += 0.12 * swell * np.sin(2 * np.pi * base * 2 * 2 ** (3 / 12) * det * t)
    beat = 60 / bpm; scale = [0, 3, 7, 10, 12, 14, 15]
    b = 0
    while b * beat < seconds:
        if rng.random() < 0.45:
            f = base * 4 * 2 ** (scale[rng.integers(len(scale))] / 12); s = int(b * beat * SR); m = min(n - s, int(1.6 * SR))
            if m > 0:
                tt = np.arange(m) / SR
                out[s:s + m] += 0.22 * (np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(2 * np.pi * f * 3 * tt)) * np.exp(-tt * 3.2)
        b += 1
    fade = int(1.5 * SR); out[-fade:] *= np.linspace(1, 0, fade); out[:SR] *= np.linspace(0, 1, SR)
    return out / (np.abs(out).max() + 1e-9) * 0.9

def music(seconds, bpm=104, key=0, style="playful", seed=1):
    if style == "dark": return music_dark(seconds, bpm, key, seed)
    rng = np.random.default_rng(seed)
    n = int(seconds * SR) + SR; out = np.zeros(n)
    beat = 60 / bpm
    base = 261.63 * 2 ** (key / 12)
    prog = [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]]  # I V vi IV
    if seed % 2: prog = [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]]
    def note(f, start, dur, amp, kind="marimba"):
        s = int(start * SR); m = min(n - s, int(dur * SR))
        if m <= 0: return
        t = np.arange(m) / SR
        if kind == "marimba": w = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t * 30); e = _env(m, 0.003, 0.22)
        else: w = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * f * 2 * t); e = _env(m, 0.01, 0.35)
        out[s:s + m] += amp * w * e
    pattern = [0, 2, 1, 2, 0, 2, 1, 2]
    b = 0
    while b * beat < seconds:
        chord = prog[(b // 8) % 4]
        for step in range(2):  # eighth notes
            idx = pattern[(b * 2 + step) % 8]
            octave = 2 if (b * 2 + step) % 8 in (3, 7) and rng.random() < 0.5 else 1
            note(base * 2 ** (chord[idx] / 12) * octave, b * beat + step * beat / 2, beat, 0.16)
        if b % 2 == 0: note(base / 2 * 2 ** (chord[0] / 12), b * beat, beat * 1.8, 0.22, "bass")
        s = int((b * beat + beat / 2) * SR); m = int(0.04 * SR)
        if s + m < n: out[s:s + m] += 0.05 * rng.standard_normal(m) * _env(m, 0.001, 0.012)
        b += 1
    out = out[: int(seconds * SR)]
    fade = int(1.5 * SR); out[-fade:] *= np.linspace(1, 0, fade)
    return out / (np.abs(out).max() + 1e-9) * 0.9

def write(path, a):
    sf.write(str(path), np.clip(a, -1, 1).astype(np.float32), SR)
