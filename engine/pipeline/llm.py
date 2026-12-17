"""Small Gemini client (OpenAI-compatible endpoint). The API key is injected by the
cloud environment's network proxy, so no key is stored in code or files."""
import json, os, re, time, urllib.request, urllib.error

URL = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions"
# Free tier: every model has its OWN daily request quota (gemini-3.5-flash: only 20/day), so rotate through
# several free models (best first) and remember which ones are used up until their quota resets.
MODELS = ["gemini-3.5-flash", "gemini-3-flash-preview", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite",
          "gemini-flash-lite-latest", "gemma-4-31b-it"]
KEY = os.environ.get("GEMINI_API_KEY", "proxy-injected")
OUT = os.path.join(os.path.dirname(__file__), "..", "output")
CALL_LOG = os.path.join(OUT, "llm_calls.log")
QUOTA_FILE = os.path.join(OUT, "llm_quota.json")   # {model: unix time when its daily quota is back}

def _log(msg):
    with open(CALL_LOG, "a") as f:
        f.write(f"{time.strftime('%Y-%m-%d %H:%M:%S')} {msg}\n")

def _quota():
    try:
        with open(QUOTA_FILE) as f: return json.load(f)
    except (OSError, ValueError): return {}

def _mark_exhausted(model, seconds):
    q = _quota(); q[model] = time.time() + seconds
    with open(QUOTA_FILE, "w") as f: json.dump(q, f)

def _retry_in(body):
    m = re.search(r"retry in (?:(\d+)h)?(?:(\d+)m)?([\d.]+)s", body)
    return (int(m.group(1) or 0) * 3600 + int(m.group(2) or 0) * 60 + float(m.group(3))) if m else None

def chat(messages, json_mode=True, temperature=0.9, max_retries=2):
    last = None
    q = _quota()
    models = [m for m in MODELS if q.get(m, 0) < time.time()] or MODELS   # skip models out of daily quota
    for model in models:
        for attempt in range(max_retries):
            body = {"model": model, "messages": messages, "temperature": temperature}
            if json_mode:
                body["response_format"] = {"type": "json_object"}
            req = urllib.request.Request(URL, data=json.dumps(body).encode(), headers={
                "Authorization": f"Bearer {KEY}", "Content-Type": "application/json"})
            t0 = time.time()
            try:
                with urllib.request.urlopen(req, timeout=150) as r:
                    d = json.load(r)
                txt = d["choices"][0]["message"]["content"]
                _log(f"{model} ok {time.time() - t0:.0f}s tokens={d.get('usage', {})}")
                return parse_json(txt) if json_mode else txt
            except urllib.error.HTTPError as e:
                b = e.read().decode(errors="replace"); last = f"{model} HTTP {e.code}: {b[:300]!r}"
                _log(f"{model} FAIL HTTP {e.code} {b[:160]!r}")
                if e.code == 429:
                    wait = _retry_in(b)
                    if "per day" in b.lower() or "PerDay" in b:
                        _mark_exhausted(model, wait or 6 * 3600); break        # used up for today: next model now
                    if wait and wait <= 30 and attempt + 1 < max_retries:
                        time.sleep(wait + 1); continue                          # per-minute limit: short wait
                    break
                if e.code in (500, 503) and attempt + 1 < max_retries:
                    time.sleep(6); continue                                      # busy: one quick retry, then next model
                break
            except (TimeoutError, urllib.error.URLError, ConnectionError, OSError) as e:
                last = f"{model} network: {e}"; _log(f"{model} FAIL network {e}"); break
            except (ValueError, KeyError) as e:
                last = f"{model} bad output: {e}"; _log(f"{model} bad output"); continue
    raise RuntimeError(f"LLM failed: {last}")

def parse_json(txt):
    txt = txt.strip()
    m = re.search(r"\{.*\}", txt, re.S)
    return json.loads(m.group(0) if m else txt)
