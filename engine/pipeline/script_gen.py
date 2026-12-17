"""Script stage: topic ideas -> STORY (narration only) -> punch-up (comedy + story editor)
-> fact-check -> STAGING (visual direction written for the final narration) -> director review -> validate.

Order matters: the pictures are written last, so every word cue ("on": "fell") exists in the narration
the voice will actually read."""
import json, re, difflib, math
from pathlib import Path
from llm import chat

ENGINE = Path(__file__).resolve().parent.parent

def _js_keys(file, obj):
    try:
        src = (ENGINE / "renderer" / file).read_text()
        block = src.split(f"export const {obj} = {{", 1)[1]
    except (OSError, IndexError):
        return []
    depth, keys = 1, []
    # top-level keys of the object literal
    for m in re.finditer(r"[{}]|^\s{2}([a-z_0-9]+):", block, re.M):
        tok = m.group(0)
        if tok == "{": depth += 1
        elif tok == "}":
            depth -= 1
            if depth == 0: break
        elif depth == 1 and m.group(1): keys.append(m.group(1))
    return keys

CHARACTERS = _js_keys("characters.js", "PRESETS")
SETS = list(dict.fromkeys(_js_keys("sets.js", "SETS") + _js_keys("sets_extra.js", "EXTRA_SETS")))
PROPS = list(dict.fromkeys(_js_keys("sets.js", "PROPS") + _js_keys("props_extra.js", "EXTRA_PROPS")))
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
def _hat_names():
    try:
        src = (ENGINE / "renderer" / "characters.js").read_text()
        body = src[src.index("export function addHat"):]
        body = body[:body.index("\n}\n")]
        return re.findall(r"case '([a-z_]+)':", body) or ["cap", "tophat", "fedora", "crown"]
    except (OSError, ValueError):
        return ["cap", "tophat", "fedora", "crown"]
EXPRESSIONS = _expr_names()
HATS = _hat_names()
MOVING = {"walk", "walk_formal", "run", "sprint", "sneak", "carry", "zombie", "swim"}
HAIR_STYLES = _js_list("toy_hair.js", "HAIR_STYLES", ["bald", "short", "long"])
NUMWORDS = {w: i for i, w in enumerate("zero one two three four five six seven eight nine ten eleven twelve".split())} | \
    {"twenty": 20, "thirty": 30, "forty": 40, "fifty": 50, "hundred": 100, "thousand": 1000}
# sets the writers ask for that don't exist -> the closest real one
SET_FALLBACK = {"factory": "market", "shop": "market", "pub": "tavern", "inn": "tavern", "bar": "tavern", "cemetery": "graveyard",
                "church": "graveyard", "court": "courtroom", "palace": "mansion_hall", "castle": "mansion_hall", "bedroom": "home",
                "living_room": "parlour", "drawing_room": "parlour", "newspaper": "newsroom", "school": "classroom", "road": "street"}
CAMS = ["wide", "medium", "close", "low", "two", "over"]


def _parse_loose(txt):
    """Parse a JSON answer that may be fenced, or split into several objects (merged: lists are concatenated)."""
    dec, out, i = json.JSONDecoder(), {}, 0
    txt = str(txt)
    while True:
        i = txt.find("{", i)
        if i < 0: break
        try:
            obj, end = dec.raw_decode(txt, i)
        except ValueError:
            i += 1; continue
        if isinstance(obj, dict):
            for k, v in obj.items():
                if isinstance(v, list) and isinstance(out.get(k), list): out[k] += v
                else: out.setdefault(k, v)
        i = end
    if not out: raise ValueError("no JSON object in answer")
    return out

def ask(msgs, temperature):
    """chat() in JSON mode; if every model returns unparseable JSON (e.g. two objects back to back), retry as text and parse loosely."""
    try:
        return chat(msgs, temperature=temperature)
    except RuntimeError as e:
        if "bad output" not in str(e): raise
        return _parse_loose(chat(msgs, json_mode=False, temperature=temperature))
# small things must be in a hand or on a surface, never lying on the floor (same sets the renderer uses)
def _js_set(name, default):
    try:
        src = (ENGINE / "renderer" / "props_extra.js").read_text()
        mm = re.search(r"export const " + name + r" = new Set\(\[([^\]]*)\]", src)
        return set(re.findall(r"'([a-z_]+)'", mm.group(1))) if mm else set(default)
    except OSError:
        return set(default)
SMALL_PROPS = _js_set("HANDHELD", ["note", "phone", "cup", "book", "flask", "trophy", "money"]) | _js_set("ON_SURFACE", []) | \
    {"money", "cash", "coin_bag", "cup", "wine_glass", "bottle", "letter", "newspaper", "note", "phone", "book", "candle", "scroll"}
FREESTANDING = _js_set("FREESTANDING", ["umbrella", "flag"])
SURFACES = _js_set("SURFACES", ["desk", "table"])


# ---------------------------------------------------------------- ideas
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


# ---------------------------------------------------------------- 1. story (narration only)
def _word_budget(brand):
    lo, hi = brand["target_seconds"]
    return int(lo * 2.6), int(hi * 2.6)

STORY_CRAFT = """STORY RULES (this is a tiny STORY, not an encyclopedia entry)
1. PROTAGONIST. Build the video around ONE named person the viewer follows from start to end.
   - Look hard for a REAL documented person first: someone who did the job, paid for it, invented it, banned it, mocked it or wrote about it
     (an inventor, a customer, an official, a famous writer, a record-breaker). A real person makes the best protagonist.
   - Otherwise invent a specific everyman with a name, a job and a situation ("Meet Arthur, a Victorian draper with a very bad tooth")
     and frame him clearly as illustrative ("Meet...", "Say you're...", "Picture a grocer called..."). Never present an invented person as a historical record.
     Use a plain name that fits their class (no invented titles like "Lord Thomas").
2. WANT + STAKES. By line 3 the viewer knows what the protagonist wants and what goes wrong if they fail (shame, ruin, prison, losing the girl, losing the bet...).
3. ESCALATION. 2-3 beats, each bigger or weirder than the last. EVERY line adds a NEW concrete detail: a number, a price, a name, an object, a place, a rule.
   Filler test: if a line could appear in a video about a different topic, it is filler. Delete it.
   Concrete details must be TRUE: real prices, numbers, names, rules and objects from the sources. For an invented everyman you may invent his
   name, job, feelings and reactions, but NEVER historical numbers, prices, events or quotes. If you don't know the real number, use a true
   concrete object, place or rule instead of a made-up number.
4. TURN + PAYOFF. The last two lines deliver a twist or callback that pays off the hook: an irony, a consequence for the protagonist, his reaction,
   or a TRUE modern echo. Build the payoff on a real fact (how the custom ended, a famous person's real reaction, a real consequence),
   not on an invented event. The final line is the funniest or most quotable line of the video. Endings that work:
   (a) the callback: the hook's image comes back with a new meaning; (b) the ironic true consequence, told as a punchline
   (she was replaced by a machine that goes "ding"); (c) the reaction button: the last fact, then a 2-5 word deadpan line ("Arthur did not blink.").
   The last line must NOT be a summary that starts with "Now", "Today", "Eventually", "Finally", "In the end" or "And that's why". Never end on a summary or a moral
   ("And that's why...", "History is wild", "Talk about...").
5. JOKES. At least 3 genuinely funny lines, spread across the video (not all at the end). Use these devices:
   - the specific absurd detail (the real price, the oddly precise rule, the ridiculous job title)
   - deadpan understatement ("Arthur paid. Arthur did not ask questions.")
   - rule of three (two normal items, then an absurd one)
   - a modern comparison ("basically Victorian Uber, but for crying")
   - a character reaction beat (what the protagonist does or feels, in a few words)
   - a callback to an earlier line or to the hook
   The comedy comes from the TRUE facts and the protagonist's reaction. Never invent a fact for a laugh.
6. WRITTEN FOR THE EAR. Short, concrete, active verbs, present tense is fine. Talk to the viewer like a funny friend.
   No parentheses, brackets, emojis, abbreviations or numerals that read badly (write "forty pounds", "1840s" is fine).
   Banned: "Did you know", "in this video", "imagine a world", "little did they know", "fast forward", "but that's not all", "let's dive in", "buckle up",
   "showing off", "it turns out", vague words like "things", "stuff", "people back then", "society".
7. FORMAT. Line 1 is the hook: under 12 words, a weird concrete image or claim that raises a question without giving away the answer.
   Strong hooks: a ridiculous true job or purchase stated flatly ("In 1806, a man shipped ice to the tropics."), a contradiction
   ("This man got rich selling something that melts."), or the viewer in the story ("You're about to pay a stranger to ..."). Weak hooks: a summary of the whole video.
   Each line is ONE scene, max 16 words. 11-13 lines is the sweet spot (never fewer than 10).
   Shape: line 0 hook / lines 1-2 meet the protagonist, his want and stakes / lines 3-9 three escalation beats, each = a true fact line
   followed by a joke or reaction line / last 2-3 lines the turn and the payoff.
8. SHOWABLE. Every line must be something a toy-cartoon scene can show: a person doing something with an object in a place.
   "Society valued status" is not showable; "Arthur counts the carriages outside his neighbour's house" is.

A COMPLETE EXAMPLE of the craft (different topic; copy the STRUCTURE and DEVICES, never these facts):
  0 In 1806, a Boston man tried to sell ice in the Caribbean.            [hook: absurd true plan, raises "why?"]
  1 Meet Frederic Tudor. Twenty-two, rich family, very bad idea.          [protagonist + rule of three]
  2 He fills a ship with frozen pond ice and sails for Martinique.        [want, concrete objects and place]
  3 A Boston newspaper reports it in two words: "No joke."               [true absurd detail]
  4 Nobody on the island has ever bought ice. Nobody wants to start.     [stakes, deadpan repetition]
  5 Meanwhile, the cargo is doing what ice does best.                     [understatement joke]
  6 Frederic loses a fortune and lands in debtors' prison.                [escalation: the low point]
  7 So he packs the ice in sawdust and hands out free cold drinks.        [turn: true clever fix]
  8 Basically a free trial. The bartenders are hooked.                    [modern comparison]
  9 By 1833 his ice survives four months at sea to reach India.           [escalation: bigger, specific]
 10 Newspapers stop joking and start calling him the Ice King.            [payoff: callback to "No joke"]
 11 Frederic Tudor: still not funny. Just very, very rich.                 [button: 6 deadpan words]"""

def _cast_spec():
    return f"""CAST: every character who appears (protagonist first; 1-4 total). For each:
  "id" (short lowercase), "name", "role", "type" (one of {CHARACTERS}),
  "look" (one line: period costume and why, e.g. "wealthy Victorian gentleman: black frock suit, white shirt, black tie, top hat"),
  "colors": renderer overrides. Keys: body (suit/dress colour), shirt, tie, pants, hat (one of {HATS}), hatColor, hair (one of {HAIR_STYLES}), hairColor, beard (colour), skin ("light","tan","brown","dark").
  Dress people for their status and period: wealthy Victorians/Georgians get {{"hat":"tophat","tie":"#111111"}} and dark suits; workers get caps or no hat; royals use type "king".
  Make every character look different from the others (different body colours / hair / hats)."""

def research_facts(idea):
    """A fact sheet BEFORE writing: the true, documented, specific details a story can be built from.
    Bland scripts come from writing with nothing concrete to say; invented details come from the same gap."""
    msgs = [{"role": "system", "content": "You are a meticulous history researcher for a comedy-history channel. You only report what is well documented, and you say how sure you are."},
            {"role": "user", "content": f"""TOPIC: {idea['topic']}
Notes from the pitch (may contain errors, verify them): {idea.get('why_surprising', '')} / {idea.get('key_source', '')}

List the TRUE, well-documented specifics a storyteller could use. Prefer surprising, concrete, funny-in-themselves details:
real named people (who did it, who paid for it, who mocked it, famous fictional characters from period novels who did it, with the book),
real prices/wages and dates, the exact equipment and clothing, the oddly specific rules, what it looked like and sounded like,
the most absurd true detail, a famous real reaction or quote (only if you are sure of the wording), how the custom ended, and a true modern echo.
Also list COMMON MYTHS about this topic that a writer must NOT repeat.
Give 12-20 items: a story needs more true material than it uses. Rate each item's confidence 1-10 (10 = in every encyclopedia). Skip anything below 7.
Be careful with dates and company names: say "by the 1800s" rather than a precise year you are unsure of.

Return JSON: {{"facts":[{{"fact":"...","kind":"person|number|object|rule|look|quote|ending|modern|absurd","confidence":9,"source":"..."}}],
"best_protagonists":["a real person (or a clearly illustrative everyman) the story could follow, with why"],
"myths":["..."]}}"""}]
    r = ask(msgs, temperature=0.2)
    facts = [f for f in (r.get("facts") or []) if isinstance(f, dict) and _num(f.get("confidence"), 0) >= 7]
    return {"facts": facts, "best_protagonists": r.get("best_protagonists", []), "myths": r.get("myths", [])}

def _num(v, d=0):
    try: return float(v)
    except (TypeError, ValueError): return d

def write_story(brand, idea, research=None):
    """Narration ONLY, plus a story plan and cast. No visual direction yet (that is written after fact-checking).
    Researches the topic first (research_facts) unless a fact sheet is passed in."""
    words = _word_budget(brand)
    if research is None:
        research = research_facts(idea)
    msgs = [{"role": "system", "content": "You are the head writer of a hit animated history channel (think 'Bob figures it out' meets Horrible Histories). "
                                          "You write tiny stories with a hero, stakes and a punchline, not encyclopedia entries. Exact about facts, merciless about boring lines."},
            {"role": "user", "content": f"""Write the voiceover story for a YouTube Short.
TOPIC: {idea['topic']}
Suggested hook (improve it if you can): {idea.get('hook', '')}
Why it's surprising: {idea.get('why_surprising', '')}
Where it's documented: {idea.get('key_source', '')}
Audience: {brand['audience']}
Tone: {brand['tone']}
Length: {words[0]}-{words[1]} words in total. One narrator, no character dialogue (a few quoted words are fine).

{STORY_CRAFT}

FACT SHEET (build the story ONLY from these documented facts; every concrete detail, number and name must come from here):
{json.dumps(research.get('facts', []), ensure_ascii=False)}
Protagonist ideas: {json.dumps(research.get('best_protagonists', []), ensure_ascii=False)}
MYTHS - do NOT repeat: {json.dumps(research.get('myths', []), ensure_ascii=False)}
FACTS: every factual claim must be accurate and documented. Spell real names exactly as major sources do. If a number or date is uncertain, say "about"/"around".
Pick the 6-8 most surprising, concrete facts from the sheet and turn them into the escalation. Use the funniest true details as jokes.
Count your words before answering: the narration must be {words[0]}-{words[1]} words.
Before writing, plan: protagonist, want, stakes, the 2-3 escalation beats, the twist, and which joke device each funny line uses.

{_cast_spec()}

Return JSON:
{{"title":"<60 chars, curiosity-driven, honest",
"plan":{{"protagonist":"name + who they are","real_person":true,"want":"...","stakes":"...","beats":["escalation 1","escalation 2","escalation 3"],"twist":"...","jokes":[{{"line":0,"device":"..."}}]}},
"lines":["line 1 (hook)","line 2", "..."],
"cast":[{{"id":"arthur","name":"Arthur","role":"protagonist","type":"old_man","look":"...","colors":{{"body":"#1f1f2e","hat":"tophat","hatColor":"#111111","tie":"#111111","hair":"short","hairColor":"#5a3b22","skin":"light"}}}}],
"description":"2-3 sentence YouTube description incl. the key fact (do not name specific publications)",
"caption":"Instagram caption, 1-2 lines",
"hashtags":["#..."],
"claims":[{{"claim":"each factual claim in the narration","source":"specific reputable source"}}]}}"""}]
    r = ask(msgs, temperature=0.9)
    lines = [str(l).strip() for l in (r.get("lines") or []) if str(l).strip()]
    if len(lines) < 5:
        raise RuntimeError(f"write_story returned {len(lines)} lines")
    script = {k: r.get(k) for k in ("title", "description", "caption", "hashtags", "claims")}
    script["scenes"] = [{"narration": l} for l in lines]
    script["cast"] = r.get("cast") or []
    script["_story_plan"] = r.get("plan") or {}
    script["_story_first_draft"] = lines
    script["_research"] = research
    return script


# ---------------------------------------------------------------- 2. punch-up (comedy editor + story editor)
SCORE_KEYS = ("hook", "clarity", "specificity", "jokes", "ending")

def _story_text(script):
    return [s["narration"] for s in script["scenes"]]

def _score_and_rewrite(brand, script, round_no):
    words = _word_budget(brand)
    lines = _story_text(script)
    msgs = [{"role": "system", "content": "You are two people in one: the comedy editor of a top animated-comedy writers' room, and a story editor. "
                                          "You are tough and specific. An 8 means 'I would watch to the end and send it to a friend'."},
            {"role": "user", "content": f"""Review this YouTube Short voiceover (each line = one scene).
TITLE: {script.get('title')}
STORY PLAN: {json.dumps(script.get('_story_plan', {}), ensure_ascii=False)}
CAST: {json.dumps([{k: c.get(k) for k in ('name', 'role')} for c in script.get('cast', [])], ensure_ascii=False)}
LINES: {json.dumps(dict(enumerate(lines)), ensure_ascii=False)}
DOCUMENTED FACTS WE MAY USE: {json.dumps((script.get('_research') or {}).get('facts') or script.get('claims', []), ensure_ascii=False)}
MYTHS - must NOT appear: {json.dumps((script.get('_research') or {}).get('myths', []), ensure_ascii=False)}

STEP 1: score 1-10, each with a one-line reason that quotes the problem:
- hook: does line 1 stop the scroll in 3 seconds with a weird concrete image or claim that raises a question? Generic or gives the answer away: max 5.
- clarity: would a 12-year-old with no history knowledge follow who, what and why? Any jump, unexplained term or pronoun with no clear owner costs points.
- specificity: does EVERY line add a new concrete detail (name, number, price, object, place)? Each filler line (could fit any video) costs 2 points.
- jokes: count lines that would make a viewer smile or laugh, quote them. Fewer than 3 genuinely funny lines: max 6. Jokes that are just "wild!" or "crazy" don't count.
- ending: does the last line pay off the hook with a twist or callback and land as the best line? A summary or moral ending: max 4.

STEP 2: rewrite. Fix EVERY dimension scoring under 8, concretely:
- hook < 8: write 3 alternative hooks in "hook_options" and use the strongest as line 0.
- jokes < 8: turn flat information lines into jokes (deadpan, rule of three, modern comparison, reaction beat). Aim for 4+ funny lines.
- ending < 8: write 3 alternative final lines in "ending_options" (callback / ironic consequence / deadpan button), use the strongest, and rewrite the last 1-2 lines so the final line is a twist or callback to the hook, built on a true fact, and is the best line
  (callback to the hook image, the ironic true consequence as a punchline, or a 2-5 word deadpan reaction button). Never a "Now/Eventually/Finally..." summary.
- too short (under 10 lines or under {words[0]} words): insert lines with more true details from the documented facts.
- specificity / clarity < 8: replace vague words with the true concrete detail; make cause and effect explicit.
Never leave two lines that state the same fact (merge or delete the repeat). Make TARGETED edits: only touch weak lines; strong lines (especially the funny ones you quoted) stay exactly as they are.
You may replace a line, insert a new line, or delete a filler line. Keep the story in 9-14 lines.
Use the comedy devices: specific absurd detail, deadpan understatement, rule of three, a modern comparison ("basically Victorian Uber for crying"),
a protagonist reaction beat, a callback ending. Keep a named protagonist the viewer follows to the end.
FACTS: keep every fact true. Flag and replace any number, price, date or event that looks invented (an illustrative everyman's name and feelings are fine).
Every edit names the documented fact it relies on. A joke line may add feelings, reactions and modern comparisons, but no new events, prices, numbers,
rules or meetings that are not in the documented facts (e.g. a famous author "meeting" the protagonist is an invented event).
Use only facts already in the lines or the documented facts above, or extremely well-documented facts
(add those to "new_claims" with a source). Never invent numbers, names or quotes for a joke; jokes may exaggerate only as obvious comedy
about feelings or modern comparisons, never about what happened.
FORMAT: line 1 under 12 words, never "Did you know"; each line max 16 words; 9-14 lines; {words[0]}-{words[1]} words total;
no parentheses, brackets, emojis or abbreviations; every line showable as a cartoon scene (a person doing something with an object in a place).

Return JSON:
{{"scores":{{"hook":{{"score":0,"why":"..."}},"clarity":{{"score":0,"why":"..."}},"specificity":{{"score":0,"why":"..."}},"jokes":{{"score":0,"why":"..."}},"ending":{{"score":0,"why":"..."}}}},
"funny_lines":["quote each genuinely funny line"],
"hook_options":["...","...","..."],
"ending_options":["...","...","..."],
"edits":[{{"index":0,"new":"replacement line","why":"what it fixes","fact":"the documented fact it relies on, or 'joke only' if it adds no new fact"}}],
"insert_after":[{{"after":3,"new":"a new line","why":"...","fact":"..."}}],
"delete":[indexes of filler lines to remove],
"new_claims":[{{"claim":"...","source":"..."}}]}}"""}]
    return ask(msgs, temperature=0.6 if round_no else 0.4)

def _apply_edits(lines, r):
    """Apply the editor's targeted edits (replace / insert / delete) to the line list."""
    out = [[l] for l in lines]          # each slot can grow with inserted lines
    changed = []
    for e in r.get("edits") or []:
        try: k = int(e.get("index")); new = str(e.get("new", "")).strip()
        except (TypeError, ValueError, AttributeError): continue
        if 0 <= k < len(lines) and new and new != lines[k]:
            out[k][0] = new; changed.append(f"edit {k}: {new}")
    for e in r.get("insert_after") or []:
        try: k = int(e.get("after")); new = str(e.get("new", "")).strip()
        except (TypeError, ValueError, AttributeError): continue
        if -1 <= k < len(lines) and new:
            (out[k] if k >= 0 else out[0]).insert(len(out[k]) if k >= 0 else 0, new); changed.append(f"insert after {k}: {new}")
    dels = set()
    for k in r.get("delete") or []:
        try: k = int(k)
        except (TypeError, ValueError): continue
        if 0 < k < len(lines): dels.add(k); changed.append(f"delete {k}: {lines[k]}")
    for k in dels: out[k] = out[k][1:]
    if not changed and r.get("lines"):   # editor returned a full list instead
        full = [str(l).strip() for l in r["lines"] if str(l).strip()]
        if full != lines: return full, ["full rewrite"]
    return [l for slot in out for l in slot], changed

def _scores_flat(r):
    out = {}
    for k in SCORE_KEYS:
        v = (r.get("scores") or {}).get(k)
        try:
            out[k] = {"score": int(float(v.get("score") if isinstance(v, dict) else v)), "why": (v.get("why", "") if isinstance(v, dict) else "")}
        except (TypeError, ValueError, AttributeError):
            out[k] = {"score": 0, "why": "missing"}
    return out

def _fmt_scores(sc):
    return "  ".join(f"{k}={v['score']}" for k, v in sc.items())

def punch_up(brand, script, max_rewrites=2, log=print):
    """Score the story; while any score < 8 rewrite (at most `max_rewrites` times); store all rounds in _story_scores."""
    history = []
    rounds = 0
    while True:
        r = _score_and_rewrite(brand, script, rounds)
        sc = _scores_flat(r)
        before = _story_text(script)
        history.append({"round": rounds, "scores": sc, "funny_lines": r.get("funny_lines", []), "lines_scored": before})
        log(f"STORY SCORES (round {rounds}): {_fmt_scores(sc)}")
        for k, v in sc.items():
            log(f"   {k:11s} {v['score']:>2}  {str(v['why'])[:150]}")
        weak = min(v["score"] for v in sc.values())
        new, changed = _apply_edits(before, r)
        if weak >= 8 or rounds >= max_rewrites or not changed or not (6 <= len(new) <= 16):
            break
        script["scenes"] = [{"narration": l} for l in new]
        script["claims"] = (script.get("claims") or []) + [c for c in (r.get("new_claims") or []) if isinstance(c, dict)]
        script["_story_revised"] = True
        history[-1]["edits"] = changed
        history[-1]["hook_options"] = r.get("hook_options", [])
        history[-1]["ending_options"] = r.get("ending_options", [])
        rounds += 1
        log(f"   punch-up: {len(changed)} edits")
        for c in changed: log(f"      {c}"[:200])
    # a rewrite can come out worse: keep the best-scored version (weakest score first, then total)
    rank = lambda h: (min(v["score"] for v in h["scores"].values()), sum(v["score"] for v in h["scores"].values()))
    best = max(history, key=rank)
    if best is not history[-1]:
        script["scenes"] = [{"narration": l} for l in best["lines_scored"]]
        log(f"   kept round {best['round']} version (scored better than the last rewrite)")
    script["_story_scores"] = {"final": best["scores"], "final_round": best["round"], "rounds": history}
    return script


# ---------------------------------------------------------------- 3. fact-check (unchanged strictness)
def fact_check(script):
    narration = " ".join(s["narration"] for s in script["scenes"])
    msgs = [{"role": "system", "content": "You are a strict, skeptical fact-checker for an educational channel."},
            {"role": "user", "content": f"""Check every factual claim in this narration. Be strict about numbers, dates, names, causation and exaggeration.
Obvious comedy (a modern comparison like "basically Uber for crying", a character's imagined reaction to an illustrative everyman) is not a factual claim,
but anything presented as what really happened is.
NARRATION: {narration}
CLAIMED SOURCES: {json.dumps(script.get('claims', []))}

Return JSON: {{"verdicts":[{{"claim":"...","verdict":"correct|exaggerated|wrong|unverifiable","explanation":"...","fix":"safer accurate wording or empty"}}],
"overall":"pass|fix|reject"}}
Use "reject" only if the core premise of the story is false."""}]
    return ask(msgs, temperature=0.2)


def apply_fixes(script, check):
    """Fix only the lines that carry a flagged claim, with the smallest change; every other line (and its joke) stays word for word."""
    bad = [v for v in check.get("verdicts", []) if v.get("verdict") in ("exaggerated", "wrong", "unverifiable") and v.get("fix")]
    if not bad:
        return script
    lines = [s["narration"] for s in script["scenes"]]
    msgs = [{"role": "user", "content": f"""You are the comedy writer fixing facts in your own script.
Change ONLY the lines that contain a flagged claim. Every other line must stay exactly as it is.
KEEP THE JOKES: in a line you change, keep its joke device (deadpan, rule of three, modern comparison, reaction beat, callback) and its rhythm;
change only the factual part (add "about", swap a number for a true detail, soften "invented" to "popularised"). Never turn a joke into a dry disclaimer.
If a joke depended on an invented fact, find a new joke built on a TRUE detail instead of deleting the laugh.
Keep the protagonist's name and the ending's payoff: if a changed line names or introduces the protagonist, the new line must too
(an illustrative everyman stays: "Meet Arthur, one of these mutes" is fine). Line 0 must stay a punchy curiosity hook (under 12 words) that does NOT give away the ending.
Each line max 16 words. No parentheses, brackets, emojis or abbreviations. A changed line must not repeat a fact another line already states.
Problems: {json.dumps(bad, ensure_ascii=False)}
Lines: {json.dumps(dict(enumerate(lines)), ensure_ascii=False)}
Return JSON: {{"changes":[{{"index":0,"new":"the corrected line","why":"which claim it fixes"}}]}}"""}]
    r = ask(msgs, temperature=0.3)
    changed = []
    for c in r.get("changes") or []:
        try:
            k = int(c.get("index")); new = str(c.get("new", "")).strip()
        except (TypeError, ValueError, AttributeError):
            continue
        if 0 <= k < len(lines) and new and new != lines[k]:
            script["scenes"][k]["narration"] = new
            changed.append({"index": k, "old": lines[k], "new": new, "why": c.get("why", "")})
    if not changed and len(r.get("narrations") or []) == len(lines):    # old answer format
        for k, (s, n) in enumerate(zip(script["scenes"], r["narrations"])):
            if n and n != s["narration"]: changed.append({"index": k, "old": s["narration"], "new": n}); s["narration"] = n
    script["_fixes_applied"] = len(changed)
    script["_fix_log"] = changed
    return script


# ---------------------------------------------------------------- 4. staging (visual direction for the FINAL narration)
def _visual_rules():
    return f"""VISUAL DIRECTION (use ONLY these building blocks)
sets: {SETS}
character types: {CHARACTERS}
actions: {ACTIONS}
expressions: {EXPRESSIONS}
props: {PROPS}   (train/ship/plane/tank are BIG: place them in the background, z <= -3; the "platform" set already has a train; sign/board/note take "text"; icon takes an emoji "text")
cameras: {CAMS}  (yaw -30..30 degrees for variety; "over" = top-down)
Stage coordinates: x from -2.5 (screen left) to 2.5 (screen right), z from -2 (back) to 1.5 (front). Characters ~0.9 apart minimum.
Facing: "camera", "left", "right", "tl", "tr", "away".
Each actor has "actions": a list of {{"do": action, "on": "the EXACT word from this scene's narration when it should start", "expr": optional expression, "to": [x,z] only for walk/run/sprint/sneak/carry/zombie}}. The first action may omit "on" (it starts with the scene). FACES CARRY THE COMEDY: give every reaction a specific "expr" (e.g. annoyed, deadpan, furious, suspicious, smug, laugh), not just happy/sad. Prefer natural body language: fold_arms (annoyed/waiting), shake_head (no), nod (yes), phone, eat, throw, sit_talk (sitting conversation), fall/knockback (accidents).
TIMING IS EVERYTHING: the action must happen ON the word that describes it ("...he FELL" -> {{"do":"fall","on":"fell"}}; "...and the crowd CHEERED" -> cheer on "cheered"). Same for props ("appear_on": word), extra camera cuts (shots: {{"cam":"close","on": word}}), the big label ("label_on": word) and the sound effect ("sfx_on": word). Every cue word MUST be copied exactly from that scene's narration.
DIRECTING RULES (very important for quality):
- SHOW THE SUBJECT: every scene must visibly contain the thing the narration talks about (a real prop, an animal, a vehicle, a sign/board with text). Never leave a scene with only a character standing around.
- THE PICTURE TELLS THE JOKE: on a funny line, stage the punchline visually (the deadpan stare, the absurd object in someone's hand, the reaction of the second character).
- VARIETY: use at least 4 different sets across the video, and never the same set more than 3 scenes in a row. Pick the MOST SPECIFIC set for each line (for history prefer the period sets over studio/street/office when one fits).
- ACTION: every actor should DO what the line says, on the word that says it. Use 2-3 actions per actor in most scenes (e.g. walk in, then react on the key word).
- ACT IT OUT LITERALLY. A viewer with the sound off should understand the line from the picture. Pick the action whose MEANING matches the line:
  arriving/leaving -> walk or run with "to"; escaping/chasing -> sprint; talking/explaining/announcing -> talk; on a call -> phone;
  agreeing -> nod; refusing/denying/"no" -> shake_head; waiting/unimpressed/skeptical -> fold_arms; confused/wondering -> think;
  "didn't know"/"no idea" -> shrug; mistake/embarrassment -> facepalm; surprise/reveal -> shocked; success/celebration -> cheer;
  greeting -> wave; showing/blaming -> point; accident/collapse/defeat -> fall or knockback; apology/confession -> bow;
  getting/grabbing -> pickup; giving up/rage -> throw; meeting/office/interview -> sit_talk at a desk; eating/drinking -> eat; work -> kneel or interact;
  paying/handing over -> hold (with the money/coin_bag/cash prop held_by that actor), crying/mourning -> sad.
  NEVER use dance, cheer, wave or jump unless the line is literally about dancing, celebrating, greeting or jumping.
- INTERACTION: when the line involves more than one person show two characters reacting to each other (facing "tr"/"tl").
- A gesture (shocked, point, shrug, facepalm, wave, cheer, bow) lasts about 2 seconds, then the character returns to what they were doing; follow it with talk/idle/fold_arms as needed.
- Sitting: an actor with sit/sit_talk gets a chair automatically, do NOT add one. Don't put a desk or table where a character stands.
- FRAMING: prefer "medium" and "close"; use "wide" at most twice and "over" at most once. Put the main actor near x=0 and the subject prop 0.8-1.2 to one side, and set the shot target to the main actor.
- Don't put "cheer", "wave" or "shrug" in a "close" shot (arms get cut off); use "medium" for big gestures.
- Props may use "appear_on": word to pop in exactly when they're mentioned, great for reveals.
PROPS MUST MAKE PHYSICAL SENSE (a viewer will laugh AT us otherwise):
- Small items ({sorted(SMALL_PROPS & set(PROPS))}) are either HELD by a character ("held_by": "<actor id>", one prop per hand-holder)
  or stand ON a surface ({sorted(SURFACES & set(PROPS))}): add the surface prop and give the small item the same x/z (no "y"). Never on the floor.
- NEVER put money on the floor to mean "rich". Show wealth with costume (colors {{"hat":"tophat"}}, dark suit with tie, type "king" for royals),
  a rich set (parlour, ballroom, mansion_hall when available) and a held wine_glass. Show PAYING as one character holding cash/coin_bag out to another.
- Furniture and big things (table, desk, chest, coffin, gravestone, crate_gold, animals, vehicles) stand on the floor, away from where people stand or walk.
- Use emoji "icon" props sparingly: at most one per three scenes, and only for an abstract idea no real prop can show (an idea, a feeling, a price tag). Prefer a real prop.
Use the "label" field (max 4 words, big on-screen text) on 2-4 key moments only (a price, a date, the punchline word).
"emphasis": 1-2 words from that scene's narration to highlight in captions.
"sfx": one of pop, whoosh, ding, boing, thud, tick, cash, none."""


def stage_scenes(brand, script):
    """Write the visual direction for the final (fact-checked) narration. Narration is never changed here."""
    lines = _story_text(script)
    cast = script.get("cast") or []
    msgs = [{"role": "system", "content": "You are the director of a 3D toy-cartoon YouTube Short. You stage every line so the picture tells the story and the joke, even with the sound off."},
            {"role": "user", "content": f"""Stage this FINAL narration, one scene per line, same order and count ({len(lines)} scenes). Do not change a single word of narration.
TITLE: {script.get('title')}
STORY PLAN: {json.dumps(script.get('_story_plan', {}), ensure_ascii=False)}
CAST (use these ids, types and colors in EVERY scene the character appears in; copy "colors" exactly):
{json.dumps(cast, ensure_ascii=False)}
NARRATION LINES:
{json.dumps(dict(enumerate(lines)), ensure_ascii=False)}
{_speaker_notes(script)}
{_visual_rules()}
Keep the same character ids/types/colors across scenes for continuity; extra unnamed people (crowd, servants, a clerk) may be added with new ids and their own look.
Vary cameras (don't repeat the same shot twice in a row).

Return JSON:
{{"scenes":[{{"narration":"(copied exactly)","emphasis":["..."],"set":"...","set_text":"optional text for signs in the set",
  "actors":[{{"id":"arthur","type":"...","colors":{{...}},"x":0,"z":0,"facing":"camera","actions":[{{"do":"walk","to":[0.3,0]}},{{"do":"shocked","on":"word","expr":"shocked"}}]}}],
  "props":[{{"type":"coin_bag","held_by":"arthur","appear_on":"word"}},{{"type":"sign","x":1.2,"z":-0.5,"text":"...","appear_on":"word"}}],
  "shots":[{{"cam":"medium","yaw":10,"target":"arthur"}},{{"cam":"close","on":"word","target":"arthur"}}],
  "label":"", "label_on":"word", "sfx":"pop", "sfx_on":"word"}}]}}"""}]
    r = ask(msgs, temperature=0.6)
    staged = r.get("scenes") or []
    if len(staged) != len(lines):
        # align by narration text if the count is off; scenes the model skipped get an empty stage (validate fills them)
        by_text = {_norm_line(s.get("narration", "")): s for s in staged}
        staged = [by_text.get(_norm_line(l)) or (staged[i] if i < len(staged) else {}) for i, l in enumerate(lines)]
    out = []
    for orig, line, st in zip(script["scenes"], lines, staged):
        sc = dict(st or {}); sc["narration"] = line          # narration is authoritative
        for k in ("speaker", "chat", "chat_title", "mood"):    # writer's fields survive staging
            if orig.get(k) is not None: sc[k] = orig[k]
        sc.setdefault("actors", []); sc.setdefault("props", []); sc.setdefault("shots", [])
        out.append(sc)
    script["scenes"] = out
    script["_staged"] = True
    return script

def _speaker_notes(script):
    """Dialogue and text-message lines need the speaker on screen."""
    rows = []
    for i, s in enumerate(script["scenes"]):
        if s.get("chat"): rows.append(f"{i}: TEXT MESSAGE from {s.get('speaker')} (a phone chat overlay covers the top half of the frame: stage the phone owner "
                                      f"{script.get('phone_owner')} holding a phone (prop phone held_by them) and reacting with a clear facial expression; keep the camera medium/close and actors low in frame)")
        elif s.get("speaker"): rows.append(f"{i}: spoken by {s['speaker']} (they must be in the scene, facing the person they talk to, shot target = them; others react)")
    return ("WHO SPEAKS (lip-sync is automatic; don't add a talk action just for speaking):\n" + "\n".join(rows)) if rows else ""

def _norm_line(s):
    return re.sub(r"[^a-z0-9 ]", "", str(s).lower()).strip()


def direct_review(script):
    """A second pass by a 'director': does what we SEE match what we HEAR, in every scene? Fixes actions, props, faces."""
    scenes = [{k: sc.get(k) for k in ("narration", "set", "actors", "props", "shots", "label", "label_on")} for sc in script["scenes"]]
    msgs = [{"role": "user", "content": f"""You are the animation director of a YouTube Short. Check each scene: with the sound OFF, would a viewer understand the narration from what the characters DO, their faces, and the props? Does the picture tell the JOKE on funny lines (a deadpan face, the absurd object in a hand, a second character's reaction)?
Allowed actions: {ACTIONS}
Allowed expressions: {EXPRESSIONS}
Allowed props: {PROPS}
Allowed sets: {SETS}
Fix every scene where the action, face or props don't match the narration's meaning (e.g. dancing on a line about sales figures, waving on a line about creatures, an idle character on a dramatic line).
Rules: keep "on" words exactly as they appear in that scene's narration; gestures (shocked, point, shrug, facepalm, wave, cheer, bow) only on the word they illustrate; walk/run/sprint need "to":[x,z];
never use dance/cheer/wave/jump unless the line is literally about that; keep characters at least 0.8 apart in x; show the subject with a real prop where one exists;
PROPS MUST MAKE PHYSICAL SENSE: small items (money, cash, coin_bag, cup, wine_glass, bottle, letter, newspaper, note, book, candle...) are held ("held_by": actor id) or stand on a table/desk (same x/z as it), NEVER on the floor;
never show "rich" as money on the floor: wealth = top hat/suit costume, a rich set, a held wine_glass; paying = one character holding cash/coin_bag out to another;
emoji "icon" props only for abstract ideas, at most one every three scenes; replace other icons with real props.
Do not add chairs (sitting actors get one automatically). Keep narration, set, character ids, types and colors unchanged.
Scenes:
{json.dumps(scenes, ensure_ascii=False)}
Return JSON: {{"notes":["one line per scene you changed, saying why"],"scenes":[the same number of scenes, each with "actors","props","shots","label","label_on"]}}"""}]
    r = ask(msgs, temperature=0.3)
    new = r.get("scenes") or []
    if len(new) == len(script["scenes"]):
        for sc, nw in zip(script["scenes"], new):
            for k in ("actors", "props", "shots", "label", "label_on"):
                if nw.get(k) is not None: sc[k] = nw[k]
    script["_direction_notes"] = r.get("notes", [])
    return script


def write_script(brand, idea):
    """Backwards-compatible one-call version: story + staging (no punch-up / fact-check)."""
    return stage_scenes(brand, write_story(brand, idea))


# ---------------------------------------------------------------- 5. validate (never fails on unknown names)
def _nw(w):
    return re.sub(r"[^a-z0-9']", "", str(w).lower())

def _cue_ok(cue, words):
    """Same matching rule as produce.sync_to_words: exact word or a shared stem."""
    c = _nw(str(cue).split()[0]) if str(cue).split() else ""
    return bool(c) and any(w == c or (len(c) > 3 and w.startswith(c[:max(4, len(c) - 2)])) for w in words)

def _closest(cue, words):
    c = _nw(str(cue).split()[0]) if str(cue).split() else ""
    if not c: return None
    m = difflib.get_close_matches(c, [w for w in words if len(w) > 2] or words, n=1, cutoff=0.6)
    if m: return m[0]
    for w in words:   # a stem inside a word ("cry" -> "crying")
        if len(c) >= 4 and (c[:4] in w or w[:4] in c): return w
    return None

def fix_cues(script):
    """Every on / appear_on / label_on / sfx_on word must be in that scene's narration: map to the closest word or drop it."""
    report = []
    STOP = {"a", "an", "the", "and", "of", "to", "in", "on", "for", "is", "was", "it", "his", "her", "he", "she", "they", "at", "by", "with"}
    for i, s in enumerate(script["scenes"]):
        words = [w for w in (_nw(x) for x in s.get("narration", "").split()) if w]
        if not words: continue
        content = [w for w in words if w not in STOP] or words
        def fix(holder, key, kind, fallback=None):
            cue = holder.get(key)
            if cue in (None, ""): return
            if _cue_ok(cue, words): return
            new = _closest(cue, words)
            if new is None and fallback is not None: new = fallback
            if new is None:
                holder.pop(key, None); report.append(f"scene {i}: dropped {kind} cue '{cue}'")
            else:
                holder[key] = new; report.append(f"scene {i}: {kind} cue '{cue}' -> '{new}'")
        for a in s.get("actors", []) or []:
            acts = a.get("actions") or []
            for k, act in enumerate(acts):
                # a later action with no usable cue would otherwise start at 0 and override the first one: spread it through the line
                fb = content[min(len(content) - 1, int(len(content) * k / max(1, len(acts))))] if k else None
                if k and not act.get("on"):
                    act["on"] = fb; report.append(f"scene {i}: {a.get('id')}.{act.get('do')} had no cue -> '{fb}'")
                    continue
                fix(act, "on", f"{a.get('id')}.{act.get('do')}", fb)
        for p in s.get("props", []) or []: fix(p, "appear_on", f"prop {p.get('type')}")
        for sh in s.get("shots", []) or []: fix(sh, "on", f"shot {sh.get('cam')}")
        fix(s, "label_on", "label"); fix(s, "sfx_on", "sfx")
    return report

def _f(v, d=0.0):
    try: return float(v)
    except (TypeError, ValueError): return d

def validate(script):
    """Clamp anything outside the renderer vocabulary so a bad LLM answer can't break a render. Never raises on unknown names."""
    problems = []
    cast = {c.get("id"): c for c in (script.get("cast") or []) if isinstance(c, dict) and c.get("id")}
    n_icons = 0
    # period stories: no modern work gear (the worker preset wears a yellow hard hat)
    text = " ".join([str(script.get("title", ""))] + [str(s.get("narration", "")) for s in script["scenes"]])
    period = bool(re.search(r"(?i)victorian|georgian|edwardian|regency|tudor|medieval|ancient|roman|viking|\b1[0-8]\d\d\b|\b\d+(st|nd|rd|th)[- ]century", text))
    for i, s in enumerate(script["scenes"]):
        if s.get("set") not in SETS:
            near = difflib.get_close_matches(str(s.get("set")), SETS, n=1, cutoff=0.6)
            new = near[0] if near else SET_FALLBACK.get(str(s.get("set")), "studio")
            new = new if new in SETS else "studio"
            problems.append(f"scene {i}: set {s.get('set')} -> {new}"); s["set"] = new
        s["actors"] = [a for a in (s.get("actors") or []) if isinstance(a, dict)]
        for j, a in enumerate(s["actors"]):
            a.setdefault("id", f"extra{i}_{j}")
            c = cast.get(a["id"])
            if c:   # cast continuity: same type and look in every scene
                if c.get("type") in CHARACTERS and a.get("type") != c["type"]:
                    problems.append(f"scene {i}: {a['id']} type {a.get('type')} -> {c['type']} (cast)"); a["type"] = c["type"]
                if isinstance(c.get("colors"), dict):
                    a["colors"] = {**(a.get("colors") if isinstance(a.get("colors"), dict) else {}), **c["colors"]}
            if a.get("type") not in CHARACTERS: problems.append(f"scene {i}: type {a.get('type')}"); a["type"] = "person"
            if period and a["type"] == "worker" and not (a.get("colors") or {}).get("hat"):
                a["colors"] = {**(a.get("colors") if isinstance(a.get("colors"), dict) else {}), "hat": "cap", "hatColor": "#4a3b2c", "body": (a.get("colors") or {}).get("body", "#5b4a3a")}
            if isinstance(a.get("colors"), dict) and a["colors"].get("hat") and a["colors"]["hat"] not in HATS:
                problems.append(f"scene {i}: hat {a['colors']['hat']} removed"); a["colors"].pop("hat")
            a["x"] = max(-2.5, min(2.5, _f(a.get("x")))); a["z"] = max(-2, min(1.5, _f(a.get("z"))))
            a["actions"] = [x for x in (a.get("actions") or []) if isinstance(x, dict)]
            for act in a["actions"]:
                if act.get("do") not in ACTIONS: problems.append(f"scene {i}: action {act.get('do')}"); act["do"] = "idle"
                if act.get("expr") and act["expr"] not in EXPRESSIONS: act.pop("expr")
        unknown = [p.get("type") for p in (s.get("props") or []) if isinstance(p, dict) and p.get("type") not in PROPS]
        if unknown: problems.append(f"scene {i}: dropped unknown props {unknown}")
        s["props"] = [p for p in (s.get("props") or []) if isinstance(p, dict) and p.get("type") in PROPS]
        actors = s["actors"]
        ids = {a["id"] for a in actors}
        # an actor already wearing a hat shouldn't also hold a spare copy of it
        worn = {a["id"]: (a.get("colors") or {}).get("hat") for a in actors}
        for p in list(s["props"]):
            if p.get("type") in ("top_hat", "crown") and p.get("held_by") and \
               worn.get(p["held_by"]) == {"top_hat": "tophat", "crown": "crown"}[p["type"]]:
                problems.append(f"scene {i}: dropped duplicate held {p['type']}"); s["props"].remove(p)
        for p in s["props"]:
            if p.get("held_by") and p["held_by"] not in ids: p.pop("held_by")
            # only small things go in a hand (no held lightbulb symbols, wall clocks or desks)
            if p.get("held_by") and p["type"] not in SMALL_PROPS:
                problems.append(f"scene {i}: {p['type']} can't be held -> placed"); p.pop("held_by")
            for k in ("x", "z"):
                if k in p: p[k] = _f(p[k])
            if "y" in p: p["y"] = _f(p["y"])
        # small things go in a hand or on a surface, never on the floor. The renderer does the final placement
        # (free hand, else the nearest desk/table within 1.5 m, else a small table of its own); here we only make the intent clear.
        surfaces = [p for p in s["props"] if p["type"] in SURFACES]
        keep = []
        for p in s["props"]:
            if p["type"] in SMALL_PROPS and p["type"] not in FREESTANDING:
                if "y" in p and not p.get("held_by"):
                    p.pop("y"); problems.append(f"scene {i}: {p['type']} y removed (renderer puts it on a surface)")
                if not p.get("held_by") and surfaces:
                    t = min(surfaces, key=lambda t: math.hypot(_f(t.get("x")) - _f(p.get("x")), _f(t.get("z")) - _f(p.get("z"))))
                    if math.hypot(_f(t.get("x")) - _f(p.get("x")), _f(t.get("z")) - _f(p.get("z"))) > 0.8:
                        p["x"] = round(_f(t.get("x")) + (0.3 if _f(p.get("x")) >= _f(t.get("x")) else -0.3), 2); p["z"] = _f(t.get("z"))
                        problems.append(f"scene {i}: {p['type']} moved onto the {t['type']}")
            if p["type"] == "icon": n_icons += 1
            keep.append(p)
        s["props"] = keep
        held = {p.get("held_by") for p in s["props"] if p.get("held_by")}
        for a in actors:
            acts = a["actions"]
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
            if limit is not None and _f(p.get("z")) > limit:
                problems.append(f"scene {i}: moved {p['type']} back"); p["z"] = limit
        s["shots"] = [sh for sh in (s.get("shots") or []) if isinstance(sh, dict)]
        for sh in s["shots"]:
            if sh.get("cam") not in CAMS: sh["cam"] = "medium"
            sh["yaw"] = max(-35, min(35, _f(sh.get("yaw"))))
            if sh.get("target") and sh["target"] not in ids: sh.pop("target")
        # an on-screen label may not state a number the narration doesn't say (e.g. "5 HOURS" when the line says "for hours")
        lab = str(s.get("label") or "")
        if re.search(r"\d", lab):
            nar = s.get("narration", "").lower()
            said = set(re.findall(r"\d+", nar)) | {str(v) for k, v in NUMWORDS.items() if re.search(r"\b" + k + r"\b", nar)}
            if not set(re.findall(r"\d+", lab)) <= said:
                problems.append(f"scene {i}: label '{lab}' states a number not in the narration -> removed"); s["label"] = ""
    if n_icons > math.ceil(len(script["scenes"]) / 3) + 1:
        problems.append(f"{n_icons} emoji icons for {len(script['scenes'])} scenes (too many)")
    problems += fix_cues(script)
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
    m = ask(msgs, temperature=0.4)
    for k in ("description", "caption", "hashtags", "claims"):
        if m.get(k): script[k] = m[k]
    return script
