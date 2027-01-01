# Content Business – Progress Log

**Standing rules for every episode are in `CLAUDE.md`. Read them first; they win over older notes below.**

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

## Update: animation library connected
- The owner supplied Quaternius Universal Animation Library 1+2 (Standard). Licence checked: CC0 (public domain).
- `tools/bake_mocap.mjs` retargets 42 clips onto our own toy characters by joint direction plus elbow/knee hinge, with a standing calibration, so we use the movement only and none of their models. Output: `renderer/assets/mocap.json` (0.56 MB). The original zips are not in the repo.
- The toy characters now have knees and ankles. `renderer/mocap.js` plays clips deterministically with 0.22 s blends between actions, and walk/run speed is matched to how fast the character actually moves.
- New actions: sit_talk, stand_up, sprint, crouch, fold_arms, shake_head, phone, eat, throw, carry, push, pickup, punch, drive, kneel, swim, roll, knockback, flinch, hit, interact, open, plant, water, chop, climb, zombie, get_up. idle, talk, walk, run, sit, dance, fall, nod, sneak and jump now use the library too. Gestures the library lacks (point, wave, shrug, facepalm, cheer, think, shocked, sad, bow, angry, hold) keep the hand-made arm poses on top of the library's idle legs and hips.
- The script writer reads the new action list automatically.

## Update: first test video + owner feedback (physics/staging pass)
- Test video 06 (Moon Hoax) passed QC. Owner feedback: choppy animation, actions that didn't match the narration, characters clipping through furniture and the floor, props sinking into the floor.
- What caused it and how each was fixed:
  - Snapping posture (seated → standing in 0.22 s): characters now know whether they are seated, standing or on the ground. Seated characters gesture while staying seated, and they stand up properly (Sitting_Exit clip) before walking.
  - Frozen gestures: point, wave, shrug and the others last about 2 s, then blend back to what the character was doing. Blends between actions are now 0.35 s and eased.
  - Feet below the floor: foot planting.
  - Props in the floor: props are grounded on the floor. Handheld items (phone, note, cup…) go into a character's hand. Symbols (lightbulb, brain, icon) float. Planets go into the sky.
  - Furniture inside characters: sitters get a chair automatically. Props are pushed off character spots. Walks route around furniture.
  - Odd action choices: the script prompt has an "act it out literally" guide, and a new LLM director review checks every scene before rendering.
- New automated physics check (`render.mjs --physics`). It samples every scene and reports any character or prop below the floor, any prop inside a character, and any characters overlapping. Its result is a QC gate, so a video that fails it isn't passed.
- `references/LINKS.md`: a folder where the owner adds style-reference Shorts. First reference: an aerial "how a road evolves" engineering format.
- Test video 07 (fake mourners, `review/07-fake-mourners.mp4`): QC PASS 11/11, physics clean, 37.6 s.
- After 07's first render: side profiles and backs to camera are now turned into three-quarter facing, so faces stay visible. Props are placed by searching for the nearest clear spot, which stops a prop between two people from bouncing back and forth.
- Still to improve: richer, warmer sets; a visible cup or food for eat/drink; the gold-crate prop looks flat; story punchlines.

## Update: story, sets and props pass (video 08)
- Owner feedback on 07: story/jokes/sets bland; props nonsensical (money on the floor = "rich").
- Sets: 10 sets redressed (wallpaper, frames, shelves, lamps) + 7 period sets (parlour, tavern, graveyard, courtroom, market, newsroom, mansion hall).
- Props: ~40 new; small items are held in a hand or placed on a table, never the floor; food/drink reaches the mouth.
- Story stage: research_facts -> write_story (named protagonist, stakes, escalation, payoff) -> punch_up (scored, max 2 rounds, keep best) -> fact-check -> stage_scenes -> validate -> director.
- Staging fixes found in 08's first render (29 physics issues -> 0): personal space between characters, falls stay above floor and in frame, tall props kept clear, no duplicate held hats, period workers wear caps, short captions borrow time.
- Video 08 (Arthur the funeral mute): 54 s, physics clean, QC PASS 11/11. Awaiting owner review.
- Open: punch-up scoring is noisy; middle lines are setup with no jokes; "five shillings"/"by contract"/Chadwick wording need fact-checking before any publish; scroll prop still reads "ROYAL DECREE".

## Update: diversified network — first test videos for 3 new brands
- Strategy v2 approved: 4 brands (Wait, What? / Red Flag Department / Tiny Disasters / Last Line) + TikTok as a third platform.
- New engine features: comedy/fiction writer (genres.py), per-character voices + lip-sync, text-message chat overlay, night/warm looks, serif captions, dark music.
- Speed: Gemini free tier allows only 20 requests/day per model; the client now rotates free models and remembers exhausted quotas (requests ~2 s instead of ~5 min of backoff). 3D renders at 75% scale (1.5x faster). Renders now ~5-8 min.
- Test videos (all QC PASS, physics clean): 09 Red Flag "k" reply (text-message format), 10 Tiny Disasters "mandatory wellness" (dialogue skit), 11 Last Line "The 8:15 Commute" (twist story).
- Known weaknesses: phone held at hip (no texting pose); some random set choices; Last Line only 30 s and one odd label ("HAIR SKETCHES"); jokes are 6-7/10.

## Update: pivot to people-free "how everyday things work" explainers
- Owner rejected test videos 09-11 (stories nonsensical, dialogue not human-like, punchlines weak). Character-based brands are scrapped for now; the code stays in the repo.
- New direction: informative videos with no people, explaining how everyday things work. Owner picked: #3 how a key opens a pin-tumbler lock, #4 how a petrol pump nozzle knows to stop, #12 how phone GPS works.
- Style test 1 (`review/12-style-draft-lock.mp4`): clean see-through object on a plain background. Owner then supplied 3 reference Shorts (DSquare Lab, Mildly Informed, It Looked Good On Paper) for the style they want.
- Reference style (from public thumbnails; YouTube blocked downloading the videos): a sunlit, textured 3D game-engine-style world; cut-away diagrams inside that world; dark label boxes with bold orange caps; 1-3 word chunky white captions with a thick black outline; cinematic camera; no title or progress bar.
- Style test 2 (`renderer/world/`, `review/13-world-style-lock.mp4`): sunny porch, push in to the front-door lock, a slot cut through the door reveals the real-scale lock mechanism, the key lifts the pins to the shear line and the plug turns. Captions use Montserrat (OFL licence, `renderer/fonts/`).
- Next: owner approves the style; then write and fact-check full scripts for the lock, petrol pump and GPS, get approval, and render.

## Full explainer videos built (world style) — AWAITING APPROVAL
- 14 Lock — how a key works (40.4 s)
- 15 Petrol pump — how the nozzle knows (37.2 s)
- 16 GPS — clocks in space (42.5 s)
- 17 Cockatoos vs Sydney bins — evolution format (53.1 s)
- All at about -15 LUFS. A QC contact sheet for each is in review/NN-*-frames.jpg. Metadata (title, caption, hashtags, sources, AI disclosure) is in engine/output/explainers/<name>/metadata.json.
- Pipeline: `python3 pipeline/explainer.py N:name` (narration) → `node render.mjs output/explainers/<name>/timeline.json` (silent) → `python3 pipeline/explainer_mix.py <name> out.mp4` (music + SFX + loudnorm).
- Nothing published. Next: user review, then the scheduled cloud pipeline and the publishing/approval flow.

## Update: v2 pass on videos 15-17 (owner feedback round 2)
- Feedback: 14 lock approved. 15 pump and 16 GPS graphics too simple; GPS needed more depth. 17 cockatoo script needed real progression, ending in a polished fix.
- Renderer v2 (opt-in per scene, lock video unchanged): ambient occlusion, bloom, depth of field, vignette; rounded/bevelled models; a detailed hatchback; gum trees; hatched cut-away faces.
- 15 pump v2: textured forecourt, shop, price sign, live dispenser display; detailed nozzle cut-away (flowing fuel, air tube, diaphragm, latch, spring); clearer tank and pipe x-ray shots; a visible splash.
- 16 GPS v2: real NASA Earth (day, night lights, clouds, atmosphere), detailed GPS satellite, step panels (signal, timing maths, 1-2-3-4 satellites), clock panel (+45 µs gravity, -7 µs speed). Narration unchanged.
- 17 cockatoo v2: new script (each level fixes the last one's flaw: brick, snake, jammed hinge, clip, gravity lock), red FLAW cards, a truck lift with an x-ray lock close-up, a lineup of all 6 levels. Sources now include council gravity-lock trials (Campbelltown, Wingecarribee).
- Earth textures: three-globe (MIT) copies of NASA imagery; see renderer/world/data/CREDITS.md.
- Status: AWAITING OWNER APPROVAL. Nothing published.

## Update: round 3 fixes (owner feedback on 16 and 17)
- 16 GPS: new ending line ("engineers tune each clock to tick slightly slow... your blue dot stays on the right road"), ending on the phone's blue dot.
- Spoken years: the voice read "1860s" as "one thousand eight hundred sixty"; scripts now spell years ("the eighteen sixties", "twenty eighteen"). 14 lock re-voiced and re-rendered.
- 17 cockatoo physics pass: new automatic collision checker (renderer/world/physics.js, `node render.mjs <tl> <out.json> --physics`). Fixed: bin was solid (now hollow with a rubbish bag inside), bin passing through the truck (truck now has an open hopper with a low loading wall), arm cutting into the bin, bird sinking into the lid and flying through the truck, camera inside the truck in two shots, map markers left in a street shot. Checker result: only intended beak-on-lid contact remains.

## Update: approvals (20 Dec 2026)
- Owner approved 14 Lock, 16 GPS and 17 Cockatoo (final versions). Status set to APPROVED (not published). 15 Pump v2 awaiting an explicit OK.
- Owner ruling: explainers may include people where the topic needs them (people-free stays the default look).
- Next: brand name + channel accounts (owner), upload/approval flow, next script batch.

## Update: brand chosen (20 Dec 2026)
- Brand: **See Inside It** (YouTube handle @SeeInsideIt was free on 20 Dec 2026). All 4 approved explainers (14-17) belong to it.
- Logo and YouTube banner: brand/see-inside-it-logo.png, brand/see-inside-it-banner.png (Montserrat, OFL).
- Next: owner creates YouTube / Instagram / TikTok accounts on the business Google account; then the private-upload flow.

## 2026-12-21 — Buffer connected (automated posting)
- Buffer org "My organization" (free plan: 3 channels, 10 scheduled posts/channel). Channels: YouTube "See Inside It", Instagram see.inside.it (business), TikTok see.inside.it — all connected.
- uploads.buffer.com added to the content-engine environment allowlist (owner approved).
- Approved videos uploaded to Buffer as assets (status ready, 1080x1920): lock 6b2878b93bc763acbf48ef9c, cockatoo 6b2878ec7d05501a253ced91, gps 6b2878ec3bc763acbf48efba, pump 6b2878eccbd811272168b4f1.
- Nothing scheduled yet — awaiting owner confirmation of dates/times.
- PUBLISHED 2026-12-21 ~12:00 AEDT (owner approved "post lock now"): lock video
  - YouTube https://www.youtube.com/shorts/AUctd5NKCCU
  - Instagram https://www.instagram.com/reel/DhMP8UhBBbE/
  - TikTok https://tiktok.com/@see.inside.it/video/7721556004638313748
- SCHEDULED in Buffer (all 3 channels, 18:00 AEDT): cockatoo 24 Dec, GPS 25 Dec, pump 26 Dec. Editable/deletable in Buffer until they go out.

## Posting queue order (owner instruction 2026-12-21)
1. Wounds (script 11), once produced and approved
2. Tanning (script 12), once produced and approved
3. Batch 2 (microwave, seatbelt, tap card, ANC, traffic lights, toilet), after owner approval
Nothing is scheduled until the owner approves each video.

## Batch 2 review (owner, 2026-12-21)
- 18 microwave: liked/approved. Spoon clipping found in a re-check and fixed; re-rendering.
- 19 seatbelt: belt went through the seat. Fixed (belt now routes around the backrest and cushion edge); re-rendering for re-review.
- 20 tap card: approved.
- 21 headphones (ANC): SCRAPPED by owner.
- 22 traffic, 23 toilet: owner asked for the IteraExplains evolution style. v2 scripts approved; new narration, era tag + keyword overlay (engine/renderer/world/evo.js), no level/flaw cards; re-rendering for re-review.
- Wounds (11) and tanning (12): scenes built; rendering. Queue order: wounds 1st, tanning 2nd.

## Detail pass (owner feedback 2026-12-21: wounds/tanning "too simple", toilet stink lazy, traffic too plain, traffic timer black box)
- Seatbelt: owner OK, unchanged.
- Wounds: full rebuild. Detailed kitchen + hand (new anatomy toolkit engine/renderer/world/anat.js), cross-section skin with vessels, follicles, glands, fat; RBCs, platelets, fibrin, scab, germs, white cells, collagen, new vessels, new skin.
- Tanning: full rebuild. Beach + sunbather, UV wave packets, skin cells, melanocyte with dendrites passing melanin caps, DNA helix with a thymine dimer, p53 alarm.
- Toilet: green balls replaced by soft volumetric gas (new engine/renderer/world/fx.js, Points-based so AO can't turn it into boxes), buzzing flies, backyard + bathroom detail, globe with real coastlines.
- Traffic: TIMER black box fixed (the sprite dial was hit by the AO pass; now a physical countdown timer on the pole). Added shopfronts and awnings, lamps, bins, pedestrians, a vintage car for 1914/1920, exhaust, map buildings and data pulses, real-coastline globe.
- Rendering + mixing all four via engine/output/explainers/finish4.sh, then QC and send to owner for approval.

## Round 2 fixes (owner feedback 2026-12-21)
- Traffic: owner OK.
- Wounds: fingers re-sculpted (knuckle domes, creases, pads, nails); the knife really slices the tomato, then comes down on the knuckle, the hand flinches, blood beads; ending uses a second hand picking a flat scab.
- Tanning: sunbather replaced with the channel's toy-figure character (swimwear, on a rolled towel, tans over time); new flip-flops.
- Toilet: droplet balls replaced by streaming water (pipe column, bowl sheet + swirl, cistern feed); narration re-voiced line by line (more conversational), "Aussie" respelled for the voice.
- All three re-rendered (~-15 LUFS) and sent for approval. Nothing scheduled.

## Posting cadence reference (owner shared 2026-12-21: TubeBuddy Short "How Many Shorts Should You Post a Day?")
- The study behind it (OverseerOS, 16,815 Shorts): days with one Short had the highest median views per Short (~28.5k), versus ~19.7k for two, ~25.4k for three and ~18.3k for four or more. Correlation, not cause; YouTube sets no daily limit.
- What we do: keep one polished Short per day at 18:00 AEDT. Only test two a day once the backlog allows, and compare views per Short in Buffer analytics before changing.
- Source: https://www.overseeros.com/blog/how-many-youtube-shorts-per-day

## 2026-12-21 — Batch scheduled (owner: "approve everything")
- SCHEDULED in Buffer, all 3 channels, 18:00 AEDT, one a day: wounds 27 Dec, tanning 28 Dec, microwave 29 Dec, seatbelt 30 Dec, tap card 31 Dec, traffic lights 1 Jan, toilet 2 Jan (21 posts).
- Queue now runs to 2 Jan, with 10 scheduled posts per channel, which is the free-plan limit. New posts can go in once some of these publish.
- Buffer asset ids: wounds 6b29a38e85bf86588155eacf, tan 6b29a38eb6c0f3aa62ee72ee, microwave 6b29a38e7bc81f01d113a95e, seatbelt 6b29a38f2c2725a38c571684, tapcard 6b29a38f7bc81f01d113a95f, traffic 6b29a38f7bc81f01d113a960, toilet 6b29a3906752b10e69b1d967.
- REORDERED (owner request): wounds moved to first. Final queue, 18:00 AEDT, all 3 channels: 24 Dec wounds, 25 cockatoo, 26 GPS, 27 pump, 28 tanning, 29 microwave, 30 seatbelt, 31 tap card, 1 Jan traffic, 2 Jan toilet. Verified in Buffer (30 posts).
- Note: Buffer allows only 1 scheduled YouTube post per day, so a reorder has to move posts through a free day.

## Dashboard (2026-12-22)
- Live dashboard: https://claude.ai/artifact/Ek5W82DvWUb9CurzhCsLK1 (private to owner). Built on the Data artifact type.
- Live from Buffer (runs on the viewer's own Buffer connection): published posts with views/likes, plus the queue.
- Saved rows: data/snapshots/daily (one per Sydney day), data/videos/list (Buffer asset id -> video name; add new videos here when scheduled), data/insights/notes (why-notes), data/pipeline/items, data/money/entries (AUD, entered on the page).
- Instagram/TikTok follower counts can't be read automatically (blocked hosts; Buffer has none), so they're typed in on the page.
- Daily scheduled task "See Inside It: daily dashboard snapshot" (trig_01W9RAXen43SyyT4tZqG8myF) at 22:47 Sydney time: saves YouTube subs plus Buffer totals and writes why-notes. Cost $0. It currently stores no connectors: the owner must add Buffer (and Artifacts) at claude.ai/code/routines.
- Monetisation targets shown: YPP 500 subs/3M Shorts views (90 days) and 1,000/10M; TikTok Creator Rewards 10k followers/100k views (30 days), videos must be at least 1 minute long (ours are 38–52 s); Instagram Gifts 500, Subscriptions 10k.

## Queue gap fixed (2026-12-22)
- 22–23 Dec had been left empty (from the original "24 25 26" instruction). "How a cut heals" posted on all three platforms at 18:50 on 22 Dec, and everything else moved two days earlier.
- Queue: 23 cockatoo, 24 GPS, 25 pump, 26 tanning, 27 microwave, 28 seatbelt, 29 tap card, 30 traffic, 31 toilet. All at 18:00 AEDT. After 31 Dec the queue is empty, so new videos are needed by 1 Jan.
- Rule: never leave a day empty. Check for gaps whenever the queue changes.

## Production refinement brief (2026-12-22): NO new videos, NO Buffer changes until the look is agreed
User's order: fix batch approval, review videos 1 and 2, assess quality, then a one-topic-at-a-time style discussion with visual samples. Nothing about the character is final without explicit approval.
- **Review.** Lock (liked): one hero object, unbroken camera journey, only the narrated part moves. Weak: blank beige slab, flat light, same framing ~24 s, stray line, leftover "Linus Yale Jr." label. Wounds (disliked): ~3x the frame-to-frame change, hard jump at ~4.4 s with no zoom into skin, empty glitch frame at ~40.8 s, everything moving at once, pop-ins, rubbery hand, labels over busy detail.
- **Root cause.** No storyboard; detail mistaken for quality; no automatic check for glitch frames, pop-ins or leftover labels.
- **Topic 1 (character)**: seven styles A-G published for the user to choose from. Recommended E (simple face, real proportions, jointed hands) with B's hands for anatomy close-ups. AWAITING THE USER'S CHOICE.
- **Later topics, one at a time**: movement, composition, lighting/textures, pacing, consistency; then anatomy and prop samples, asset library, permanent style guide, QC stage, storyboard previews.
- **Batch approval.** Buffer's connector edits one post per call, so each asks separately. Allow-rules or Auto mode would also approve unlisted changes, so rejected. Plan: a fixed batch file plus a script that shows the summary, then runs only those edits through Buffer's API under one approval and reports each result. Buffer docs confirm `editPost` accepts `dueAt`; free plan includes an API key and 600 requests/day. Needs `api.buffer.com` allowed and a key saved through the secure form. NOT built or tested yet.

## Concept reset (2026-12-22): idea first, then character, then workflow
User wants an ORIGINAL concept instead of generic "how it works"; a full account flip is allowed. Style choice A-G is paused.
- Source: transcript of "Stop Making Shorts Like Ricks Clips" (mr miro), pasted by user. His rules: niche in a few words, 30 episodes in 10 minutes, one repeatable idea, own look and voice, title that opens a question and never answers it, "muted with the name hidden, would they know it's yours?". His channel figures are unverified.
- Warning: Ricks Clips copies use 2D bean heads in an inked 3D world, so styles D and E risk looking like copies. Earlier recommendation of E is withdrawn until the concept is chosen.
- Pitched: (1) The Part Thief, "He stole one part from a ___" (recommended), (2) Object Court, (3) First Day Inside. AWAITING USER'S CHOICE. Quick web searches found no direct match, but YouTube itself could not be searched.

## Concept chosen (2026-12-22): The Part Thief, with a bigger mystery
User approved the thief plus an ongoing mystery. Each episode stands alone; a larger story builds behind it. Silent thief, dry narrator. Vary the story type so it is not templated (YouTube's 2026 guidance excludes templated storylines from earning).
Next: user picks the secret (what he is building), then thief design, then workflow. The ending is kept OUT of this repo while it is public; it is in the chat of 2026-12-22.

## Concept changed (2026-12-22): ABSURD TOWN (replaces The Part Thief)
User's decision: one absurd town where impossible things happen and nobody minds. No educational content. All story ideas live here: local news headlines, wrong hires (horse, goose judge), Brian the soup man, the knee in the lake, etc. Bright, silly and visual; keep clear of Welcome to Night Vale (dark, spooky town radio).
Next: town name, then characters and look, then workflow. Still no new videos or Buffer changes.

## Town name chosen (2026-12-22): DUNNOWHERE
- YouTube @dunnowhere is taken; @welcometodunnowhere, @dunnowherenews and @dunnowheretown returned 404 (look free, not confirmed). Instagram and TikTok can't be checked from here.
- A music artist releases as DUNNOWHERE. Use "Welcome to Dunnowhere" as the channel name to stay distinct. No trademark search done.
- Similar in spirit: Inside Bitsville (animated surreal town), Welcome to Night Vale, Radio Skyline. Keep our own characters and look.
- Proposed core cast, awaiting user's choice: newsreader, The Horse, Kevin, Brian (soup), Mayor Fog, the Knee.

## Dunnowhere cast built (22 Dec 2026)
- Owner approved the six residents as ideas and asked for them as library assets.
- Built in `engine/renderer/dunnowhere/`: Pam, Kevin, The Horse, Brian, Mayor Fog, The Knee, plus news desk, mug, spoon and badges. Poses, moods, horse jobs and Brian's soup level are settings. Look: handmade clay miniature.
- Status: all six DESIGNS APPROVED by the owner (22 Dec 2026) and locked. No videos made, Buffer queue untouched.
- Next: storyboard, then (with the owner's go-ahead) one short test scene to prove movement and talking, then the town set.

## Account launch notes saved (22 Dec 2026)
- `docs/account-launch-notes.md`: setup checklist from a video the owner shared. Parked: use it when recreating accounts and re-uploading, after ideation.
- Test-scene storyboard shown to the owner; waiting for a go-ahead to animate it privately.

## First Dunnowhere test scene (22 Dec 2026)
- Owner approved animating the storyboard as a PRIVATE test, not for posting. Made: `engine/output/dunnowhere-test-1.mp4` (14 s, 1080x1920; not in git).
- Rebuild: `test_scene.py OUT` (sound, timing, lip sync), `film.cjs OUT/cfg.json OUT/full 3` (about 8 min), then ffmpeg. All in `engine/renderer/dunnowhere/`.
- Choices: 12 poses a second like stop-motion; Pam's voice is Kokoro `bf_emma` at 0.88 speed (flattest of eight measured).
- Checked: every frame, cuts, loudness (-15.6 LUFS). Sound checked by measurement only, needs the owner's ears.
- Waiting for the owner's verdict. Not yet: captions, town set. Buffer queue untouched.

## Voices redone (22 Dec 2026)
- Owner rejected the Kokoro voices in test scene 1 (Pam dull, scream terrible) and said the mouth was too simple.
- New voice tool: Qwen3-TTS 1.7B VoiceDesign (Apache-2.0, free, runs here on CPU, about 5 s per second of speech). Invents original voices from a written direction. Lives in /opt/tts (not in git; reinstall: venv, `pip install qwen-tts`, `apt-get install sox`, download Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign with HF_HUB_DISABLE_XET=1). Script: `engine/pipeline/act_voice.py jobs.json`.
- Auditions and their directions: `engine/assets/voices/auditions/`. 3 Pams, 4 Kevins, waiting for the owner's pick.
- To keep a chosen voice the same in every episode: feed our own chosen clip to the matching "Base" model (not tried yet).
- New talking mouth in `cast.js` (`set.talk(VIS.xx)`): 18 shapes, teeth, tongue, moving jaw. Not yet wired into the test scene.
- Next: owner picks voices, then match mouth shapes to the real sounds and re-render.

## Voices chosen (22 Dec 2026)
- Owner picked Pam 2 (grand), Kevin 1 (pure scream) and Kevin 2 (speaking). Saved in `engine/assets/voices/cast/`.
- `engine/pipeline/lipsync.py` times every letter in a recording and gives the mouth shape for it. Needs /opt/tts/w2v (facebook/wav2vec2-base-960h). Words must be spelled out in its WORDS list.
- Test scene 2: same story, plus Kevin saying "The knee! The knee moved!" to Pam before he screams, and gestures for Pam. Run `test_scene.py` with /opt/tts/v/bin/python. Bodies move at 12 poses a second, mouths at 24.
- Test scene 2 rendered and checked (17.4 s, -15 LUFS): `engine/output/dunnowhere-test-2.mp4` (not in git). Sent to the owner, waiting for a verdict. A speech checker hears Kevin's first word as "pick/big" instead of "the".

## The town (22 Dec 2026)
- Owner said "Build the town next" after test scene 2. `engine/renderer/dunnowhere/town.js` is one connected set: news desk, lake and Knee, welcome sign, jetty, and Main Street (Bread Again, numbers 5, 7 and 8, the gap where 6 should be, Town Hall, Soup, Office, bus stop). Waiting for the owner's approval.
- Use it in any scene: `import * as W from './town.js'; W.town(); W.sky(scene)`. Stills: `studio.html` with `town:1`. Sign font: Lilita One (OFL, free for commercial use).
- `engine/pipeline/same_voice.py` speaks new lines in Pam's or Kevin's approved voice (needs /opt/tts/base = Qwen3-TTS-12Hz-1.7B-Base, Apache-2.0). Its match score is weak evidence; always listen.
- `engine/pipeline/talk.py`: shared helpers for placing lines and making mouth tracks. `tour.py` + `tour.html`: the 15.5 s town tour, a good template for new scenes.
- Town tour rendered, checked (15.5 s, -15 LUFS) and sent to the owner: `engine/output/dunnowhere-town-tour.mp4` (not in git). Private, not posted.

## First three episodes (23 Dec 2026)
- Owner approved the town ("loving the town so far continue cooking").
- Scripts and 12 storyboard pictures are on a private page, "First three episodes". Stories stay out of this repo while it is public. Waiting for the owner to pick which to film and a voice for Brian (auditions in `engine/assets/voices/auditions/brian-*.flac`).
- `studio.html` stills now also take `aim`, `head`, `look`, `lid` per character, plus `cards` (held signs), `puffs` and `desks` per picture.

## Brian cast, first episode, new plan (23 Dec 2026)
- Owner picked the glum voice for Brian: `engine/assets/voices/cast/brian-test1.wav`, name `brian` in `same_voice.py`.
- First full episode is being filmed. Its files are in `engine/output/episodes/` and stay out of this public repo.
- `docs/monetisation-plan.md`: checked rules, episode checklist, and long episodes, approved for later. Shorts first.
- Owner creative input so far: absurd town concept, the name Dunnowhere, cast approval, rejecting the first voices, picking Pam 2, Kevin 1+2, glum Brian.
- Episode 1 finished and checked (27 s, 1080x1920, -16 LUFS, captions burned in): `engine/output/number-six.mp4`, not in git. Sent to the owner 23 Dec, waiting for approval. Not posted.

## Episode 1 reworked after owner feedback (23 Dec 2026)
Owner: Kevin stands for the viewer, so he must be calm, relatable and conversational. The old Kevin was too shocked, too animated and inconsistent.
- **Kevin's rule from now on:** talks quietly like to a mate, small normal gestures, reacts with eyes first. No shouting or arm waving unless a story really needs it.
- New Kevin voice: `engine/assets/voices/cast/kevin-calm.wav` (waiting for owner's OK). Record ALL his lines for an episode in one take, then cut them up, so the voice cannot drift.
- `engine/renderer/dunnowhere/reach.js`: hands that hold real objects, feet that stay planted while he walks.
- Movement now runs at 24 poses a second. 12 looked choppy.
- Letterbox has a working flap. Show cause and effect: write, post, reply comes out, take it.

## Dashboard: live YouTube numbers through vidIQ (23 Dec 2026)
- The owner rejected exporting Studio files by hand, so that upload box is gone. The owner connected vidIQ (free plan, 150 credits a month).
- Free, on every open: subscribers, total views, credits left. On the Refresh button (5 credits): the per-video report. Per video picked (5 credits): the retention curve.
- Buffer now feeds only Instagram and TikTok; its YouTube stats go stale.
- The report starts at 1 Dec 2026, so the "last 90 days" goal needs a rolling start date from March 2027.
- Stayed-to-watch vs swiped comes from Studio through vidIQ's browser extension (report shorts_stayed_to_watch, 5 credits), so it only updates on the owner's computer. Refresh now costs 10 credits.
- First readings: lock 60.8% stayed, cut 63.6%. The rule-of-thumb aim is 70%.
- The nightly snapshot task saves nothing; today's chart point is saved when Refresh is pressed.
- First finding: the lock Short's biggest drop is from about 4 s to 8 s.

## Episode 1 "Number Six" v2 finished (23 Dec 2026)
- 36.0 s, 1080x1920, 24 fps, -16.1 LUFS, every spoken line heard by the speech checker, only planned cuts.
- AWAITING OWNER APPROVAL: Kevin's calmer voice, Pam's new line. Not posted or scheduled.

## New first episode: "Brian Is Fine" (23 Dec 2026)
- Owner shelved "Number Six" (jokes unclear) and approved the one-minute "Brian Is Fine" script. Brian's soup level rises slowly across the series.
- Lines recorded: three takes each for Kevin (`kevin-calm` in `same_voice.py`) and Brian. WAITING: owner picks a take each.
- All voices are on a private page, "Dunnowhere voices". Page work moves to its own session; this one builds the office sets.
- Owner feedback on the first recordings: lines too short, Brian should sound camp, Kevin sounded like AI. Script now has full sentences; three new voices each made for Kevin and Brian. Owner picked RELAXED Kevin and DRY Brian (`kevin-relaxed`, `brian-dry` in `same_voice.py`). Use these from now on.
- Office, corridor and lunch room built (`engine/renderer/dunnowhere/office.js`); nine test stills posed.

### Physics check for every episode (owner rule, 23 Dec 2026)
Owner spotted Kevin's hand behind the bread roll. Before any film is shown: every held object must sit in or be wrapped by the hand, nothing passes through anything else, feet and hooves stay on the floor, and food changes when it is dipped or bitten. Measure it (each episode page has `window.check(t)`), then look at close-ups. Do not judge from the wide shot alone.

**Brian Is Fine, first full cut done 23 Dec 2026** (71 s, `engine/output/brian-is-fine-v1.mp4`, private). WAITING: owner to watch and approve. Not uploaded or scheduled anywhere.

**Owner feedback on v1 (23 Dec 2026):** loves it. v1 is now the MINIMUM quality standard for every episode. Kevin's voice and delivery: keep exactly as is. Rules for this and later episodes:
- Brian: same voice, more tone, commas and comic pauses.
- Give jokes room. Slightly longer videos are fine.
- Every episode needs one loud, shocking moment from a side character (here the Horse) to set off the calm Kevin and Brian chat. The two of them stay calm.
- Small face expressions (eyebrows, eyelids, mouth corners) matched to each line. Gentle, never exaggerated.
- `engine/renderer/dunnowhere/chaos.js`: reusable horse scream face, bursting walls, plaster, dust and splashes.

### Brian Is Fine, version 2 (23 Dec 2026): sent for approval, not posted
- `engine/output/brian-is-fine-v2.mp4`, 89.4 s, 1080x1920. Version 1 is kept beside it.
- User on the new sounds: loves Brian's new takes and the horse neighs. First line re-recorded: no gap before a name ("soup, Kevin"), pause after it.
- **Voice rule:** never stretch pauses inside an approved take. What the user approved on the voices page is exactly what goes in the video. Pauses go between lines, not in the middle of a phrase.
- Horse neighs are real recordings, CC0 (see `engine/assets/sfx/SOURCES.md`).
- Saves time: when one line changes, later shots only shift by whole frames, so render just the changed shot and reuse the rest.
- Next: user approval, then title and description for approval. Nothing goes to Buffer before that.

### Feedback on Brian Is Fine v2 (23 Dec 2026): not approved for posting, hook needs work
- User: the calm base story is good, but it needs something that catches and keeps attention. Friends: too random. The horse being the manager doesn't make sense in a first episode; maybe episode 2.
- Research (vidIQ, 30 credits, 25 left until 23 Jan): breakouts this month are animated people whose bodies are food, and one character with one problem, a day counter and viewer votes. Two were studied beat by beat (109 s and 95 s): one question in the first line, every scene pushes the same question, answer held to the end.
- Working rule: one strange thing per episode, one question, and don't answer it early. Awaiting the user's pick of direction before any script or filming.

### New episode 1 storyboard (24 Dec 2026)
- Owner picked a new first episode to answer the v2 feedback (stronger hook, shows the whole town, one clear problem). Storyboard made with the real characters and town: 12 shots, about 101 s. Waiting for the owner's approval; nothing filmed.
- Private page: https://claude.ai/artifact/5HoeTnSss2hA6WJsPb3WHK (comments there wake the chat). Storyline and stills scene are only in `engine/output/episodes/walk-home/` (not in git): `board.html` renders the stills through `film.cjs`, `page/` is the storyboard page.
- Next: storyboard approval, then two new voices for approval, then new props, then filming.
- Owner likes the storyboard so far but has not approved it yet. First: Brian's voice. Owner says it still sounds like AI (tone and pitch together) and wants it as human as Kevin's.
- Cause found: Kevin's direction asked for unscripted chat (hesitations, uneven rhythm, words running together, "not acting") with ums written into his lines. Brian's asked for drawn-out vowels and perfect comic timing on tidy sentences. Brian (about 151 Hz) also sat almost at Kevin's pitch (about 140 Hz).
- **Voice recipe from now on:** direct every character as unscripted chat, write ums and half-starts into the lines, and keep each character's pitch clearly apart.
- Six new Brian voices are on the voices page (gravelly, mumbly, soft, older, northern, Aussie). Waiting for the owner's pick. `brian-dry` is no longer approved. Raw takes and their directions: `engine/output/episodes/walk-home/voice/` (not in git).

### The walk home: voices picked, filming (24 Dec 2026)
- Owner chose the **gravelly** Brian (`brian-gravel`) and asked for the finished video by morning, which approves the storyboard. Nothing may be posted before the owner has watched and approved it.
- Mayor Fog and the baker: the owner let us pick for now and will decide after watching. In use: `fog-drifty` and `baker-gran`. Two other options for each are on the voices page. Swapping one means re-recording two lines and re-rendering those shots.
- New film lives in `engine/output/episodes/walk-home/` (not in git): `lines.json` (words), `ep.py` (timing, sound, captions), `film.html` (every shot), `voice/final/` (chosen takes).
- `lipsync.py` now spells unknown words by itself, so new scripts no longer need every word added by hand.
- Order that works: record, check every take with speech recognition, build timeline, small draft of the whole film, fix, full render, final checks.
- **Version 1 finished and sent to the owner**: `engine/output/the-walk-home-v1.mp4` (not in git). 104 s, 1080x1920, 24 fps, 2,498 frames, -15.3 LUFS, peak -1.8 dBFS. Checks passed: no blank frames, every cut where planned, speech recognition hears every line, captions looked at.
- Full render took about 80 minutes with 3 browsers. Waiting for the owner's feedback and final picks for Mayor Fog and the baker. After approval: title and description for approval, then posting only with a clear yes.
- **Feedback on version 1 (24 Dec)**: baker's voice stays (Yorkshire). Mayor Fog changed to Hushed. The baker's arm ended in mid-air, so it looked like it came from nowhere. Version 2 fixes both.
- **New rule for the physics check: no limb or prop may end in view.** Anything reaching into a shot must run on until a wall, door frame, counter or the edge of the picture hides its end. Check it on the way in and the way out, not on one still.
- When only some scenes change, render just those frames, reuse the rest, and compare one fresh frame per reused shot with the old one.
- **Version 2 finished and sent to the owner (24 Dec)**: `engine/output/the-walk-home-v2.mp4` (not in git). 103.6 s, 2,487 frames, -15.4 LUFS, peak -1.7 dBFS. Hushed Mayor Fog, Yorkshire baker, arm fixed. All checks passed. The owner is a fan of the episode "for now"; that is not a yes to posting. Next: title and description for approval.
- Episode 2 (about the Horse): story ideas and storyboard are being made in the voices chat.
- **The owner approved version 2 of The Walk Home (24 Dec), and said not to post or queue anything for now.** The finished file is held in `engine/output/`. Draft title and description written, waiting for approval. Posting needs a new, clear yes.

### Episode 2: in production (24 Dec 2026)
- The owner approved the storyboard and the Horse's new design, and asked for the finished film. Voices, look, captions and sound style stay the same as episode 1 version 2. Funny moments get held pauses.
- The story's big open question now has a decided answer. It is only hinted at in this episode. The answer is kept with the episode files, not here.
- Film files live in `engine/output/episodes/nobody-mention-it/` (not in git), built the same way as episode 1.
- Nothing gets posted or queued without a new, clear yes.
- **Episode 2 version 1 finished and sent to the owner (24 Dec)**: `engine/output/nobody-mention-it-v1.mp4` (not in git). 130.2 s, 1080x1920, 24 fps, 3,124 frames, -15.8 LUFS, peak -1.8 dBFS. Checks passed: no missing frames, cuts where planned, speech recognition hears every line in the final mix, captions looked at. Waiting for the owner's verdict. Not posted, not queued.
- Full render took under an hour with 3 browsers. A 216-pixel draft of every third frame takes about 5 minutes and catches most problems first. Always look at the draft with captions on: they covered a sign that mattered.

### Change of direction: shorter episodes (24 Dec 2026)
- The owner is not happy with episode 2 version 1. Parked for now, reasons not given yet. Do not post it.
- Friends' feedback on The Walk Home: not enough wow, weak hook at the start. The owner suggested 30 to 40 seconds with a cliffhanger or an open question.
- What went wrong in The Walk Home: the problem is only explained at 22 s, and the on-screen meter moved from 3% to 14% over the whole film, so nothing got worse.
- **Proposed rules for short episodes:** something impossible already happening in the first frame, one problem that keeps escalating, funny on its own, ends on a question.
- Three storyboards of about 35 s sent for the owner to choose from. Nothing filmed. Test scenes: `engine/output/episodes/short35/` (not in git).
- **24 Dec, new episode 1 chosen and made:** the owner picked the second storyboard, with the note that it must make sense to someone who has never seen the show. Version 1 is about 39 s (video and scene files are not in git). Waiting for the owner's opinion. Nothing posted or queued.
- Rules added for a first episode: introduce one strange thing at a time, give a reason for it, and mark the main character clearly.
- **24 Dec, owner's feedback on the new episode 1:** still too much for a pilot. Parked, may suit a later episode. Rules for the pilot: ordinary people in an ordinary place, very few characters, exactly one impossible thing, funny and shocking but easy to follow. The world gets stranger in later episodes. New story ideas sent, waiting for the owner's choice.
- **24 Dec, episode shelf:** the owner wants every finished episode kept for use as later episodes. All five are on one private page, with their scripts, scene files and voice recordings (artifact d5ee743f-e8e7-4222-bf67-06351a80201f; `sources.json` holds the scene files as path and text, `voices-*.wav` are joined clips with cue lists in `sources.json`). Add every new episode there when it is finished.
- **Tone set by the owner:** dialogue and nuance like a deadpan workplace documentary (awkward pauses, looks to camera, small talk), with the one impossible element drawn from big science fiction comedy. Our own characters and stories only, nothing copied from existing shows.
- **24 Dec, pilot openings:** eight pilot ideas worked up with a key picture, first two seconds, build, wow moment and last shot (private artifact "Eight pilot openings"). Waiting for the owner to choose one to storyboard.
- **24 Dec, two pilots chosen for storyboards:** the owner picked two of the eight openings and asked for the graphics to be the priority, because every later episode will copy them. Clear, one thing per shot, a wow moment, smooth, no physics errors.
- Both storyboards are done as finished-quality stills with timing, lines and sound, plus one short silent moving test each (private artifact "Pilot storyboards"). Scene files: `engine/output/episodes/pilot/` (not in git; a copy is on the episode shelf artifact). Waiting for the owner to choose which one to film. No voices recorded, nothing posted or queued.
- **New series look:** real contact shadows, soft depth blur, a colour grade with deeper contrast, warm key light against cool rim light. Gold light is only used for the impossible thing. Each character and important object keeps its own colour.
- **Storyboard check that works:** view every still at phone size for clarity, then zoom in on each hand, foot and prop at full size. The zoom caught a hand not touching a phone, a badge sticking out past a shirt and a hand inside a collar.

### Voices that end properly, and the pilot (24 Dec 2026)
- **Owner's rule for every character:** a statement must never go up at the end like a question. `engine/pipeline/endings.py` measures the end of each sentence and marks the ones that rise. Run it on every take before using it.
- **Why it happened:** short lines were recorded one at a time. In the last three episodes 9 of Brian's 36 statements clearly rose, and 5 of Kevin's 22. Mayor Fog's reference clip rises too, so he needs a new one before his next episode.
- **Voice recipe from now on:** record all of a character's lines for a scene in one take, with " ... " between them, then cut. Then check three things: every word is right, no statement rises, and the typical pitch of each sentence stays close (Brian's chosen take stays within about 4 semitones, others wandered by 9). Record two or three takes and keep the steadiest.
- **Brian's new voice:** `brian-velvet`, picked by measurement while the owner was asleep. Five more are on the private voices page for comparison. Waiting for the owner's verdict.
- `engine/pipeline/turbo_voice.py` is a second free voice tool, about three times faster. Tested, not used yet. Its takes came out higher than we want for Brian.
- **The pilot is finished, version 1 (24 Dec 2026)**, made from the approved storyboard: 39 s, 1080x1920, 24 fps, -15.4 LUFS. It is on the private episode shelf. Waiting for the owner's verdict on the film and on Brian's voice. Files are in `engine/output/episodes/cupboard/` (not in git). `ep.py` takes any voice recording as an option and re-times the whole film around it, so swapping Brian's voice means one command and a new render (about half an hour).
- **Rendering tip:** one browser only uses about one processor core however many pages it has open. Run four separate `film.cjs` processes with a quarter of the frames each.
- **Check moving arms near walls and door frames.** Stills looked fine, but the frame-by-frame look caught an elbow going through a door frame.
- **Owner's verdict on pilot version 1:** Brian's new voice is approved (`brian-velvet`). The film feels slightly rushed, has no main punchline, and one arm pose was the wrong way round. Going a little over 40 seconds is fine, the length is only a guide.
- **Next:** version 2 with longer pauses, the corrected pose and a proper punchline ending. Ending ideas sent with test pictures, waiting for the owner to choose.
- **Rule added:** every episode needs one clear main joke, set up early and paid off at the end. Check that hands push with the palm and thumbs are on the right side.
- **Pilot version 2 (24 Dec):** the owner chose the main joke. New ending, a longer suspense beat at the start and slower pauses. One minute. Rendered, checked on every frame and sent to the owner; waiting for their answer.
- **Pilot version 3 (25 Dec):** new lines, a real fright, an older voice for one character after the twist, and three physics errors fixed that the owner spotted. 64 seconds. Every frame passed the stricter check. Sent to the owner; waiting for their answer.
- **Pilot version 4 (25 Dec):** one shocked line re-recorded in the character's own approved voice, a calmer and more believable reaction, one flat line re-recorded, and the weak middle joke replaced (the owner chose the first of four options). 67 seconds.
- **Pilot final version (25 Dec):** same as version 4, plus one hand in the last shot that only touched with its fingertips now rests properly. Finished; not posted. Title, description and posting date still need the owner's yes.
- **Rule added:** an existing character only ever speaks through a clone of their approved voice (`same_voice.py`), whatever the emotion. A newly designed voice sounds like a different person. Reactions stay small and human: a freeze, a blink, a lean, never jumping or flailing.
- **Check for robotic lines:** measure the time between word starts. Nearly equal gaps sound like a machine, even when the pitch moves. `age_voice.py` gives a finished take the older sound.
- A held object must be gripped, with fingers closed around it. If it only touches the palm it looks glued on.
- Disk: delete the full-size frames of finished versions before a new render. They take about 2.4 MB each and filled the disk once.
- **Physics check, required for every film from now on:** `node engine/renderer/dunnowhere/collide.cjs cfg.json out.json workers from to step` measures how deep any hand, arm, body, prop, beard, door or wall goes into another one. The film page must offer `window.physics(t)`. A film is only sent to the owner when the report is empty over the whole film. Never exempt a pair from the check just because the parts are worn or attached: version 2 went out with a cape inside a door, a beard drifting on the face and a hand through a thin object because those pairs were exempt or too loosely limited. The tool now also reports a hand that comes out of the far side of a thin object. The tool cannot see a hand that is the wrong way round or floating next to an object, so also zoom in on every moment of contact by eye.
- Nothing gets posted or queued without a new, clear yes.

### Standing rules saved (26 Dec 2026)
- The owner approved one list of everything learned so far. It is now `CLAUDE.md`.
- Two checking tools were made permanent: `engine/pipeline/check_voice.py` and `engine/pipeline/check_film.py`. Both were tested on the finished pilot.
- Episode 2: the owner likes the story. Next: storyboard, plus designs for the new characters, for approval.

## 26 Dec 2026: episode 2, first full version
- Finished film: `engine/output/the-pay-rise-final.mp4` (full quality) and `the-pay-rise-share.mp4` (under 30 MB). 2 min 4 s, 1080x1920, 24 fps, -15.5 LUFS. Spend: $0.
- Sources: `engine/output/episodes/payrise/` (film.js, ep.py, lines.json, voice/). Copy on the private episode shelf.
- Checks: collision report empty on every frame, no stray cuts or odd frames, every line heard by speech recognition. Nobody has judged the voices by ear yet.
- Waiting for the owner: notes on the film, and approval of the new character looks in it. Not posted or queued.
- Lesson: captions sat on the key prop in one scene, and a shadow on a fingertip looked like a hole. Zoom in on both before the full render.

### 27 Dec 2026: episode 2, version 2, rough cut (waiting for the owner's verdict)
- Version 1 was judged boring. New script approved, then a rough cut made from still pictures with mouths that move: 92 seconds, first word at 0.2 s, 24 lines picked from 16 new recordings, and the show's first original tune (made in code, no licence needed).
- Kevin's voice now sits clearly above Brian's and moves around much more than in version 1. No "er" or "um" anywhere.
- New sets and props: open office with double doors at the back, floor button, ceiling speakers, sandwich trolley, motorbike with sidecar.
- **Do not start the full animation until the owner has watched the rough cut and said yes.** Nan's, the sandwich lady's and the office staff's looks are also waiting for approval.
- To fix in the full version: hair spikes poke through the two helmets; run the every-frame collision check (not run on the rough cut).
- Files (not in git): `engine/output/the-pay-rise-v2-rough-cut.mp4`, `engine/output/new-looks-v2.jpg`; source in `engine/output/episodes/payrise2/` (`rough.js`, `props.js`, `ep2.py`, `lines.json`, `build/`).

### 27 Dec 2026: episode 2, version 2, full film
- The owner watched the rough cut and asked for the full film with fixes: conversational voices, a slower and lower punchline, a proper interview room, quieter music, a sadder Brian, and hands that really grip.
- Hands now have a second finger joint and a moving thumb (`cast.js`). `set.grip(side, knuckle, tip, thumb)`. Shoes are two separate pieces for everyone, because one thin web joined them when the feet moved apart.
- `reach.js` now lists every arm or leg that falls short of its target. It found a phone floating up into a hand and a palm stopping 4 cm short of a door frame. The pass-through check cannot see that kind of error, so run both.
- Shadows on characters are softer: `PCFShadowMap` with a sun radius of 5. A hard shadow of a head looked like a dent in a shoulder.
- Music is at least 19 dB under every line, and silent around the punchline.
- Sources (not in git): `engine/output/episodes/payrise2/` (`anim.part.js`, `head.js`, `grip.js`, `props.js`, `ep3.py`, `lines.json`) and the private episode shelf.
- Not posted or queued.
- Finished and sent 27 Dec: `engine/output/the-pay-rise-v2-final.mp4` (full quality) and `the-pay-rise-v2-share.mp4` (under 30 MB). 1 min 49 s, 1080x1920, 24 fps, -15.9 LUFS, spend $0. Waiting for the owner's verdict.
- Hands that go from rest to a gesture in 0.2 s look jerky. Allow about half a second, and list any hand that moves more than 10 cm in one frame before the full render.
- The cloud machine can restart right after a turn ends. Stay in the turn while a long render runs, and render only missing frames so it can carry on.
- Owner's verdict 27 Dec: "other than that all good good job", with two fixes, both done and sent the same day: one line recorded again with no processing, and real CC0 recordings for the chewing (sources in `payrise2/sfx/SOURCES.md`). Same length, same file names. Not posted or queued.
- 27 Dec, later: the owner heard three of Kevin's lines and one of Brian's as robotic or the wrong tone, and asked for voice drafts before any more animation. Three new takes of each are on a private page, waiting for picks. Drafts and scripts: `engine/output/episodes/payrise2/drafts/`. Nothing re-animated, posted or queued.
- New way to get acted lines: `act_voice.py` performs the line from a written direction, then `engine/pipeline/express_voice.py` converts that performance to the approved voice. The same script also records with an emotion setting. Chatterbox, MIT licence, free, weights in `/opt/tts/cb/full` (download again from ResembleAI/chatterbox if missing). To force stress on one word, record it after a short contrasting sentence and cut that off.
- 28 Dec: owner's notes on the voice drafts: the pay line leaned on one word far too much and lost Kevin's voice; Brian's take B had the right tone but was still a little robotic and not quite him. New takes of both are on the same private page (`drafts/round2/`), waiting for picks. The interview and horse lines had no comment yet. Still nothing re-animated, posted or queued.
- `engine/pipeline/voice_match.py` is a stricter likeness test. A take converted from an acted performance loses some of the character: convert it again using the character's own film lines as the target, or record it with `same_voice.py` using a clip in the right mood.
- 28 Dec, later: the owner said to use the takes picked on the page, with a very slight lift on "you" in the pay line. Their picks were stored only on their own device, so the film uses the ones the page showed as picked by default (pay line D, Brian E, interview A, horse A). **Not yet confirmed.** The page now saves picks to its database (`picks/current`); it was still empty when the film was finished. The lift is a soft volume rise on that one word, with pitch and speed untouched.
- Episode 2 version 3 finished and sent: `engine/output/the-pay-rise-v3-final.mp4` and `the-pay-rise-v3-share.mp4`, 1 min 52 s, -16.2 LUFS, no collisions in the 406 redrawn frames, spend $0. Version 2 files are kept. Not posted or queued.
- Changing a line is now quick: `ep3.py` moves everything after a new line by a whole number of frames, so untouched shots are reused and only the changed shots are drawn again (`payrise2/drafts/previous/map.py`).
- 28 Dec, last: the owner's real picks were pay line D, Brian F, interview C, horse B (also saved on the picking page). Version 3 used the wrong defaults and is replaced. **Episode 2 version 4** is finished and sent: `engine/output/the-pay-rise-v4-final.mp4` and `the-pay-rise-v4-share.mp4`, 1 min 49 s, -16.1 LUFS, no collisions in the 284 redrawn frames, spend $0. Waiting for the owner's verdict. Not posted or queued.
- Lesson: any page where the owner picks something must save the picks to its database from the start. Confirm the picks before drawing anything.

### 29 Dec 2026: episode 2 approved
- The owner called version 4 "perfect". Taken as approval of the film and of the new looks in it. They asked for everything about it to be remembered: the general lessons are in `CLAUDE.md` under "The approved recipe", and the full version with the script and voice settings is private (`payrise2/RECIPE.md`, also in `sources.json` on the episode shelf).
- New tool: `engine/pipeline/mood_voice.py` says a line in a character's own voice while copying the mood of another take.
- Not posted or queued. Posting still needs a clear yes.

### 29 Dec 2026: posting plan rethink (the owner said yes, 29 Dec)
- The owner is fine with taking See Inside It off TikTok, Instagram or everything, to put more behind Dunnowhere.
- Recommended: let the See Inside It queue finish (last post 31 Dec, 6 pm Sydney), then swap all three free Buffer slots to Dunnowhere YouTube, TikTok and Instagram, and launch the pilot on all three on Fri 1 Jan at 6 pm. The old accounts stay online, nothing is deleted there.
- Buffer deletes a channel's queue and its analytics when it is disconnected, and that cannot be undone. See Inside It views saved from Buffer (updated 28 Dec): YouTube 6,166 from 6 posts, Instagram 5,120 from 8, TikTok 2,571 from 8. YouTube has 7 subscribers.
- Two See Inside It posts failed on YouTube because of posting limits: petrol pump (25 Dec) and seatbelt (28 Dec). On launch day, check that the YouTube post really went out.
- TikTok's payments for views: most sources say Australia is not included. Not confirmed on an official page.
- **Agreed 29 Dec:** pilot on YouTube, TikTok and Instagram on Fri 1 Jan 2027, 6 pm Sydney. Still to come first: the owner creates the three accounts, approves the profile picture, banner, bios, description and hashtags, and swaps the accounts in Buffer after the 31 Dec 6 pm post. The Pay Rise is planned for Mon 4 Jan, 6 pm; its title and description need approval.
- **Owner's idea for later:** if the show really takes off after the first couple of videos, add an end credit where viewers pick the next character. Check for this at the 10 Jan review.
- **Channel art made 29 Dec, waiting for the owner's approval:** banner (2560x1440, checked at phone, computer and TV crops, overlap check empty), three profile picture options (Kevin recommended) and bios. Files in `engine/output/channel-art/`, scene in `engine/output/episodes/channel/`, copies on the private episode shelf under `channel-art/`.
- Clean copies of the two See Inside It videos that failed on YouTube are in `engine/output/see-inside-it/` (petrol pump 37.2 s, seatbelt 37.9 s). The originals are still in Buffer.
- **29 Dec: the owner approved the banner** and asked for better profile picture ideas (the first three were film stills). Six new ones made on plain bright backgrounds, overlap check empty: `engine/output/channel-art/profile-ideas/`, scene `engine/output/episodes/channel/profile.js`. Waiting for the owner's pick; the shrug is recommended.
- **29 Dec: profile picture chosen by the owner: "Behind the sign".** Final file `engine/output/channel-art/profile-final.png` (1080x1080, checked as a circle at small sizes, overlap check empty), backed up on the shelf. Bios are written but not yet confirmed. Next: the owner creates the three accounts.
- **1 Jan 2027, 9:45 pm Sydney:** the owner was setting up the YouTube channel and found the first banner cut everyone off at the neck in the "all devices" strip. New banner: `engine/output/channel-art/banner-youtube-2048x1152.jpg`, whole cast and sign inside that strip, overlap check empty. Rule for banners: everything that matters goes inside the middle 1235 x 338 pixels of 2048 x 1152.
- The pilot did not launch on 1 Jan at 6 pm: nothing was queued, because the title, description and hashtags still needed the owner's yes. It needs a new time.
- **Buffer failed on YouTube five times** for See Inside It: petrol pump 25 Dec, seatbelt 28 Dec, tap card 29 Dec, traffic lights 30 Dec, toilet 31 Dec. Copies of all five are in `engine/output/see-inside-it/`. Recommended: schedule Dunnowhere on YouTube in YouTube Studio, and use Buffer for TikTok and Instagram only.
- **Owner's yes, 1 Jan 2027:** pilot launches Sat 2 Jan, 6 pm Sydney, with the approved title, description and hashtags (`engine/output/launch/pilot-text.txt`, video beside it: 66.5 s, 1080x1920, -15.4 LUFS). Nothing is queued yet: the new TikTok and Instagram accounts are not connected to Buffer.
- **Buffer and YouTube (Buffer's help page, read 1 Jan 2027):** automatic YouTube Shorts are switched off on the Free plan for now. Google limits all Buffer customers together. Free plan can only use Notify Me (a phone reminder, then post by hand). Paid plans: 10 Shorts per channel in 24 hours. TikTok (15 a day) and Instagram (50 a day) are not affected. Plan: schedule YouTube in YouTube Studio, use Buffer for TikTok and Instagram only, so only those two accounts need swapping. Check the page again before relying on Buffer for YouTube: support.buffer.com/articles/temporary-youtube-shorts-limits-Ao73PFhXaG
- **Pilot thumbnails (1 Jan 2027):** three options sent, 2160x3840 JPG, about 1.3 MB each (`engine/output/thumbs/`). Posed from the film's own sets in `episodes/cupboard/thumb.js` with lettering from `thumb_type.py`. Overlap check empty on all. Waiting for the owner to pick. Upload from a computer in YouTube Studio. At full size render one picture at a time; two at once timed out. Every episode gets a thumbnail from now on.
- **ElevenLabs Starter, looked into at the owner's request (advice given, nothing bought):** owner's screenshot shows US$1 first month until 12 Jan, then US$6 a month, commercial licence included. 30,000 credits, 1 credit per character with Eleven v3 (their help centre, via search). Our scripts are roughly 1,100 to 2,300 characters, so about 3 episodes at 5 takes a line. Advice: not needed for launch; if bought, buy when episode 3's script is ready and before 12 Jan, test blind against our free voices, cancel before it renews unless it wins. Their site is blocked from here, so terms were not read directly.
