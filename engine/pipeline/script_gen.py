"""Stage A + B: topic ideas -> animated script (scenes in the renderer's vocabulary) -> fact-check pass."""
import json, re
from pathlib import Path
from llm import chat

ENGINE = Path(__file__).resolve().parent.parent

def _js_keys(file, obj):
    src = (ENGINE / "renderer" / file).read_text()
    block = src.split(f"export const {obj} = {{", 1)[1]
    depth, keys, i, cur = 1, [], 0, ""
    # top-level keys of the object literal
    for m in re.finditer(r"[{}]|^\s{2}([a-z_]+):", block, re.M):
        tok = m.group(0)
        if tok == "{": depth += 1
        elif tok == "}":
            depth -= 1
            if depth == 0: break
        elif depth == 1 and m.group(1): keys.append(m.group(1))
    return keys

CHARACTERS = _js_keys("characters.js", "PRESETS")
SETS = _js_keys("sets.js", "SETS")
PROPS = _js_keys("sets.js", "PROPS")
ACTIONS = re.findall(r"'([a-z_]+)'", re.search(r"export const ACTIONS = \[(.*?)\];", (ENGINE / "renderer/characters.js").read_text(), re.S).group(1))
EXPRESSIONS = ["neutral", "happy", "shocked", "sad", "angry", "smug", "worried", "confused"]
def _js_list(path, name, default):
    try:
        src = (ENGINE / "renderer" / path).read_text()
        mm = re.search(name + r"\s*=\s*\[([^\]]*)\]", src)
        return re.findall(r"'([a-z_]+)'", mm.group(1)) if mm else default
    except OSError:
        return default
def _expr_names():
    try:
        src = (ENGINE / "renderer" / "toy_face.js").read_text()
        simple = re.search(r"export const SIMPLE = true;[\s\S]*?SIMPLE_EXPRESSIONS = \[([^\]]*)\]", src)
        if simple:
            return re.findall(r"'([a-z_]+)'", simple.group(1))
        body = src[src.index("export const EXPR = {"):src.index("export const EXPRESSIONS")]
        return [n for n in re.findall(r"^  ([a-z_]+): X\(", body, re.M) if n not in ("talk", "blink")]
    except (OSError, ValueError):
        return EXPRESSIONS
EXPRESSIONS = _expr_names()
MOVING = {"walk", "walk_formal", "run", "sprint", "sneak", "carry", "zombie", "swim"}
HAIR_STYLES = _js_list("toy_hair.js", "HAIR_STYLES", ["bald", "short", "long"])
CAMS = ["wide", "medium", "close", "low", "two", "over"]


def topic_ideas(brand, avoid, n=8):
    msgs = [{"role": "system", "content": "You are a head writer for a hit YouTube Shorts channel. You find genuinely surprising, TRUE, well-documented stories."},
            {"role": "user", "content": f"""Channel niche: {brand['niche']}
Audience: {brand['audience']}
Already covered (do NOT repeat or closely resemble): {json.dumps(avoid)}

Give {n} fresh topic ideas. Each must be:
- true and verifiable from reputable sources (encyclopedias, museums, major newspapers, academic sources)
- explainable in under 50 seconds as a tiny cartoon story with 1-3 characters
- built around a 'wait, that's real?' moment
- not about tragedy, gore, politics, real living private people, or medical advice
- NOT one of the internet's most over-told stories (e.g. the Great Emu War, the 1904 Olympic marathon, Napoleon's height, the dancing plague, Molasses Flood). Dig for lesser-known but well-documented stories.
- add "familiarity": 1-10 (10 = everyone has seen a video about this)

Return JSON: {{"ideas":[{{"topic":"...","hook":"first line, under 12 words","why_surprising":"...","story_potential":1-10,"visual_potential":1-10,"factual_confidence":1-10,"familiarity":1-10,"key_source":"where this is documented"}}]}}"""}]
    ideas = chat(msgs)["ideas"]
    for i in ideas:
        i["score"] = i.get("story_potential", 0) + i.get("visual_potential", 0) + 1.5 * i.get("factual_confidence", 0) - 0.8 * i.get("familiarity", 5)
    return sorted(ideas, key=lambda x: -x["score"])


def write_script(brand, idea):
    lo, hi = brand["target_seconds"]
    words = (int(lo * 2.6), int(hi * 2.6))
    msgs = [{"role": "system", "content": "You write and direct short animated explainer videos. You are precise about facts and funny about everything else."},
            {"role": "user", "content": f"""Write a YouTube Short for this topic.
TOPIC: {idea['topic']}
Suggested hook: {idea.get('hook','')}
Tone: {brand['tone']}

NARRATION RULES
- {words[0]}-{words[1]} words total. One narrator (voiceover), no character dialogue.
- Line 1 is the hook: under 12 words, creates instant curiosity. Never start with "Did you know".
- Then: set up a tiny story with a character, escalate, reveal the surprising true fact, end with a punchy twist or callback. No filler, no "in this video", no "like and subscribe".
- No parentheses, brackets, emojis or abbreviations in narration (it is read aloud and shown as captions).
- Every factual claim must be accurate. Spell real people's names exactly as major sources do. If a number or date is uncertain, phrase it safely ("about", "around").
- Each scene = ONE short sentence (max ~16 words), so visuals change every 2-4 seconds. 9-15 scenes.

VISUAL DIRECTION (use ONLY these building blocks)
sets: {SETS}
character types: {CHARACTERS}
actions: {ACTIONS}
expressions: {EXPRESSIONS}
props: {PROPS}   (train/ship/plane/tank are BIG: place them in the background, z <= -3; the "platform" set already has a train; sign/board/note take "text"; icon takes an emoji "text"; note/phone can be held via "held_by")
cameras: {CAMS}  (yaw -30..30 degrees for variety; "over" = top-down)
Stage coordinates: x from -2.5 (screen left) to 2.5 (screen right), z from -2 (back) to 1.5 (front). Characters ~0.9 apart minimum.
Facing: "camera", "left", "right", "tl", "tr", "away".
Each actor has "actions": a list of {{"do": action, "on": "the EXACT word from this scene's narration when it should start", "expr": optional expression, "to": [x,z] only for walk/run/sprint/sneak/carry/zombie}}. The first action may omit "on" (it starts with the scene). FACES CARRY THE COMEDY: give every reaction a specific "expr" (e.g. annoyed, deadpan, furious, suspicious, smug, laugh), not just happy/sad. Prefer natural body language: fold_arms (annoyed/waiting), shake_head (no), nod (yes), phone, eat, throw, sit_talk (sitting conversation), fall/knockback (accidents).
TIMING IS EVERYTHING: the action must happen ON the word that describes it ("...he FELL" -> {{"do":"fall","on":"fell"}}; "...and the crowd CHEERED" -> cheer on "cheered"). Same for props ("appear_on": word), extra camera cuts (shots: {{"cam":"close","on": word}}), the big label ("label_on": word) and the sound effect ("sfx_on": word).
DIRECTING RULES (very important for quality):
- SHOW THE SUBJECT: every scene must visibly contain the thing the narration talks about (an animal prop, vehicle prop, sign/board/screen with text, or an "icon" prop with an emoji, e.g. {{"type":"icon","text":"🕊️","x":0.8,"y":1.6,"z":0}}). Never leave a scene with only a character standing around.
- VARIETY: use at least 4 different sets across the video, and never the same set more than 3 scenes in a row.
- ACTION: every actor should DO what the line says, on the word that says it. Use 2-3 actions per actor in most scenes (e.g. walk in, then react on the key word).
- ACT IT OUT LITERALLY. A viewer with the sound off should understand the line from the picture. Pick the action whose MEANING matches the line:
  arriving/leaving -> walk or run with "to"; escaping/chasing -> sprint; talking/explaining/announcing -> talk; on a call -> phone;
  agreeing -> nod; refusing/denying/"no" -> shake_head; waiting/unimpressed/skeptical -> fold_arms; confused/wondering -> think;
  "didn't know"/"no idea" -> shrug; mistake/embarrassment -> facepalm; surprise/reveal -> shocked; success/celebration -> cheer;
  greeting -> wave; showing/blaming -> point; accident/collapse/defeat -> fall or knockback; apology/confession -> bow;
  getting/grabbing -> pickup; giving up/rage -> throw; meeting/office/interview -> sit_talk at a desk; eating/drinking -> eat; work -> kneel or interact.
  NEVER use dance, cheer, wave or jump unless the line is literally about dancing, celebrating, greeting or jumping.
- INTERACTION: when the line involves more than one person (readers, crowds, rivals, a reporter and a scientist) show two characters reacting to each other (facing "tr"/"tl").
- A gesture (shocked, point, shrug, facepalm, wave, cheer, bow) lasts about 2 seconds, then the character returns to what they were doing; follow it with talk/idle/fold_arms as needed.
- Sitting: an actor with sit/sit_talk gets a chair automatically, do NOT add one. Don't put a desk where a character stands.
- FRAMING: prefer "medium" and "close"; use "wide" at most twice and "over" at most once. Put the main actor near x=0 and the subject prop 0.8-1.2 to one side, and set the shot target to the main actor.
- DISTINCT CHARACTERS: different people must look different. Give each actor its own "colors" override, e.g. {{"body":"#2e86de"}} or {{"body":"#27ae60","hair":"curly","hairColor":"#d4a017"}}, and/or different types. Hair styles: {HAIR_STYLES}. Real people's skin tones: use "skin" in colors ("light","tan","brown","dark") where historically appropriate.
- Don't put "cheer", "wave" or "shrug" in a "close" shot (arms get cut off); use "medium" for big gestures.
- Props may use "appear_on": word to pop in exactly when they're mentioned, great for reveals.
Keep the same character ids/types across scenes for continuity. Vary cameras (don't repeat the same shot twice in a row). Use the "label" field (max 4 words, big on-screen text) on 2-4 key moments only.
"emphasis": 1-2 words from that scene's narration to highlight in captions.
"sfx": one of pop, whoosh, ding, boing, thud, tick, cash, none.

Return JSON:
{{"title":"<60 chars, curiosity-driven, honest",
"scenes":[{{"narration":"...","emphasis":["..."],"set":"...","set_text":"optional text for station/lab/classroom signs",
  "actors":[{{"id":"a","type":"...","x":0,"z":0,"facing":"camera","actions":[{{"do":"walk","to":[0.3,0]}},{{"do":"shocked","on":"word","expr":"shocked"}}]}}],
  "props":[{{"type":"sign","x":1.2,"z":-0.5,"text":"...","appear_on":"word"}}],
  "shots":[{{"cam":"medium","yaw":10,"target":"a"}},{{"cam":"close","on":"word","target":"a"}}],
  "label":"", "label_on":"word", "sfx":"pop", "sfx_on":"word"}}],
"description":"2-3 sentence YouTube description incl. the key fact (do not name specific publications)",
"caption":"Instagram caption, 1-2 lines",
"hashtags":["#..."],
"claims":[{{"claim":"each factual claim in the narration","source":"specific reputable source"}}]}}"""}]
    return chat(msgs, temperature=0.85)


def direct_review(script):
    """A second pass by a 'director': does what we SEE match what we HEAR, in every scene? Fixes actions, props, faces."""
    scenes = [{k: sc.get(k) for k in ("narration", "set", "actors", "props", "shots", "label", "label_on")} for sc in script["scenes"]]
    msgs = [{"role": "user", "content": f"""You are the animation director of a YouTube Short. Check each scene: with the sound OFF, would a viewer understand the narration from what the characters DO, their faces, and the props?
Allowed actions: {ACTIONS}
Allowed expressions: {EXPRESSIONS}
Allowed props: {PROPS}
Fix every scene where the action, face or props don't match the narration's meaning (e.g. dancing on a line about sales figures, waving on a line about creatures, an idle character on a dramatic line).
Rules: keep "on" words exactly as they appear in that scene's narration; gestures (shocked, point, shrug, facepalm, wave, cheer, bow) only on the word they illustrate; walk/run/sprint need "to":[x,z];
never use dance/cheer/wave/jump unless the line is literally about that; keep characters at least 0.8 apart in x; show the subject with a prop (icon with an emoji is fine, it floats in the air);
do not add chairs (sitting actors get one automatically). Keep narration, set and character ids/types unchanged.
Scenes:
{json.dumps(scenes, ensure_ascii=False)}
Return JSON: {{"notes":["one line per scene you changed, saying why"],"scenes":[the same number of scenes, each with "actors","props","shots","label","label_on"]}}"""}]
    r = chat(msgs, temperature=0.3)
    new = r.get("scenes") or []
    if len(new) == len(script["scenes"]):
        for sc, nw in zip(script["scenes"], new):
            for k in ("actors", "props", "shots", "label", "label_on"):
                if nw.get(k) is not None: sc[k] = nw[k]
    script["_direction_notes"] = r.get("notes", [])
    return script


def fact_check(script):
    narration = " ".join(s["narration"] for s in script["scenes"])
    msgs = [{"role": "system", "content": "You are a strict, skeptical fact-checker for an educational channel."},
            {"role": "user", "content": f"""Check every factual claim in this narration. Be strict about numbers, dates, names, causation and exaggeration.
NARRATION: {narration}
CLAIMED SOURCES: {json.dumps(script.get('claims', []))}

Return JSON: {{"verdicts":[{{"claim":"...","verdict":"correct|exaggerated|wrong|unverifiable","explanation":"...","fix":"safer accurate wording or empty"}}],
"overall":"pass|fix|reject"}}
Use "reject" only if the core premise of the story is false."""}]
    return chat(msgs, temperature=0.2)


def apply_fixes(script, check):
    bad = [v for v in check["verdicts"] if v["verdict"] in ("exaggerated", "wrong", "unverifiable") and v.get("fix")]
    if not bad:
        return script
    msgs = [{"role": "user", "content": f"""Revise ONLY the narration lines needed so every claim is accurate, keeping tone, length and scene count identical.
Keep it FUN: the first line must stay a punchy curiosity hook (under 12 words) that does NOT give away the ending. Prefer the smallest wording change (e.g. add "about", swap one word). Never turn a joke into a dry disclaimer.
Problems: {json.dumps(bad)}
Script scenes: {json.dumps([s['narration'] for s in script['scenes']])}
Return JSON: {{"narrations":["one string per scene, same order and count"]}}"""}]
    new = chat(msgs, temperature=0.3)["narrations"]
    if len(new) == len(script["scenes"]):
        for s, n in zip(script["scenes"], new):
            s["narration"] = n
    return script


def validate(script):
    """Clamp anything outside the renderer vocabulary so a bad LLM answer can't break a render."""
    problems = []
    for i, s in enumerate(script["scenes"]):
        if s.get("set") not in SETS: problems.append(f"scene {i}: set {s.get('set')}"); s["set"] = "studio"
        for a in s.get("actors", []):
            if a.get("type") not in CHARACTERS: problems.append(f"scene {i}: type {a.get('type')}"); a["type"] = "person"
            a["x"] = max(-2.5, min(2.5, float(a.get("x", 0)))); a["z"] = max(-2, min(1.5, float(a.get("z", 0))))
            for act in a.get("actions", []) or []:
                if act.get("do") not in ACTIONS: problems.append(f"scene {i}: action {act.get('do')}"); act["do"] = "idle"
                if act.get("expr") and act["expr"] not in EXPRESSIONS: act.pop("expr")
        s["props"] = [p for p in s.get("props", []) if p.get("type") in PROPS]
        actors = s.get("actors", [])
        held = {p.get("held_by") for p in s["props"] if p.get("held_by")}
        for a in actors:
            acts = a.get("actions") or []
            for act in acts:
                # moving on the spot looks broken: give every walk/run a destination
                if act.get("do") in MOVING and not act.get("to"):
                    d = {"right": 1, "left": -1}.get(a.get("facing"), 1 if a["x"] < 0 else -1)
                    act["to"] = [max(-2.2, min(2.2, a["x"] + 1.1 * d)), a["z"]]; problems.append(f"scene {i}: gave {act['do']} a destination")
                # "hold" with nothing in the hand is just an odd pose
                if act.get("do") == "hold" and a.get("id") not in held:
                    act["do"] = "talk"; problems.append(f"scene {i}: hold without a prop -> talk")
            # full side profiles / backs to camera hide the faces that carry the comedy:
            # turn people only three-quarters toward each other (walks still face where they go)
            f0 = a.get("facing")
            a["facing"] = {"right": "tr", "left": "tl", "away": "camera"}.get(f0, f0) if isinstance(f0, str) else f0
            if isinstance(f0, (int, float)): a["facing"] = max(-40, min(40, f0))
            if a["facing"] != f0: problems.append(f"scene {i}: {a.get('id')} facing {f0} -> {a['facing']}")
        # people need room: at least 0.75 apart side to side (or clearly in front/behind)
        actors.sort(key=lambda a: a["x"])
        for k in range(1, len(actors)):
            a, b = actors[k - 1], actors[k]
            if abs(b["z"] - a["z"]) < 0.6 and b["x"] - a["x"] < 0.75:
                b["x"] = round(a["x"] + 0.75, 2); problems.append(f"scene {i}: spread actors apart")
        if actors and actors[-1]["x"] > 2.5:
            shift = actors[-1]["x"] - 2.5
            for a in actors: a["x"] = round(a["x"] - shift, 2)
        # huge props must sit behind the actors (a 10 m train on top of people hides them)
        if s.get("set") == "platform": s["props"] = [p for p in s["props"] if p["type"] != "train"]
        for p in s["props"]:
            limit = {"train": -3.6, "ship": -2.5, "plane": -2.5, "tank": -1.2, "horse": -0.6, "cow": -0.6}.get(p["type"])
            if limit is not None and float(p.get("z", 0)) > limit:
                problems.append(f"scene {i}: moved {p['type']} back"); p["z"] = limit
        for sh in s.get("shots", []) or []:
            if sh.get("cam") not in CAMS: sh["cam"] = "medium"
            sh["yaw"] = max(-35, min(35, float(sh.get("yaw", 0) or 0)))
    return problems


def refresh_metadata(script):
    """After fixes/revisions, rewrite description, caption and claims so they match the final narration."""
    narration = " ".join(s["narration"] for s in script["scenes"])
    msgs = [{"role": "user", "content": f"""This is the FINAL narration of a YouTube Short (titled "{script['title']}"):
{narration}

Write metadata that matches it exactly. Do not add facts that are not in the narration. Spell names exactly as in the narration.
Do NOT name specific publications, archives or websites in the description (we have not verified them). The "source" field is only a SUGGESTION of where a human should verify the claim.
Return JSON: {{"description":"2-3 sentences","caption":"Instagram caption, 1-2 lines",
"hashtags":["5-8 relevant hashtags"],"claims":[{{"claim":"each factual claim, quoted from the narration","source":"specific reputable source"}}]}}"""}]
    m = chat(msgs, temperature=0.4)
    for k in ("description", "caption", "hashtags", "claims"):
        if m.get(k): script[k] = m[k]
    return script
