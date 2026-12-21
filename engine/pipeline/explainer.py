"""Narration for the "world" explainers: reads an approved script from drafts/explainer_scripts.md,
voices it sentence by sentence (af_heart) and writes voice.wav + timing.json (absolute word times)."""
import json, re, sys
from pathlib import Path
import numpy as np
import audio

ROOT = Path(__file__).resolve().parents[2]
SCRIPTS = ROOT / "drafts" / "explainer_scripts.md"

def spoken_lines(num):
    """Spoken text of script section `## {num}.`: every non-empty line that is not a [shot note]."""
    text = SCRIPTS.read_text()
    sec = re.split(r"^## ", text, flags=re.M)
    body = next(s for s in sec if s.startswith(f"{num}."))
    body = body.split("Fact check:")[0].split("\n", 1)[1]
    out = []
    for l in body.splitlines():
        l = l.strip()
        if not l or l.startswith("[") or l.startswith("Status:") or l.startswith("Format:") or l.startswith("---") or l.startswith("Rule for") or l.startswith("Visual:"): continue
        out.append(l)
    return out

def sentences(lines):
    s = []
    for l in lines: s += [x for x in re.split(r"(?<=[.?!])\s+", l) if x]
    return s

def narrate(num, out_dir, voice="af_heart", speed=1.05, lead=0.35, gap=0.22, para_gap=0.38, tail=0.8):
    out = Path(out_dir); out.mkdir(parents=True, exist_ok=True)
    lines = spoken_lines(num)
    clips, timing, t = [np.zeros(int(lead * audio.SR))], [], lead
    for li, line in enumerate(lines):
        sents = sentences([line])
        for si, s in enumerate(sents):
            a, words = audio.narrate(s, voice, "en-us", speed)
            clips.append(a); timing += [(w, round(t + a0, 3), round(t + a1, 3)) for w, a0, a1 in words]
            t += len(a) / audio.SR
            g = gap if si < len(sents) - 1 else para_gap
            clips.append(np.zeros(int(g * audio.SR))); t += g
            print(f"  {t:6.2f}s  {s}", flush=True)
    clips.append(np.zeros(int(tail * audio.SR)))
    v = np.concatenate(clips)
    audio.write(out / "voice.wav", v)
    (out / "timing.json").write_text(json.dumps(timing))
    print(f"{num}: {len(v) / audio.SR:.1f}s, {len(timing)} words -> {out}")

# phonetic respellings for the voice only (captions keep the real word); one word in, one word out
RESPELL = {"Aussie": "Ozzie", "Caroma": "Kuhroma"}

def narrate_lines(num, out_dir, voice="af_heart", speed=1.0, lead=0.35, para_gap=0.32, tail=0.8):
    """Conversational read: each script line (1-3 sentences) is voiced in one pass, so intonation
    carries across sentences instead of resetting at every full stop."""
    out = Path(out_dir); out.mkdir(parents=True, exist_ok=True)
    clips, timing, t = [np.zeros(int(lead * audio.SR))], [], lead
    for line in spoken_lines(num):
        real = line.split()
        def sp(w):
            core = w.rstrip(".,!?:;"); return RESPELL.get(core, core) + w[len(core):]
        say = " ".join(sp(w) for w in real)
        a, words = audio.narrate(say, voice, "en-us", speed)
        assert len(words) == len(real)
        clips.append(a); timing += [(rw, round(t + a0, 3), round(t + a1, 3)) for rw, (w, a0, a1) in zip(real, words)]
        t += len(a) / audio.SR; clips.append(np.zeros(int(para_gap * audio.SR))); t += para_gap
        print(f"  {t:6.2f}s  {line}", flush=True)
    clips.append(np.zeros(int(tail * audio.SR)))
    v = np.concatenate(clips); audio.write(out / "voice.wav", v); (out / "timing.json").write_text(json.dumps(timing))
    print(f"{num}: {len(v) / audio.SR:.1f}s, {len(timing)} words -> {out}")

if __name__ == "__main__":
    for num, name in [(int(a.split(":")[0]), a.split(":")[1]) for a in sys.argv[1:]]:
        narrate(num, ROOT / "engine" / "output" / "explainers" / name)
