# Standing rules for every Dunnowhere episode

The owner approved these on 26 Dec 2026 so that they never have to repeat them. Read this file before writing, recording, animating or sending anything. Newer feedback from the owner wins: update this file the same day. Where older notes in PROGRESS.md disagree, this file wins.

**This repository may be public.** No titles, scripts, storylines or dialogue in git. Those stay with the episode files in `engine/output/` (ignored by git) and on the private episode shelf.

## Voices
- Conversational: a real person chatting, with ums, half-starts and uneven rhythm. Write them into the lines.
- Thinking words ("um", "er", "so") must sound human. Any pause around them is very short. If the "er" sounds robotic, use another word or drop it (owner feedback, 27 Dec).
- Warm, varied tone in every line. Nothing flat, robotic or read aloud.
- A statement never goes up at the end like a question.
- An existing character only ever speaks through a clone of the approved voice (`same_voice.py`), whatever the emotion: `kevin-relaxed`, `brian-velvet`. Never design a new voice for one line. `age_voice.py` adds the old-throat sound.
- Kevin is calm, relatable and stands for the viewer. Shocked Kevin still sounds like himself: no jump to a high pitch.
- Brian is warm, camp and witty. The joke is never his sexuality.
- Keep characters' pitches clearly apart.
- Record all of a character's lines for a scene in one take with " ... " between them, two or three takes, keep the best. Never stretch or cut pauses inside an approved take.
- A new character's voice needs the owner's approval. Never copy a real person's voice.

## Pauses and pacing
- Every joke and reveal gets a held, dramatic pause. Nothing feels rushed.
- Pauses go between lines, never inside a phrase. No gap before a name.
- Give suspense extra time before a reveal.
- The most important line of an episode is slow and low, with quiet before it and after it, and no music under it. If it sounds rushed, it has no impact (owner feedback, 27 Dec).
- Music sits well under the voices: at least 20 dB quieter while anyone speaks (owner feedback, 27 Dec: it was too loud).
- Never boring (owner feedback on episode 2, 27 Dec). It had 59% silence and no speech for 7 seconds. Keep the talk moving, start fast, and save the one or two long silences for the biggest moments.
- About 40 seconds is only a guide. Longer is fine when the joke needs it.

## Acting
- Never slow down or pitch-shift a finished voice take: the owner heard it as robotic and not the character. Record a new take in the right mood, copying from that character's own lines in the same film, and measure the single line, not the whole take.
- Use real recordings for natural sounds like chewing, never made-up noise (it sounds like static). FSD50K on Hugging Face has them: check each clip's licence, use CC0. Time the movement to the sound.
- Hands take about half a second to come up or go down. Faster looks jerky.
- Reactions are small and human: a freeze, a blink, a lean, an eyebrow. Never a kids' cartoon, no flailing or jumping.
- Faces change gently to match each line: eyebrows, eyelids, mouth corners. Nobody is blank.
- The situation is outrageous. Kevin and Brian stay calm. Big moments come from what happens, not from overacting.

## Physics (no errors at all, in any film)
- Nothing passes through anything: hands, clothes, capes, hair, beards, doors, walls, props.
- Attached things (beard, hair, tie, badge) stay fixed to the body and do not drift.
- Held objects are gripped, with fingers closed around them. Nothing looks glued on or floats beside a hand.
- Fingers and thumb visibly close round what they hold, from the first frame to the last. Check from both sides, and through the moment of picking up and putting down.
- Every arm must really reach its target. Empty `globalThis.OUT_OF_REACH` before each pose and read it afterwards (`reach.js`): it lists each arm or leg that fell short.
- Hands push with the palm, thumbs on the right side, no arm bent backwards.
- A resting hand rests with the whole palm, not only the fingertips.
- Feet and hooves stay planted. Walking looks like walking.
- No limb or prop ends in view. It runs on to a wall, frame, counter or the edge of the picture, on the way in and out.
- Show cause and effect. Food changes when bitten, flaps open, buttons go down. Movement is smooth, never choppy.

## Art style
- The finished cupboard film is the minimum standard. Graphics come first.
- Clay-looking miniature world, 24 frames a second, 1080x1920, contact shadows, soft depth blur, warm key light and cool rim light.
- One clear thing to look at per shot. A stranger must understand it within a second, on a phone.
- The place stays ordinary so the strange thing stands out. Gold light only ever means something impossible.
- Each character and key object keeps its own colours. New character designs need the owner's approval.
- An interview must look like one at a glance: its own plain room, a chair, a microphone and a name tag. Never next to a door in the middle of a scene (owner feedback, 27 Dec).
- Calm, mostly still camera. One huge picture per episode.
- Captions never cover a face, sign or prop that matters.

## Story and jokes
- Hook in the first second or two, then keep raising the stakes.
- One impossible thing and one clear main joke, set up early and paid off at the end.
- It makes sense to someone who has never seen the show. Give a reason for anything strange.
- Deadpan workplace documentary tone. Every line is at least a full sentence.
- End on a cliffhanger or question with a viewer vote.
- Bring in new characters slowly. The Horse never talks.
- Original characters and stories only. No trending sounds or memes. Search for similar work before pitching, and say what you find.

## Checks before the owner sees any film
Do all of these, fix what they find, and check again. Tell the owner plainly about anything still not right.
1. **Voices:** `/opt/tts/v/bin/python engine/pipeline/check_voice.py jobs.json` on every line. It flags rising ends, even rhythm and flat pitch, and shows drift between lines. It is only a guide: it caught one line the owner called robotic, missed another, and flagged one the owner liked. Compare takes, and check every word with speech recognition.
2. **Draft:** a small version with captions on, before the full render. Check pauses, reactions and captions.
3. **Collisions:** `node engine/renderer/dunnowhere/collide.cjs cfg.json out.json workers 0 N 1` on every frame. The report must be empty. Never exempt a pair of parts just because they are attached. Include every new character and prop.
4. **By eye:** zoom in on every hand, foot, prop and moment of contact, through the whole movement and not on one still. The collision check cannot see a backwards hand, a loose grip or a gap.
5. **Finished file:** `/opt/tts/v/bin/python engine/pipeline/check_film.py film.mp4 cut,times` for dark, frozen or odd frames, stray cuts, loudness and what is heard.
6. **Compare with the cupboard film** side by side. If it looks or sounds worse, it is not ready.
7. Add the finished film and its sources to the private episode shelf.

## Approvals, money and safety
- The owner approves the script, new characters, new voices and the final film.
- Nothing is posted or queued without a new, clear yes. Buffer is read-only until then.
- No paid tool, trial or subscription without asking. Budget: AUD 50 to 100 a month at most, free first.
- No passwords or keys in chat, sheets or git. The connected Google Drive is the owner's university account: no business files there.
- Talk to the owner in plain, short language. They are a beginner.
