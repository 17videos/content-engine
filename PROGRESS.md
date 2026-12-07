# Content Business – Progress Log

## Status: Milestone 1 (Analyse & plan) – plan approved 2026-12-07, awaiting visual-direction confirmation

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

### Limitations hit
- YouTube blocks video downloads from cloud servers (bot check). Audio, exact duration and cut timing not measured.
  Optional fix: owner uploads screen recordings to Google Drive.

### Costs to date: AUD $0 (no services signed up)

### Next
- Owner confirms visual direction (3D low-poly animation engine vs AI-illustration)
- Build prototype renderer, produce 3–5 test videos
