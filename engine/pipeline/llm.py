"""Small Gemini client (OpenAI-compatible endpoint). The API key is injected by the
cloud environment's network proxy, so no key is stored in code or files."""
import json, os, re, time, urllib.request, urllib.error

URL = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions"
MODELS = ["gemini-3.5-flash", "gemini-3.5-flash-lite"]
KEY = os.environ.get("GEMINI_API_KEY", "proxy-injected")
CALL_LOG = os.path.join(os.path.dirname(__file__), "..", "output", "llm_calls.log")

def chat(messages, json_mode=True, temperature=0.9, max_retries=4):
    last = None
    for model in MODELS:
        for attempt in range(max_retries):
            body = {"model": model, "messages": messages, "temperature": temperature}
            if json_mode:
                body["response_format"] = {"type": "json_object"}
            req = urllib.request.Request(URL, data=json.dumps(body).encode(), headers={
                "Authorization": f"Bearer {KEY}", "Content-Type": "application/json"})
            try:
                with urllib.request.urlopen(req, timeout=180) as r:
                    d = json.load(r)
                txt = d["choices"][0]["message"]["content"]
                with open(CALL_LOG, "a") as f:
                    f.write(f"{time.strftime('%Y-%m-%d %H:%M:%S')} {model} ok tokens={d.get('usage', {})}\n")
                return parse_json(txt) if json_mode else txt
            except urllib.error.HTTPError as e:
                last = f"{model} HTTP {e.code}: {e.read()[:300]!r}"
                with open(CALL_LOG, "a") as f:
                    f.write(f"{time.strftime('%Y-%m-%d %H:%M:%S')} {model} FAIL {last[:200]}\n")
                if e.code in (429, 500, 503):
                    time.sleep(20 * 2 ** attempt); continue
                break  # other errors: try next model
            except (TimeoutError, urllib.error.URLError, ConnectionError) as e:
                last = f"{model} network: {e}"
                with open(CALL_LOG, "a") as f:
                    f.write(f"{time.strftime('%Y-%m-%d %H:%M:%S')} {model} FAIL network {e}\n")
                time.sleep(15 * (attempt + 1)); continue
            except (ValueError, KeyError) as e:
                last = f"{model} bad output: {e}"; continue
    raise RuntimeError(f"LLM failed: {last}")

def parse_json(txt):
    txt = txt.strip()
    m = re.search(r"\{.*\}", txt, re.S)
    return json.loads(m.group(0) if m else txt)
