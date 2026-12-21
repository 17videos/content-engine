"""Mix narration + soft music + SFX for a world explainer, loudnorm to -14 LUFS, mux with the silent render."""
import json, subprocess, sys
from pathlib import Path
import numpy as np, soundfile as sf
import audio

def cue(timing, word, n=0, fb=0.0):
    k = 0
    for w, s, e in timing:
        if ''.join(ch for ch in w.lower() if ch.isalnum() or ch == "'") == word:
            if k == n: return s
            k += 1
    return fb

def mix(name, sfx, out_mp4, music_gain=0.09, bpm=96, key=0):
    D = Path(__file__).resolve().parents[1] / "output" / "explainers" / name
    tl = json.loads((D / "timeline.json").read_text()); timing = tl["timing"]; dur = tl["duration"]
    v, sr = sf.read(D / "voice.wav"); v = v if v.ndim == 1 else v.mean(1)
    n = int(dur * sr); out = np.zeros(n); out[:min(n, len(v))] += v[:n]
    m = audio.music(dur, bpm=bpm, key=key, style="playful", seed=3); out[:len(m)] += music_gain * m[:n]
    for item in sfx:
        nm, t, g = item if not isinstance(item[1], str) else (item[0], cue(timing, *item[1].split(':')[:1], int(item[1].split(':')[1]) if ':' in item[1] else 0) + (item[3] if len(item) > 3 else 0), item[2])
        s = audio.sfx(nm); s = s if s.ndim == 1 else s.mean(1); i = max(0, int(t * sr)); k = min(len(s), n - i)
        if k > 0: out[i:i + k] += g * s[:k]
    raw = D / "mix_raw.wav"; sf.write(raw, out, sr)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(D / "silent.mp4"), "-i", str(raw), "-af", "loudnorm=I=-14:TP=-1.5", "-ar", "48000",
                    "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-shortest", str(out_mp4)], check=True)
    print("mixed ->", out_mp4)

SFX = {
    "lock": [("whoosh", "inside", 0.25, -0.4), ("thud", "can't", 0.35), ("thud", "low", 0.35, 0.1), ("tick", "lifts", 0.3, 0.8), ("ding", "turns", 0.3), ("whoosh", "linus", 0.2, 0.6)],
    "pump": [("whoosh", "look", 0.2, -0.2), ("pop", "hole", 0.25), ("whoosh", "but", 0.2, 0.6), ("pop", "latch", 0.3), ("thud", "valve", 0.35, 0.2), ("tick", "click", 0.45, -0.1), ("tick", "splash", 0.4, 0.4)],
    "gps": [("whoosh", "about", 0.3, -0.35), ("ding", "four", 0.25), ("pop", "where:1", 0.3), ("whoosh", "ignore", 0.25, -0.5), ("whoosh", "so:2", 0.25, -0.4), ("whoosh", "einstein", 0.25, -0.4)],
    "cockatoo": [("pop", "level", 0.3), ("whoosh", "walk", 0.25), ("boing", "flip", 0.3), ("pop", "level:1", 0.3), ("thud", "brick", 0.4), ("whoosh", "push", 0.2),
                 ("thud", "off", 0.3), ("pop", "level:2", 0.3), ("pop", "snake", 0.25), ("pop", "level:3", 0.3), ("tick", "jam", 0.35), ("thud", "truck", 0.3),
                 ("pop", "level:4", 0.3), ("tick", "clip", 0.35), ("thud", "forget", 0.3), ("pop", "level:5", 0.3), ("ding", "gravity", 0.3), ("whoosh", "tips", 0.25),
                 ("tick", "swings", 0.3), ("thud", "falls", 0.35), ("whoosh", "flip:2", 0.25), ("tick", "locks", 0.4), ("ding", "bird", 0.3)],
    "microwave": [("whoosh", "magnetron", 0.25), ("pop", "molecules", 0.25), ("whoosh", "soak", 0.2, -0.3), ("tick", "spins", 0.35), ("thud", "door", 0.3), ("ding", "watch", 0.25), ("tick", "stir", 0.35)],
    "seatbelt": [("whoosh", "yank", 0.3), ("thud", "locks", 0.4), ("tick", "teeth", 0.3), ("tick", "grabs", 0.4), ("thud", "brakes", 0.4), ("tick", "pushes", 0.4), ("pop", "chips", 0.3), ("ding", "trip", 0.25)],
    "tapcard": [("pop", "coil", 0.3), ("whoosh", "field", 0.25), ("ding", "wake", 0.25), ("tick", "code", 0.35), ("whoosh", "away", 0.25), ("cash", "paying", 0.3)],
    "anc": [("whoosh", "sound:1", 0.25), ("pop", "microphone", 0.3), ("whoosh", "flips", 0.25), ("pop", "cancel", 0.3), ("ding", "sudden", 0.3), ("thud", "cushions", 0.3), ("pop", "making", 0.3)],
    "traffic": [("pop", "level:0", 0.3), ("pop", "level:1", 0.3), ("pop", "level:2", 0.3), ("pop", "level:3", 0.3), ("pop", "level:4", 0.3), ("pop", "level:5", 0.3), ("thud", "exploded", 0.55), ("whoosh", "exploded", 0.3), ("thud", "warning", 0.4), ("ding", "amber", 0.25),
                ("tick", "timers", 0.35), ("pop", "loop", 0.3), ("ding", "knows", 0.25), ("whoosh", "link", 0.25), ("ding", "world", 0.3)],
    "toilet": [("pop", "level:0", 0.3), ("pop", "level:1", 0.3), ("pop", "level:2", 0.3), ("pop", "level:3", 0.3), ("pop", "level:4", 0.3), ("pop", "level:5", 0.3), ("whoosh", "wash", 0.3), ("whoosh", "bends", 0.25), ("pop", "seals", 0.3), ("tick", "flush", 0.35), ("whoosh", "flush", 0.35, 0.1),
               ("tick", "big:1", 0.35), ("whoosh", "big:1", 0.35, 0.1), ("tick", "small", 0.35), ("whoosh", "small", 0.2, 0.1), ("ding", "australian", 0.3), ("tick", "small:1", 0.35), ("ding", "engineering", 0.3)],
    "wounds": [("whoosh", "slice", 0.3), ("pop", "platelets", 0.3), ("tick", "plug", 0.35), ("whoosh", "threads", 0.2), ("thud", "scab", 0.3), ("pop", "germs", 0.3), ("tick", "collagen", 0.3),
               ("pop", "meet", 0.3), ("whoosh", "falls", 0.3), ("ding", "eighty", 0.25), ("thud", "ripping", 0.3)],
    "tan": [("whoosh", "ultraviolet", 0.25), ("thud", "dna", 0.35), ("pop", "p53", 0.3), ("ding", "alarm", 0.25), ("pop", "melanin", 0.3), ("whoosh", "pass", 0.2), ("tick", "umbrella", 0.3),
            ("tick", "days", 0.3), ("whoosh", "leaky", 0.25), ("ding", "safe", 0.3)],
}

if __name__ == "__main__":
    name, out = sys.argv[1], sys.argv[2]
    mix(name, SFX[name], out)
