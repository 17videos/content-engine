# Content Business – Progress Log

## Status: Milestone 2 (Free prototype) – 5 test videos produced, awaiting owner review + GitHub connection

### Done
- [x] Plan approved by owner (Python + GitHub Actions + Google Sheet instead of n8n; dedicated Google account: yes)
- [x] YouTube hosts allowed in cloud environment (www.youtube.com, youtube.com, m.youtube.com, i.ytimg.com)
- [x] Reference analysis from public preview frames (see reference-frames/)
  - eLSYeBib9Ww – "The Note Japanese Trains Give You for Your Boss" – @ItsTimeForTACOS
  - 5dZ3Wj0Z5Ns – "Why can't some people dance?" – @semigeniuss
  - IeQ-zgcPlGQ – "Dead Tree Becomes a Spy Tower" – @LenonAnime
  - Finding: all three are stylised 3D-animated "curious fact explained as a mini story" Shorts, not stock footage.

- [x] Dedicated Google account created by owner
- [x] Gemini API key stored as a network secret on the cloud environment (never in chat/files)
  - Verified 2026-12-07: test prompt succeeded via OpenAI-compatible endpoint, model `gemini-3.5-flash-lite`
  - Note: gemini-2.5-flash is retired for new users; native /v1beta/models listing rejects the Bearer key (fine, not needed)

- [x] Visual direction confirmed: 3D cartoon style
- [x] Built the content engine (`engine/`), all free/open-source:
  - 3D renderer (three.js in headless Chromium): 21 character types, 16 sets, 52 props (incl. animals/vehicles/emoji icons), 21 actions, 6 auto-framed camera shots, animated captions + labels
  - Narration: Kokoro TTS (Apache-2.0, runs on CPU ~4x real time)
  - SFX + music: synthesized in code (no licensing risk)
  - Scripts: Gemini 3.5 Flash (free) → topic ideas → script → AI fact-check → fixes
  - QC: resolution, fps, audio, duration, loudness (-14 LUFS), black frames, caption timing/readability, scene order
- [x] 3 prototype videos in `review/` (see review/REVIEW.md); ~6-7 min render each, ~4 Gemini calls each
- [x] Revision flow tested (edit script → re-render with zero AI calls)
- [x] Code committed to a local git repo (not yet pushed anywhere)

- [x] Voice switched to af_heart (owner choice)
- [x] Caption timing measured from audio (prefix synthesis + snap to pauses), short-caption merge
- [x] Metadata auto-refreshes after fixes/revisions; descriptions no longer cite unverified publications
- [x] Guardrails: big props pushed behind actors, camera yaw limited, scale-aware close-ups, postman character, network-timeout retries
- [x] Videos 04 (mail-order babies) and 05 (decoy Paris) produced, QC pass
- [x] Owner created GitHub account (repo + connection pending)

### Lessons from prototype
- Free Gemini hits "high demand"/rate limits at times: pipeline waits and retries (one video took 20 min instead of 7). Fine for a few videos/day.
- AI fact-check missed a wrong name → keep human/source check in approval step.
- Fact-fix step flattened humour → prompt updated to keep hooks punchy.
- Over-told topics (Emu War) get picked → topic scoring now penalises familiarity.

### Limitations hit
- YouTube blocks video downloads from cloud servers (bot check). Audio, exact duration and cut timing not measured.
  Optional fix: owner uploads screen recordings to Google Drive.

### Costs to date: AUD $0 (no services signed up)

### Next
- Owner: create private repo `content-engine`, connect at claude.ai/connect-github, send username → push code
- Owner reviews videos 01-05 (voice/music/pacing feedback)
- Then Milestone 4: GitHub Actions schedule + Google Sheet control panel + email notifications

## Update: character redesign (toy-figure style)
- Code pushed to GitHub (17videos/content-engine).
- Word-sync added: actions, shots, props, labels and sound effects now start on the spoken word they belong to.
- New character style (`engine/renderer/toy.js`) based on the look the owner chose: chunky toy figures, big round heads, expressive eyebrows, T-shirts with skin arms, trousers and shoes. These are our own designs, not copies of anyone's characters. It's now the default; the old blocky style is still available with `charStyle: "blocky"`.
- Waiting on: the Quaternius Universal Animation Library 1 and 2 zips (CC0, free). With them, these characters can use real motion-capture-style animations.

## Update: character refinement (4 parallel helpers)
- Hair (`toy_hair.js`): 12 sculpted, faceted styles with volume (short, messy, long, wavy, bob, bun, ponytail, curly, buzz, quiff, spiky, horseshoe) plus bald; they work with hats.
- Body (`toy.js` + `toy_body.js`): smooth lofted bodies with no mannequin joints, crew-neck collars, sleeve hems, folds, suits with lapels, chunkier hands and shoes.
- Fabric (`toy_cloth.js` + `toy_cloth_tex.js`): deterministic procedural cotton, denim, wool, twill, leather, rubber and satin; adds about 25% render time.
- Faces (`toy_face.js` + `stage.js`): 23 expressions (eyelids, gaze, eye-roll, blush, tears, sweat), natural lip-flap and blinking, 0.16 s expression blends, optional "look".
- The script writer now reads hair styles and expressions straight from the renderer files.
- Facepalm pose fixed, with the angles worked out by calculation so the hand reaches the face.
- Known weak spots: long hair can pass through the shoulders when the head turns; flat white teeth; the weave is subtle in wide shots; about 10k triangles per character.
