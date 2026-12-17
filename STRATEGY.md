# Content Strategy v2: a diversified network (APPROVED by owner, 17 Dec 2026)

Status: APPROVED (4 brands + TikTok as a third platform). Brand configs: engine/brands/brand_a (Wait, What?),
brand_b (Red Flag Department), brand_c (Tiny Disasters), brand_d (Last Line).

## TikTok (added at owner's request)
- **Role:** every brand also posts to TikTok, mainly for reach and test data. It's the same vertical video, so there's
  no extra production cost.
- **Creator Rewards (TikTok's per-view payouts):** probably NOT available to Australian accounts (sources conflict;
  check in-app). It needs 10k followers and 100k views in 30 days, plus videos longer than 1 minute. It's unclear
  whether fully AI-made videos qualify.
- **Making it count:** income comes from brand deals. 60–75 s cuts can be made later if payouts become available.
- **Posting:** TikTok's posting API probably keeps unreviewed apps to private posts (not verified), so TikTok posting
  starts semi-manual: you approve, then upload in the app.

## 1. What changes

- **Before:** one brand, Bob-style history explainers.
- **Now:** a small network of 4 brands, each with:
  - its own audience, personality, look, voice and formats;
  - its own YouTube channel and Instagram account.
- **Approach:** treat the first months as an experiment. Produce a manageable number of videos, measure them, then
  put more effort behind what the audience proves it wants.

## 2. Constraints that shaped the recommendation

### YouTube's "inauthentic content" rule
- **What it says:** since July 2025 the YouTube Partner Program has refused monetisation for content that is
  "repetitive or mass-produced":
  - videos made from a template with little variation;
  - videos easily replicable at scale.
- **July 2026 clarification:** this also covers AI personas discussing sensitive topics such as health and finance.
- **What this means for us:**
  - every brand needs a recognisable original creative identity (recurring characters, a real point of view);
  - each brand needs varied formats;
  - each video needs a human-approved script.
  - Our mandatory approval step helps here.
  - It is also why I recommend **not** launching a money/finance advice brand yet.

### Monetisation reality
- **YouTube Shorts:**
  - Requirements: 1,000 subscribers plus 10M Shorts views in 90 days.
  - From 1 Feb 2027 the views requirement rises to 20M for new applicants.
  - Creators get about 45% of Shorts ad revenue, and Shorts pay very little per view.
- **Instagram:** in Australia it currently pays mostly through brand deals, not per view.
- **Conclusion:** early income is unlikely. Phase 1 is about finding the niches that grow fastest.
  Diversifying improves the odds that one of them hits.

### $0 budget and production limits
- **Gemini free tier:** slow, with frequent 503 errors and long retries. Scripts take 15–60 minutes.
  Script writing is the throughput bottleneck.
- **Rendering:** about 15 min per 50 s video. On GitHub Actions, a private repo gets 2,000 free minutes a month
  (roughly 60–100 videos). A public repo has no minute limit.
- **Human review:** every video needs your approval, so volume must stay reviewable.
- **Starting volume:** about 12 videos a week across all brands. Each is posted to both YouTube and Instagram,
  so that is 24 posts a week.

### AI disclosure
- YouTube does not require its "altered or synthetic" label for clearly animated or unrealistic content.
  Our 3D cartoon style falls in that category.
- We will still add a plain line to every description, e.g. "Animated with AI tools. Characters are fictional."
- Any future realistic-looking format WILL use the platform AI label.

## 3. Recommended brands (4 now, 1 deferred)

Names are working names. Handle availability is checked when the accounts are created.

### Brand 1: "Red Flag Department" (relationship and dating humour)

- **Why:**
  - Highest share potential of any category ("send this to your partner", tagging).
  - Shares are the strongest growth signal on both platforms.
  - Scripts need no fact-checking, so they are fast and cheap to make.
  - Two-character conversation is a natural fit for our animated characters and Kokoro's multiple voices.
- **Audience:** 18–34, both genders, people who are dating, in relationships or in "situationships".
- **Personality:** cheeky, sarcastic, brutally honest. It roasts *behaviours*, not groups of people.
- **Recurring cast:**
  - A couple, Jess and Dan.
  - Their brutally honest best friend.
  - An unhinged "Red Flag Inspector" character who rates behaviour.
- **Formats:**
  - Couple argument skits.
  - Text-message conversation videos (chat bubbles, typing dots, a twist reply).
  - "Red flag or green flag?" countdowns.
  - "What she said vs what she meant" (and the reverse).
  - Two-voice podcast-style hot takes.
- **Look:**
  - Warm apartment, café and restaurant sets.
  - Pink and red accent palette.
  - A big red "🚩" rating graphic.
- **Voices:** two distinct Kokoro voices (female and male) plus a narrator.
- **Guardrails:**
  - Both sides get roasted equally.
  - No "all women / all men are…" hate.
  - No real people.
  - No minors.
  - Nothing that makes abuse, stalking or control look desirable. Cheating can be the *joke*, never the *goal*.
  - Always presented as fiction, never as "true story".

### Brand 2: "Tiny Disasters" (relatable and absurd everyday comedy)

- **Why:**
  - Relatable comedy is the broadest audience on short-form.
  - No fact-checking.
  - A recurring unlucky main character builds the "original creative identity" YouTube now rewards.
  - Absurd escalation and slapstick play to what our animation engine already does well (falls, reactions,
    props).
- **Audience:** 16–35, students and young workers. Australian-friendly humour, globally understandable.
- **Personality:** deadpan narrator, a main character who over-commits to small problems, and an escalation to an
  absurd punchline.
- **Recurring cast:** Kevin, a well-meaning everyman for whom everything goes slightly wrong, plus his flatmate and
  his boss.
- **Formats:**
  - "POV: …" skits.
  - Expectation vs reality.
  - "Me trying to…" escalation sketches.
  - Fictional short stories with an unexpected last line.
  - Dark-humour variants where appropriate.
- **Look:**
  - Bright, saturated office, flat and supermarket sets.
  - Yellow and teal palette.
  - Bouncy captions.
- **Voice:** af_heart as a deadpan narrator, plus character voices.

### Brand 3: "Wait, What?" (curiosity, facts, mysteries, unusual history)

This is the current brand_a, broadened.

- **Why:**
  - It is already built and tested (videos 01–08).
  - Curiosity and "things you didn't know" content keeps viewers watching to the reveal.
  - It merges several of your categories into one account rather than splitting thin audiences: facts,
    psychology, history, space, animals, strange places and discoveries.
  - Educational audiences tend to be worth more to advertisers.
- **Audience:** 18–45, curious and broad.
- **Personality:** a one-protagonist story per fact (like Arthur the funeral mute), escalating weirdness and a
  "wait, what?" twist at the end.
- **Formats:**
  - Mini-story explainers (current).
  - Top-5 countdowns.
  - "Guess before the answer" quiz Q&A.
  - "Your brain is lying to you" psychology series.
  - "How X became Y" evolution stories (inspired by the Roadwoven reference).
- **Look:** varied period and modern sets, a warm palette and a yellow keyword caption style.
- **Voice:** af_heart.
- **Guardrails:**
  - Every claim is fact-checked with a named source.
  - Nothing is invented to make it funnier.
  - Unconfirmed details are removed before your review.

### Brand 4: "Last Line" (short fiction with twist endings)

- **Why:**
  - Story videos keep people watching to the end for the twist. Completion rate is a major ranking signal.
  - It covers your storytelling, horror, thriller, what-if and AI-fictional-world categories in one account.
  - Fiction needs no fact-checking, and our engine can build impossible scenes cheaply.
- **Audience:** 16–35, fans of creepy stories, thrillers and "what if" ideas.
- **Personality:** calm, slightly unsettling narrator. Every story ends on a one-line twist.
- **Formats:**
  - 45–60 s twist stories (horror-lite, psychological, sci-fi).
  - "What if…" scenarios (the Moon disappears, you could hear thoughts).
  - Impossible worlds.
  - Two-character "something is wrong" dialogues.
- **Look:**
  - Dark, moody lighting, fog and cool blue and purple tones.
  - Night versions of our sets plus new eerie ones.
  - Serif captions.
  - Slow camera pushes.
- **Voice:** a deeper, slower Kokoro voice (to be auditioned).
- **Guardrails:**
  - Disturbing but non-graphic: no gore.
  - Clearly fiction.
  - No real people or real crimes dressed up as fiction.

### Deferred: "Level Up" (money, productivity, self-improvement)

- **Why it is attractive:** highest advertiser value.
- **Why it waits:**
  - YouTube's 2026 clarification specifically targets AI personas on finance and health, so this brand is the
    riskiest for monetisation.
  - It is a very crowded niche.
  - Advice content carries real-world responsibility.
- **For now:** psychology and social-skills topics run as a series inside "Wait, What?". Revisit once we have data.

### Why these four together

They cover the three big emotional drivers of short-form content:
- **laughter:** Tiny Disasters, Red Flag Dept;
- **curiosity:** Wait, What?;
- **suspense:** Last Line.

They also reach different audiences. Two of them need no fact-checking, which keeps throughput high on free tools.
One engine serves all four, but the brands look and sound different from each other, and each brand mixes formats,
which protects against the "template" rule.

## 4. Formats to build (ranked by value per effort)

| # | Format | Used by | Effort | Status |
|---|---|---|---|---|
| F1 | Narrated 3D mini-story | All | done | built |
| F2 | Two-character dialogue (separate voices, lip-sync per speaker, shot/reverse-shot) | Red Flag, Tiny Disasters, Last Line | medium | to build |
| F3 | Text-message conversation (chat bubbles, typing dots, pop sounds, twist reply) | Red Flag, Tiny Disasters | small | to build |
| F4 | Countdown / Top-5 (numbered title cards, one scene per item) | Wait What, Red Flag | small | to build |
| F5 | POV skit (first-person framing, "POV:" title) | Tiny Disasters, Red Flag | small | to build |
| F6 | Quiz / guess-the-answer (question, countdown timer, reveal) | Wait What | small | to build |
| F7 | Two-voice podcast-style hot take (two animated hosts at a desk) | Red Flag | small after F2 | later |
| F8 | Stock footage narration (Pexels/Pixabay free API; needs a free key and a network allowance) | Wait What | medium | later, if tests justify it |
| F9 | Realistic AI-generated cinematic clips | Last Line | paid tools only | not until proven, needs your approval to spend |

## 5. Experiment plan

### Launch order
- **Week 1:** Wait, What? starts posting, since it is already built. Meanwhile F2 dialogue, F3 text chat, the brand
  configs and voices get built.
- **Week 2:** Red Flag Department and Tiny Disasters start.
- **Week 3:** Last Line starts.

### Volume
- About 3 videos per brand per week. The same video goes to YouTube Shorts and Instagram Reels.
- That is about 12 videos a week to review.

### What is tested
Every video is tagged with:
- brand;
- format;
- hook type (question / shocking statement / "POV" / mid-action);
- length (20–30 / 30–45 / 45–60 s);
- voice;
- caption style;
- topic.

Variables are rotated deliberately so we can compare like with like. Hooks are the first thing to test: 2–3 hook
variants per idea are written, and the best one is chosen at review.

### What is measured
- YouTube: share of viewers who stayed rather than swiped away, average % viewed, shares and subscribers per 1,000 views.
- Instagram: average watch time, shares, saves and follows per 1,000 views.
- These are collected automatically once the analytics step is built.

### Decision rules
- No judgement before **15 videos and 4 weeks** per brand.
- Compare medians, not single viral spikes.
- **A winner** (top on shares or retention) moves from 3 to 5 videos a week and spins off variations of its best
  formats and topics.
- **An underperformer** changes ONE variable (hook, pacing, length or format) and gets 10 more videos before it can
  be paused.
- A brand is paused only after about 25 videos with consistently bottom-quartile retention AND shares.
- Every month: a short written report to you with what to scale, change or pause. The system recommends; you decide.

## 6. Accounts you will need to create (later, when we launch each brand)

- **YouTube:** one Google account (the business one, not the university account) can own several "brand channels".
  No new email addresses are needed.
- **Instagram:** several accounts can be created and switched from one login ("Add account").
- You create the accounts yourself.
- Publishing access goes through the official OAuth sign-in flows, never by pasting passwords into chat.

## 7. Open risks

- **Gemini free-tier throughput:**
  - 4 brands means more scripts. If it can't keep up, script writing will run overnight in the cloud.
  - Any paid fallback needs your approval first.
- **Edgy humour moderation:**
  - Relationship roasts sit close to platform lines.
  - Every script goes through an automatic tone check, a "punch at behaviour, not identity" check, and your review.
- **Sameness across brands:**
  - Each brand gets its own sets, palette, caption style and voices.
  - We audit side by side before launch so they don't look like one factory.
