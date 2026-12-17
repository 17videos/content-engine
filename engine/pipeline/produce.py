"""End-to-end: idea -> script -> fact-check -> narration -> timeline -> 3D render -> mix -> QC.
Usage: python produce.py --brand brand_a [--script existing_script.json] [--pick 0]"""
import argparse, json, re, subprocess, time, datetime
from pathlib import Path
import numpy as np
import audio, script_gen, genres

ENGINE = Path(__file__).resolve().parent.parent
OUT = ENGINE / "output"

def chunk_captions(timing, emphasis, scene_end, uppercase):
    emph = {re.sub(r"[^\w']", "", e).lower() for e in emphasis for e in e.split()}
    chunks, cur = [], []
    for i, (w, s, e) in enumerate(timing):
        cur.append((w, s, e))
        txt = " ".join(x[0] for x in cur)
        nxt = timing[i + 1][0] if i + 1 < len(timing) else ""
        dangling = re.sub(r"[^\w']", "", w).lower() in {"a", "an", "the", "at", "to", "of", "in", "on", "by", "for", "and", "with", "his", "her", "their", "my", "your"}
        if (len(cur) >= 3 and not (dangling and len(txt) + len(nxt) <= 19)) or len(txt) + len(nxt) > 17 or re.search(r"[,.!?;:—]$", w):
            chunks.append(cur); cur = []
    if cur: chunks.append(cur)
    # merge captions that would flash by too fast (< 0.3 s) into a neighbour when they fit
    merged = []
    for c in chunks:
        short = min(c[-1][2] - c[0][1], merged[-1][-1][2] - merged[-1][0][1]) if merged else 1
        # under 0.3 s: merge if it fits; under 0.22 s (unreadable): merge even if the line gets a bit long
        if merged and short < 0.3 and len(" ".join(x[0] for x in merged[-1] + c)) <= 20:
            merged[-1] = merged[-1] + c
        else:
            merged.append(c)
    chunks = merged
    out = []
    for j, c in enumerate(chunks):
        start = c[0][1]; end = chunks[j + 1][0][1] if j + 1 < len(chunks) else min(scene_end, c[-1][2] + 0.25)
        words = [{"w": re.sub(r"[,;:—]+$", "", w).replace('"', ''), "hi": re.sub(r"[^\w']", "", w).lower() in emph} for w, _, _ in c]
        out.append({"start": round(start, 3), "end": round(end, 3), "words": words})
    # a caption still too short to read borrows time from the next one (both stay >= 0.22 s)
    for j in range(len(out) - 1):
        a, b = out[j], out[j + 1]
        need = 0.24 - (a["end"] - a["start"])
        if need > 0 and b["end"] - b["start"] - need >= 0.24:
            a["end"] = b["start"] = round(a["end"] + need, 3)
    return out

def _norm(w):
    return re.sub(r"[^a-z0-9']", "", w.lower())

def sync_to_words(scene, timing, start, end):
    """Turn word cues ("on": "jumped") into exact times, so actions, shots, props, labels and
    sound effects happen on the spoken word instead of at a guessed fraction of the scene."""
    dur = max(0.01, end - start)
    words = [(_norm(w), t0) for w, t0, _ in timing]
    def when(cue, after=0):
        c = _norm(str(cue).split()[0]) if cue else ""
        if not c: return None
        for j in list(range(after, len(words))) + list(range(0, after)):
            if words[j][0] == c or (len(c) > 3 and words[j][0].startswith(c[:max(4, len(c) - 2)])):
                return j, words[j][1]
        return None
    found = 0
    def frac(t, lead=0.12):  # start a beat before the word: animators call this anticipation
        return round(max(0.0, min(0.95, (t - lead - start) / dur)), 3)
    for a in scene.get("actors", []):
        idx = 0
        for act in a.get("actions", []) or []:
            r = when(act.get("on"), idx)
            if r: idx, t = r; act["at"] = frac(t); found += 1
        a["actions"] = sorted(a.get("actions", []) or [], key=lambda x: x.get("at", 0))
    for p in scene.get("props", []):
        r = when(p.get("appear_on"))
        if r: p["appear"] = frac(r[1], 0.05); found += 1
    for sh in scene.get("shots", []) or []:
        r = when(sh.get("on"))
        if r: sh["at"] = frac(r[1], 0.2); found += 1
    scene["shots"] = sorted(scene.get("shots", []) or [], key=lambda x: x.get("at", 0))
    cues = {}
    for k in ("label_on", "sfx_on"):
        r = when(scene.get(k))
        cues[k] = (r[1] - 0.05) if r else None
    return found, cues

def _chat_title(script):
    """The contact name at the top of the phone: whoever is texting the phone owner."""
    other = next((s.get("speaker") for s in script["scenes"] if s.get("chat") and s.get("speaker") != script.get("phone_owner")), None)
    return next((c.get("name", other) for c in script.get("cast", []) if c["id"] == other), other or "Messages")

def build(brand, script, vid_dir):
    voice_parts, captions, labels, scenes, sfx_events = [], [], [], [], []
    talk, chat, thread = [], [], []          # dialogue lip-sync windows; phone messages (a thread continues over consecutive chat scenes)
    voices = {c["id"]: c.get("voice") for c in script.get("cast", []) if c.get("voice")}
    cursor, gap = 0.12, 0.10
    synced_total = 0
    for i, s in enumerate(script["scenes"]):
        sp = s.get("speaker")
        v = voices.get(sp) or brand["voice"]
        lang = "en-gb" if v.startswith("b") else brand["voice_lang"]
        a, timing = audio.narrate(s["narration"], v, lang, brand["voice_speed"])
        start = 0.0 if i == 0 else cursor
        v0 = cursor if i else 0.12
        dur_v = len(a) / audio.SR
        end = v0 + dur_v + gap
        if i == len(script["scenes"]) - 1: end += 0.9
        voice_parts.append((v0, a))
        abs_timing = [(w, v0 + t0, v0 + t1) for w, t0, t1 in timing]
        captions += chunk_captions(abs_timing, s.get("emphasis", []), end, brand["caption"]["uppercase"])
        n_synced, cues = sync_to_words(s, abs_timing, start, end)
        synced_total += n_synced
        if s.get("label"): labels.append({"text": s["label"], "start": round(cues["label_on"] or start + 0.15, 3), "end": round(end, 3), "tilt": -3 if i % 2 else 3})
        if s.get("sfx") and s["sfx"] != "none": sfx_events.append((cues["sfx_on"] or start + 0.03, s["sfx"]))
        if sp and timing:
            talk.append({"id": sp, "start": round(abs_timing[0][1], 3), "end": round(abs_timing[-1][2], 3)})
        if s.get("chat"):
            thread.append({"start": round(max(start, v0 - 0.05), 3), "side": s["chat"].get("side", "left"), "name": s["chat"].get("name", sp), "text": s["narration"]})
            chat += [{**m, "scene": i} for m in thread[-8:]]
        else:
            thread = []
        params = {"text": s["set_text"]} if s.get("set_text") else {}
        scenes.append({"start": round(start, 3), "end": round(end, 3), "set": {"name": s["set"], "params": params},
                       "actors": s.get("actors", []), "props": s.get("props", []), "shots": s.get("shots", []),
                       **({"chat_title": s.get("chat_title") or script.get("chat_title") or _chat_title(script)} if s.get("chat") else {}),
                       **({"mood": s["mood"]} if s.get("mood") else {})})
        cursor = end
    duration = round(cursor, 3)
    tl = {"fps": 30, "width": 1080, "height": 1920, "duration": duration,
          "brand": {"highlight": brand["caption"]["highlight"], "uppercase": brand["caption"]["uppercase"],
                    "captionFont": brand["caption"]["font"], "captionTop": brand["caption"]["top"], "look": brand.get("look", {})},
          "scenes": scenes, "captions": captions, "labels": labels, "talk": talk, "chat": chat,
          "renderScale": brand.get("render_scale", 0.75)}   # 3D drawn at 75% and scaled up (1.5x faster; text stays full-res)
    (vid_dir / "timeline.json").write_text(json.dumps(tl, indent=1))
    print(f"WORD SYNC: {synced_total} actions/shots/props timed to spoken words")
    # audio tracks
    n = int((duration + 0.5) * audio.SR)
    voice = np.zeros(n); fx = np.zeros(n)
    for t, a in voice_parts:
        s = int(t * audio.SR); voice[s:s + len(a)] += a[: n - s]
    for t, name in sfx_events:
        a = audio.sfx(name); s = int(t * audio.SR); fx[s:s + len(a)] += a[: n - s] * 0.5
    m = brand["music"]
    mus = audio.music(duration + 0.5, m["bpm"], m["key"], m["style"], seed=hash(script["title"]) % 1000)
    audio.write(vid_dir / "voice.wav", voice); audio.write(vid_dir / "sfx.wav", fx); audio.write(vid_dir / "music.wav", mus)
    return tl

def mix_and_mux(brand, vid_dir):
    vol = brand["music"]["volume_db"]
    run(["ffmpeg", "-loglevel", "error", "-y", "-i", vid_dir / "voice.wav", "-i", vid_dir / "sfx.wav", "-i", vid_dir / "music.wav",
         "-filter_complex",
         f"[2]volume={vol}dB[m];[m][0]sidechaincompress=threshold=0.03:ratio=4:attack=20:release=300[md];"
         f"[0][1][md]amix=inputs=3:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[a]",
         "-map", "[a]", "-ac", "2", vid_dir / "mix.wav"])
    run(["ffmpeg", "-loglevel", "error", "-y", "-i", vid_dir / "video_silent.mp4", "-i", vid_dir / "mix.wav",
         "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", vid_dir / "final.mp4"])

def run(cmd, **kw):
    r = subprocess.run([str(c) for c in cmd], capture_output=True, text=True, **kw)
    if r.returncode: raise RuntimeError(f"{cmd[0]} failed: {r.stderr[-800:]}")
    return r

def qc(brand, vid_dir, tl):
    f = vid_dir / "final.mp4"; res = {"checks": [], "pass": True}
    def check(name, ok, detail=""):
        res["checks"].append({"check": name, "ok": bool(ok), "detail": detail}); res["pass"] &= bool(ok)
    p = json.loads(run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", f]).stdout)
    v = next(s for s in p["streams"] if s["codec_type"] == "video"); a = [s for s in p["streams"] if s["codec_type"] == "audio"]
    dur = float(p["format"]["duration"])
    check("resolution 1080x1920 (9:16)", (v["width"], v["height"]) == (1080, 1920), f"{v['width']}x{v['height']}")
    check("frame rate 30", v["r_frame_rate"] == "30/1", v["r_frame_rate"])
    check("has audio", len(a) == 1)
    lo, hi = brand["target_seconds"]
    check("duration within Shorts limit and target", lo - 8 <= dur <= min(hi + 10, 60), f"{dur:.1f}s (target {lo}-{hi})")
    lufs = run(["ffmpeg", "-hide_banner", "-nostats", "-i", f, "-af", "ebur128", "-f", "null", "-"]).stderr
    m = re.findall(r"I:\s+(-?[\d.]+) LUFS", lufs); I = float(m[-1]) if m else -99
    check("loudness about -14 LUFS", -16.5 <= I <= -11.5, f"{I} LUFS")
    bd = run(["ffmpeg", "-hide_banner", "-i", f, "-vf", "blackdetect=d=0.3:pix_th=0.08", "-an", "-f", "null", "-"]).stderr
    check("no black/missing segments", "black_start" not in bd, "black frames found" if "black_start" in bd else "")
    pf = vid_dir / "physics.json"
    if pf.exists():
        phys = json.loads(pf.read_text())
        check("physics: nothing through the floor or through a character", not phys, "; ".join(sorted({f"{i['kind']} (scene {i['scene'] + 1})" for i in phys}))[:300])
    caps = tl["captions"]
    short = [c for c in caps if c["end"] - c["start"] < 0.22]
    check("caption timing (each caption >= 0.22s)", not short, f"{len(short)} too short")
    check("captions cover narration", caps and caps[-1]["end"] <= dur + 0.05, f"{len(caps)} captions")
    order = all(tl["scenes"][i]["end"] <= tl["scenes"][i + 1]["start"] + 1e-6 for i in range(len(tl["scenes"]) - 1))
    check("scene order and continuity", order)
    longest = max(len(" ".join(w["w"] for w in c["words"])) for c in caps)
    check("caption readability (max 20 chars on screen)", longest <= 20, f"longest {longest}")
    (vid_dir / "qc.json").write_text(json.dumps(res, indent=1))
    return res

def script_stage(brand, script, draft=None, log=print):
    """Story -> punch-up -> fact-check -> staging -> director -> validate. Resumable: every finished step is
    recorded in the script (and saved to `draft`), so `--script draft.json` continues where it stopped.
    `script` is either {"_idea": idea} (fresh) or a saved script/draft."""
    def save():
        if draft:
            Path(draft).parent.mkdir(parents=True, exist_ok=True)
            Path(draft).write_text(json.dumps(script, indent=1, ensure_ascii=False))
    idea = script.get("_idea", {})
    legacy = bool(script.get("scenes")) and any(s.get("actors") for s in script["scenes"]) and not script.get("_staged")
    if legacy:
        script["_staged"] = True     # old one-shot scripts: already staged, skip the story steps
    fiction = brand.get("genre", "facts") != "facts"
    # 1. story (narration only)
    if not script.get("scenes") and fiction:
        script.update(genres.write_skit(brand, idea))
        log("STORY:", script["title"], f"({len(script['scenes'])} lines)")
        for s in script["scenes"]: log("   ", genres._fmt_line(s))
        save(); log("DRAFT SAVED:", draft)
    if not script.get("scenes"):
        story = script_gen.write_story(brand, idea)
        script.update(story)
        log("STORY:", script["title"], f"({len(script['scenes'])} lines)")
        plan = script.get("_story_plan", {})
        log("   protagonist:", plan.get("protagonist"), "| want:", plan.get("want"), "| stakes:", plan.get("stakes"))
        save(); log("DRAFT SAVED:", draft)
    # 2. punch-up
    if not script.get("_story_scores") and not script.get("_staged"):
        script = (genres.punch if fiction else script_gen.punch_up)(brand, script, log=log); save()
        if fiction:
            for s in script["scenes"]: log("   ", genres._fmt_line(s))
    # 3b. comedy/fiction: content-safety check instead of a fact-check
    if fiction and "_factcheck" not in script:
        script = genres.content_check(brand, script)
        log("CONTENT CHECK:", script["_factcheck"]["overall"], [f"{x['line']}: {x['after']}" for x in script.get("_fix_log", [])])
        if script["_factcheck"]["overall"] == "reject":
            save(); raise SystemExit("Content check rejected the premise; pick another idea.")
        save()
    # 3. fact-check the final narration
    if "_factcheck" not in script:
        check = script_gen.fact_check(script); script["_factcheck"] = check
        log("FACT-CHECK:", check.get("overall"), [v.get("verdict") for v in check.get("verdicts", [])])
        if check.get("overall") == "reject":
            save(); raise SystemExit("Fact-check rejected the premise; pick another idea.")
        script = script_gen.apply_fixes(script, check)
        if script.get("_fixes_applied"): log(f"   fixes rewrote {script['_fixes_applied']} lines")
        save()
    fixed = any(v.get("verdict") != "correct" for v in script.get("_factcheck", {}).get("verdicts", []))
    if not fiction and (fixed or script.get("_revisions") or script.get("_story_revised")) and not script.get("_metadata_refreshed"):
        script = script_gen.refresh_metadata(script); script["_metadata_refreshed"] = True
        log("METADATA refreshed to match final narration"); save()
    # 4. staging: visuals written for the final narration, so every word cue exists
    if not script.get("_staged"):
        script = script_gen.stage_scenes(brand, script); save()
        log("STAGED:", len(script["scenes"]), "scenes; sets:", [s.get("set") for s in script["scenes"]])
    first = script_gen.validate(script)          # clamp first so the director sees valid building blocks
    if not script.get("_directed"):
        try:
            script = script_gen.direct_review(script); script["_directed"] = True
            log("DIRECTOR:", len(script.get("_direction_notes", [])), "scenes restaged")
            for n in script.get("_direction_notes", [])[:12]: log("   -", str(n)[:160])
        except RuntimeError as e:   # the review is a polish pass: an API outage should not lose the staged script
            log("DIRECTOR skipped (LLM unavailable):", str(e)[:160])
    if fiction and any(s.get("chat") for s in script["scenes"]):
        script = genres.stage_chat(brand, script)
    problems = script_gen.validate(script)
    script["_validate_report"] = {"before_director": first, "after_director": problems}
    cue_fixes = [p for p in problems if "cue" in p]
    if cue_fixes: log("CUE FIXES:", cue_fixes)
    save()
    script["_vocab_fixes"] = problems
    return script

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--brand", default="brand_a"); ap.add_argument("--script"); ap.add_argument("--pick", type=int, default=0)
    ap.add_argument("--workers", default="2")
    ap.add_argument("--format", help="prefer an idea whose format contains this text (e.g. 'text-message')")
    ap.add_argument("--script-only", action="store_true", help="stop after the script stage (no render)")
    args = ap.parse_args()
    brand = json.loads((ENGINE / "brands" / f"{args.brand}.json").read_text())
    used_f = OUT / "topics_used.json"; used = json.loads(used_f.read_text()) if used_f.exists() else []
    t0 = time.time()
    if args.script:
        script = json.loads(Path(args.script).read_text()); idea = script.get("_idea", {})
    else:
        drafts = OUT / "drafts"; drafts.mkdir(parents=True, exist_ok=True)
        avoid = [u["topic"] for u in used if u["brand"] == brand["id"]]
        # one ideas call serves a whole week: reuse the saved list until its ideas are used up
        cache = drafts / f"{brand['id']}_ideas.json"
        ideas = [i for i in (json.loads(cache.read_text()) if cache.exists() else []) if i.get("topic") not in avoid]
        if len(ideas) < 2:
            ideas = (genres.genre_ideas if brand.get("genre", "facts") != "facts" else script_gen.topic_ideas)(brand, avoid, n=12)
            cache.write_text(json.dumps(ideas, indent=1, ensure_ascii=False))
        pool = [i for i in ideas if args.format and args.format.lower() in str(i.get("format", "")).lower()] or ideas
        idea = pool[min(args.pick, len(pool) - 1)]
        print("IDEA:", idea["topic"])
        script = {"_idea": idea, "_ideas_considered": ideas}
    drafts = OUT / "drafts"
    if args.script:   # resume a draft in place; never overwrite a finished video's script.json
        sp = Path(args.script).resolve()
        draft = sp if sp.parent == drafts.resolve() else drafts / f"{brand['id']}_resumed_{int(time.time())}.json"
    else:
        draft = drafts / f"{brand['id']}_draft_{int(time.time())}.json"
    script = script_stage(brand, script, draft)
    problems = script.pop("_vocab_fixes", [])
    if args.script_only:
        print("SCRIPT ONLY: saved", draft); return
    vid = datetime.datetime.now().strftime("%Y%m%d-%H%M%S") + "-" + re.sub(r"[^a-z0-9]+", "-", script["title"].lower())[:40].strip("-")
    vid_dir = OUT / brand["id"] / vid; vid_dir.mkdir(parents=True, exist_ok=True)
    (vid_dir / "script.json").write_text(json.dumps(script, indent=1, ensure_ascii=False))
    print("SCRIPT:", script["title"], f"({len(script['scenes'])} scenes)", "vocab fixes:", problems)
    tl = build(brand, script, vid_dir)
    print(f"TIMELINE: {tl['duration']}s, {len(tl['captions'])} captions")
    # physics check before spending minutes on the render: props/characters through each other or the floor
    run(["node", ENGINE / "render.mjs", vid_dir / "timeline.json", vid_dir / "physics.json", "--physics"], cwd=ENGINE)
    phys = json.loads((vid_dir / "physics.json").read_text())
    print("PHYSICS:", "clean" if not phys else f"{len(phys)} issues {sorted(set(i['kind'] for i in phys))}")
    run(["node", ENGINE / "render.mjs", vid_dir / "timeline.json", vid_dir / "video_silent.mp4", "--workers", args.workers], cwd=ENGINE)
    mix_and_mux(brand, vid_dir)
    run(["ffmpeg", "-loglevel", "error", "-y", "-ss", "1.2", "-i", vid_dir / "final.mp4", "-frames:v", "1", "-q:v", "2", vid_dir / "thumbnail.jpg"])
    r = qc(brand, vid_dir, tl)
    meta = {"video_id": vid, "brand": brand["id"], "title": script["title"], "description": script.get("description"),
            "caption": script.get("caption"), "hashtags": script.get("hashtags", []), "claims": script.get("claims", []),
            "factcheck": script.get("_factcheck", {}).get("overall", "n/a"), "duration": tl["duration"], "qc_pass": r["pass"],
            "status": "AWAITING APPROVAL" if r["pass"] else "FAILED", "created": datetime.datetime.now().isoformat(timespec="seconds"),
            "render_minutes": round((time.time() - t0) / 60, 1)}
    (vid_dir / "metadata.json").write_text(json.dumps(meta, indent=1, ensure_ascii=False))
    used.append({"brand": brand["id"], "topic": idea.get("topic", script["title"]), "video_id": vid}); used_f.write_text(json.dumps(used, indent=1))
    print("QC:", "PASS" if r["pass"] else "FAIL", [c["check"] for c in r["checks"] if not c["ok"]])
    print("DONE:", vid_dir / "final.mp4", f"in {meta['render_minutes']} min")

if __name__ == "__main__":
    main()
