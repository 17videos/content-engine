"""Script writing for the non-fact brands: comedy skits (relatable / relationship) and twist-ending fiction.

A script line here can be spoken by the narrator or by a character (dialogue, each character has its own voice),
or be a text message shown in a phone chat overlay. The shape after writing is the same as the facts pipeline:
script["scenes"] = [{"narration": text, "speaker": id|None, "chat": {...}|None}, ...] so staging, validation,
rendering and QC are shared.
"""
import json, re
from script_gen import ask, _word_budget, CHARACTERS, HATS, HAIR_STYLES

# ---------------------------------------------------------------- craft notes per genre
CRAFT = {
"comedy": """COMEDY RULES
1. PREMISE IN LINE 1: a specific, instantly recognisable situation, stated as a hook (under 12 words). "POV:" framing is welcome.
   Good: "POV: you said 'I'm fine' and now it's a war." Bad: "Relationships can be hard."
2. ONE GAME: pick one funny pattern (the escalating lie, the over-reaction, the literal interpretation, the petty revenge,
   the translation of what was said vs what was meant) and play it 3 times, each bigger than the last.
3. SPECIFICITY IS FUNNY: real brand-free objects, exact times ("2:47am"), exact amounts, exact words people actually text.
4. CHARACTER: the recurring characters react in their established personalities. Reactions are jokes too (a 3-word deadpan line).
5. TURN + BUTTON: the last 2 lines flip it (the twist, the reveal that the narrator is guilty too, the callback) and
   the final line is the most quotable line of the video. Never end on a moral or a summary.
6. At least 4 genuinely funny lines. Every line either sets up or pays off. Filler test: delete any line that could be in another video.
7. WRITTEN FOR THE EAR: short lines (max 14 words), conversational, contractions, how people really talk. No emojis in spoken lines
   (text messages may use 1 emoji). No numerals that read badly.
8. SHOWABLE: every line is something a toy-cartoon scene can show (a person doing something, with an object, in a place).""",

"fiction": """FICTION RULES (a 40-60 second story with a twist)
1. HOOK (line 1, under 12 words): an unsettling concrete image or rule that demands an explanation.
   Good: "Every night at 3am, my neighbour knocks exactly four times." Bad: "This is a scary story."
2. ONE PROTAGONIST, first person or close third, with a want and a growing unease.
3. ESCALATION: 3 beats, each stranger than the last. Plant 2 small clues the twist will explain (fair play: a re-watch reveals them).
4. TWIST: the second-last or last line recontextualises everything (who was really knocking, who is really dead, what the rule protected you from).
   The final line is short (under 9 words) and lands like a door closing. No "it was all a dream". No explaining the twist afterwards.
5. SENSORY SPECIFICS: sounds, times, objects. Dread comes from detail, not adjectives ("scary", "creepy", "terrifying" are banned).
6. DISTURBING BUT NON-GRAPHIC: no gore, no violence shown or described in detail, no self-harm, no real crimes, no real people.
   It is clearly fiction; never claim it is a true story.
7. Short lines (max 14 words), written for the ear, present tense is fine. Narrator lines; a character may speak 1-3 short lines.
8. SHOWABLE: every line is something a toy-cartoon scene can show (a person doing something, with an object, in a place).""",
}

GUARDRAILS = """CONTENT RULES (all brands): original ideas only; no real people, celebrities or brands; no hate or stereotypes about
protected groups (gender, race, religion, sexuality, disability, nationality); no harassment; nothing sexual; no minors in
romantic or edgy situations; never present fiction as a true story; nothing that makes abuse, stalking, controlling
behaviour or violence look desirable."""


def _brand_block(brand):
    cast = brand.get("cast", [])
    return f"""BRAND: {brand.get('name')} - {brand['niche']}
AUDIENCE: {brand['audience']}
TONE: {brand['tone']}
BRAND RULES: {brand.get('guardrails', '')}
RECURRING CAST (use them; you may add 1 extra character if the story needs it):
{json.dumps([{k: c[k] for k in ('id', 'name', 'personality') if k in c} for c in cast], ensure_ascii=False)}
FORMATS this brand uses: {json.dumps(brand.get('formats', []), ensure_ascii=False)}"""


# ---------------------------------------------------------------- 0. ideas
def genre_ideas(brand, avoid, n=8):
    msgs = [{"role": "system", "content": f"You are the head writer of '{brand.get('name')}', a hit short-form channel. You pitch premises that people send to their friends."},
            {"role": "user", "content": f"""{_brand_block(brand)}
Already made (do NOT repeat or closely resemble): {json.dumps(avoid, ensure_ascii=False)}

Pitch {n} fresh, ORIGINAL video premises across the brand's formats (mix them: at least 3 different formats).
Each premise: one specific situation with a clear comic game or twist, not a general topic.
Avoid the most over-done internet takes; find the specific, true-to-life angle.
{GUARDRAILS}
Return JSON: {{"ideas":[{{"topic":"one-line premise","format":"one of the brand formats","hook":"first line, under 12 words",
"game_or_twist":"the escalating pattern or the twist","relatability":1-10,"shareability":1-10,"originality":1-10,"visual_potential":1-10}}]}}"""}]
    ideas = ask(msgs, temperature=1.0).get("ideas") or []
    for i in ideas:
        g = lambda k: float(i.get(k) or 0)
        i["score"] = g("relatability") + 1.3 * g("shareability") + 1.2 * g("originality") + 0.6 * g("visual_potential")
    return sorted(ideas, key=lambda x: -x["score"])


# ---------------------------------------------------------------- 1. write
def _cast_rules():
    return f"""CAST: every character who appears (recurring cast first, copy their id/name/type/colors exactly; 1-4 total).
Extra characters: "id","name","role","type" (one of {CHARACTERS}),"colors" (keys body, shirt, tie, pants, hat (one of {HATS}), hatColor,
hair (one of {HAIR_STYLES}), hairColor, beard, skin ("light","tan","brown","dark")). Modern everyday clothes; no hard hats unless on a building site."""

def write_skit(brand, idea):
    words = _word_budget(brand)
    genre = brand.get("genre", "comedy")
    fmt = idea.get("format", "")
    chat_help = ""
    if "text" in fmt.lower() or "chat" in fmt.lower():
        chat_help = """TEXT-MESSAGE FORMAT: most lines are text messages shown as phone bubbles and read aloud in the sender's voice
(set "chat": true and "speaker" to the sender). Set "phone_owner" to the character whose phone we see (their messages are the blue 'sent' bubbles).
Messages are short and real (lowercase is fine, 1 emoji max). The narrator may add 1-3 deadpan lines between messages. The twist arrives as the last message or the line after it."""
    msgs = [{"role": "system", "content": f"You are the head writer of '{brand.get('name')}'. Merciless about boring lines, generous with specific detail."},
            {"role": "user", "content": f"""Write a YouTube Short / Reel / TikTok script.
PREMISE: {idea.get('topic')}
FORMAT: {fmt}
HOOK idea (improve it): {idea.get('hook', '')}
GAME / TWIST: {idea.get('game_or_twist', '')}
{_brand_block(brand)}
Length: {words[0]}-{words[1]} spoken words in total, 9-14 lines.

{CRAFT['fiction' if genre == 'fiction' else 'comedy']}
{chat_help}
{GUARDRAILS}

Each line is ONE scene. "speaker" is "narrator" or a cast id (that character says the line in their own voice; dialogue lines are what the
character actually says, no "he said" tags). Mix narrator and dialogue as the format needs.
Before writing, plan the game/twist and which lines are the jokes or clues.

{_cast_rules()}

Return JSON:
{{"title":"<60 chars, curiosity-driven, honest",
"plan":{{"game_or_twist":"...","beats":["...","...","..."],"jokes_or_clues":[{{"line":0,"note":"..."}}],"ending":"..."}},
"phone_owner":"cast id or null",
"lines":[{{"speaker":"narrator","text":"...","chat":false}}],
"cast":[{{"id":"...","name":"...","role":"...","type":"...","colors":{{}}}}],
"description":"2-3 sentence description (say it is a fictional skit/story)",
"caption":"Instagram/TikTok caption, 1-2 lines, invites comments",
"hashtags":["#..."]}}"""}]
    r = ask(msgs, temperature=0.95)
    lines = [l for l in (r.get("lines") or []) if isinstance(l, dict) and str(l.get("text", "")).strip()]
    if len(lines) < 9:   # too short to be a 30+ s video: ask once more with the count spelled out
        msgs.append({"role": "assistant", "content": json.dumps(r, ensure_ascii=False)})
        msgs.append({"role": "user", "content": f"That is only {len(lines)} lines. Rewrite it as 10-13 lines (max 14 words each), same premise and JSON format."})
        r2 = ask(msgs, temperature=0.9)
        l2 = [l for l in (r2.get("lines") or []) if isinstance(l, dict) and str(l.get("text", "")).strip()]
        if len(l2) > len(lines): r, lines = {**r, **{k: v for k, v in r2.items() if v}}, l2
    if len(lines) < 5:
        raise RuntimeError(f"write_skit returned {len(lines)} lines")
    chat_ok = "text" in fmt.lower() or "chat" in fmt.lower()
    if not chat_ok:
        for l in lines: l["chat"] = False
    script = {k: r.get(k) for k in ("title", "description", "caption", "hashtags")}
    script["claims"] = []
    script["phone_owner"] = r.get("phone_owner")
    script["cast"] = _merge_cast(brand, r.get("cast") or [])
    script["scenes"] = _lines_to_scenes(lines, script)
    script["_story_plan"] = r.get("plan") or {}
    script["_story_first_draft"] = [_fmt_line(s) for s in script["scenes"]]
    script["_genre"] = genre
    return script

def _merge_cast(brand, cast):
    """Recurring characters keep their brand look and voice whatever the model wrote."""
    rec = {c["id"]: c for c in brand.get("cast", [])}
    out, seen = [], set()
    for c in cast:
        if not isinstance(c, dict) or not c.get("id"): continue
        base = rec.get(c["id"])
        out.append({**c, **{k: base[k] for k in ("name", "type", "colors", "voice") if k in base}} if base else c); seen.add(c["id"])
    return out

def _lines_to_scenes(lines, script):
    ids = {c["id"] for c in script["cast"]}
    owner = script.get("phone_owner")
    out = []
    for l in lines:
        sp = l.get("speaker") if l.get("speaker") in ids else None
        text = re.sub(r"\s*[\(\[][^\)\]]*[\)\]]\s*", " ", str(l["text"])).strip()   # "(eating cereal)" is a stage direction, not a line
        text = re.sub(r"\s+", " ", text) or str(l["text"]).strip()
        sc = {"narration": text, "speaker": sp}
        if l.get("chat") and sp:
            name = next((c.get("name", sp) for c in script["cast"] if c["id"] == sp), sp)
            sc["chat"] = {"side": "right" if sp == owner else "left", "name": name}
        out.append(sc)
    return out

def _fmt_line(s):
    return f"{s.get('speaker') or 'narrator'}{' [text]' if s.get('chat') else ''}: {s['narration']}"


# ---------------------------------------------------------------- 2. punch-up (score, rewrite, keep best)
KEYS = {"comedy": ("hook", "laughs", "specificity", "character", "ending"),
        "fiction": ("hook", "tension", "clues", "twist", "ending")}

def _score_rewrite(brand, script):
    genre = brand.get("genre", "comedy"); keys = KEYS["fiction" if genre == "fiction" else "comedy"]
    lines = [_fmt_line(s) for s in script["scenes"]]
    msgs = [{"role": "system", "content": "You are a tough script editor for viral short-form video. An 8 means 'I'd watch to the end and send it to a friend'. Most first drafts are 5-6."},
            {"role": "user", "content": f"""{_brand_block(brand)}
{CRAFT['fiction' if genre == 'fiction' else 'comedy']}
{GUARDRAILS}
SCRIPT (speaker: line):
{json.dumps(dict(enumerate(lines)), ensure_ascii=False)}

1. Score {list(keys)} from 1-10 with a one-line reason each. Be honest and harsh.
2. Rewrite the script to fix the weakest points: sharper hook, funnier/stranger specifics, a stronger final line. Keep the premise,
   the format, the cast and roughly the same length (9-14 lines). Keep each line's "speaker" (the cast id who says it, or "narrator")
   and "chat" flag: a dialogue line stays with its character, a text message stays a text message. No stage directions in brackets.
Return JSON: {{"scores":{{"{keys[0]}":{{"score":7,"why":"..."}}}},"lines":[{{"speaker":"narrator","text":"...","chat":false}}],"title":"(improved if needed)"}}"""}]
    r = ask(msgs, temperature=0.7)
    sc = {k: float((r.get("scores") or {}).get(k, {}).get("score", 0) if isinstance((r.get("scores") or {}).get(k), dict) else (r.get("scores") or {}).get(k, 0) or 0) for k in keys}
    return sc, r

def punch(brand, script, rounds=1, log=print):
    """Score the draft; while any score < 8, take the editor's rewrite and score that. Keep the best-scoring version."""
    versions = []
    cur = script
    for rnd in range(rounds + 1):
        scores, r = _score_rewrite(brand, cur)
        versions.append((scores, json.loads(json.dumps(cur))))
        log(f"   punch-up round {rnd}: " + " ".join(f"{k}={v:g}" for k, v in scores.items()))
        if scores and min(scores.values()) >= 8 or rnd == rounds:
            break
        new_lines = [l for l in (r.get("lines") or []) if isinstance(l, dict) and str(l.get("text", "")).strip()]
        nxt = json.loads(json.dumps(cur)); nxt["scenes"] = _lines_to_scenes(new_lines, nxt) if new_lines else []
        shape = lambda s: (sum(1 for x in s["scenes"] if x.get("speaker")), sum(1 for x in s["scenes"] if x.get("chat")))
        if len(new_lines) < max(8, len(cur["scenes"]) - 2) or shape(nxt)[0] < shape(cur)[0] * 0.7 or shape(nxt)[1] < shape(cur)[1] * 0.7:
            log(f"   punch-up round {rnd}: rewrite dropped lines/speakers/messages, keeping the previous version"); break
        cur = nxt
        if r.get("title"): cur["title"] = r["title"]
    best_scores, best = max(versions, key=lambda v: (min(v[0].values() or [0]), sum(v[0].values())))
    best["_story_scores"] = {"final": best_scores, "rounds": [v[0] for v in versions]}
    best["_story_revised"] = best is not versions[0][1]
    return best


# ---------------------------------------------------------------- 3. content check (instead of a fact-check)
def content_check(brand, script):
    """Platform-safety and brand-rules check. Returns the script with offending lines rewritten (or raises on a bad premise)."""
    lines = [_fmt_line(s) for s in script["scenes"]]
    msgs = [{"role": "system", "content": "You are a strict standards-and-practices reviewer for YouTube, Instagram and TikTok. Edgy comedy is fine; hate, harassment and harm are not."},
            {"role": "user", "content": f"""BRAND RULES: {brand.get('guardrails', '')}
{GUARDRAILS}
Also check: would YouTube's advertiser-friendly guidelines or TikTok's community guidelines likely restrict it? Does it present fiction as fact?
TITLE: {script.get('title')}
DESCRIPTION: {script.get('description')}
SCRIPT:
{json.dumps(dict(enumerate(lines)), ensure_ascii=False)}
Return JSON: {{"overall":"pass|fix|reject","issues":[{{"line":3,"problem":"...","replacement":"the rewritten line text only (keep the joke if possible)"}}],
"title_fix":"or empty","description_fix":"or empty"}}"""}]
    r = ask(msgs, temperature=0.2)
    log = []
    for it in r.get("issues") or []:
        try: i = int(it.get("line"))
        except (TypeError, ValueError): continue
        if 0 <= i < len(script["scenes"]) and str(it.get("replacement", "")).strip():
            log.append({"line": i, "before": script["scenes"][i]["narration"], "after": it["replacement"].strip(), "why": it.get("problem")})
            script["scenes"][i]["narration"] = it["replacement"].strip()
    if r.get("title_fix"): script["title"] = r["title_fix"]
    if r.get("description_fix"): script["description"] = r["description_fix"]
    script["_factcheck"] = {"overall": r.get("overall", "pass"), "kind": "content", "issues": r.get("issues", [])}
    script["_fix_log"] = log
    return script


# ---------------------------------------------------------------- 4. text-message staging (deterministic)
REACTIONS = {"shocked", "facepalm", "think", "shrug", "angry", "fold_arms", "shake_head", "nod", "point", "sad", "cheer", "flinch", "fall", "knockback"}

def stage_chat(brand, script):
    """A texting video reads best when each person stays in THEIR place (owner at home, the other in their own room),
    holding a phone and reacting, while the bubbles appear on screen. The model tends to jump to a new random set on
    every message, so chat scenes are staged here by rule, keeping the model's facial expression and reaction gesture."""
    owner = script.get("phone_owner")
    places = brand.get("chat_sets", {"owner": "home", "other": "kitchen"})
    cast = {c["id"]: c for c in script.get("cast", [])}
    for s in script["scenes"]:
        if not s.get("chat") or not s.get("speaker"): continue
        sp = s["speaker"]
        old = next((a for a in s.get("actors", []) if a.get("id") == sp), {})
        acts = [a for a in old.get("actions", []) if a.get("do") in REACTIONS]
        expr = next((a.get("expr") for a in old.get("actions", []) if a.get("expr")), "neutral")
        actions = [{"do": "idle", "expr": expr}] + [{**a, "expr": a.get("expr", expr)} for a in acts[:1]]
        c = cast.get(sp, {})
        s["set"] = places["owner"] if sp == owner else places["other"]
        s["actors"] = [{"id": sp, "type": c.get("type", old.get("type", "person")), "colors": c.get("colors", old.get("colors", {})),
                        "x": 0, "z": 0.3, "facing": "camera", "actions": actions}]
        s["props"] = [{"type": "phone", "held_by": sp}]
        s["shots"] = [{"cam": "medium", "target": sp}]
        s.pop("label", None)
    return script
