# Style lab
Renders ONE person in several styles (real, edu, styl, toon, mini, none + the current toy) for look-dev stills.
- `human.py`: loads the MakeHuman base mesh, rig, weights and targets (CC0 data only, not in this repo; set `D` to a clone of makehuman/data). Do not use MakeHuman's AGPL code.
- `build.py [name filters]`: builds posed figures into `out/`. Real finger joints; `pinch` was solved so index and thumb tips meet.
- `shoot.cjs jobs.json workers`: renders stills into `img/`. Use 3 workers or fewer (4 ran out of memory).
- `sheets.py`: contact sheets.
