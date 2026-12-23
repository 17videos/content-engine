# Dunnowhere residents (asset library)
Status: APPROVED by the owner, 22 Dec 2026. Do not change a design without asking.

Look: handmade clay miniature. Everyone has half-shut eyes except Kevin.

- `sculpt.js`: digital clay (blended shapes, automatic skinning), clay/soup materials, cotton-wool fog.
- `cast.js`: `pam()`, `kevin()`, `brian(pct)`, `horse()`, `fog()`, `knee()`, props `desk()`, `mug()`, `spoon()`, `badge()`, palette `PAL`.
- `studio.html` + `shoot.cjs jobs.json workers`: still pictures (3 workers at most).

Every character: `g.userData.pose(poseName, mood)`; bones in `g.userData.bones`.

| Resident | Poses | Moods / extras |
|---|---|---|
| pam | stand desk point shrug | normal talking side surprised (one eyelid only) |
| kevin | stand point panic slump | normal noticing panic defeated |
| brian | stand wave belly spoon | normal pleased puzzled tasting; `soup(0..100)` |
| horse | stand look graze walk ears | normal sleepy; `job('office'/'doctor'/'builder')` |
| fog | stand lean spread nod | none, it is fog |
| knee | stand bent straight | none |

Rules: the horse never talks or gestures. Nobody but Kevin opens their eyes wide. Brian's soup level only goes up.
All shapes are our own; no outside models or textures.
- `office.js`: `office({notes,signs,board})`, one long room: photocopier at x 0, corridor 5 to 12, lunch room at 18.
