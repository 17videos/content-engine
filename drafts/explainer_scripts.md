# Explainer scripts: draft 1 (awaiting owner approval)

Style: "world" look (approved). Voice: af_heart. Target length about 40-45 s each.
Shot notes are in [brackets]; only the plain text is spoken.

---

## 1. How a key actually opens a lock (~120 words)

[Sunny porch, push in to the front door lock]
Your house key is basically a password, cut into metal.
[Door edge cuts away, revealing the lock. Label: PINS]
Inside the lock are little stacks of pins, usually five, pushed down by springs.
[Pins split, glow. Labels: DRIVER PIN / KEY PIN]
Every stack is cut in two.
[Highlight the gap between the outer case and the inner cylinder]
While those pins sit across the gap between the outer case and the inner cylinder, the cylinder can't turn.
[Wrong key slides in: splits land at different heights; the cylinder jams with a clunk]
Slide in the wrong key, and some cuts sit too high, others too low.
[Right key slides in: every split lands on the glowing line. Label: SHEAR LINE]
Slide in the right key, and every bump lifts every cut to the exact same line, called the shear line.
[Cylinder turns, bolt slides back]
Now nothing blocks the gap, and the cylinder turns.
[Pull back out to the porch; the door swings open]
Ancient Egyptians used a wooden version of this idea. Linus Yale Junior turned it into the door lock you use today, back in the eighteen sixties.

Fact check:
- Pin stacks (key pin + driver pin) and the shear line: [Pin tumbler lock, Wikipedia](https://en.wikipedia.org/wiki/Pin_tumbler_lock)
- Egyptian wooden pin locks: [Pin tumbler lock, Wikipedia](https://en.wikipedia.org/wiki/Pin_tumbler_lock)
- Yale Jr.'s cylinder/door lock patents fall between 1861 and 1865 (sources differ on the year, so the script says "the 1860s"): [Lemelson-MIT](https://lemelson.mit.edu/resources/linus-yale), [ASME](https://www.asme.org/topics-resources/content/linus-yale-jr), [Wikipedia](https://en.wikipedia.org/wiki/Linus_Yale_Jr.)

---

## 2. How a petrol pump knows your tank is full (~115 words)

[Service station forecourt, sunny; push in to a car being filled, the nozzle in the filler neck]
How does a petrol pump know your tank is full?
[Close on the spout tip. Label: SENSING HOLE]
Look near the tip of the spout. There's a tiny hole.
[Cut-away of the nozzle: fuel streams through a narrow pinch. Label: VENTURI]
As petrol rushes through the nozzle, it squeezes through a narrow pinch that creates suction.
[Air bubbles drawn in at the hole, up a thin tube. Label: AIR TUBE]
That suction pulls air in through the tiny hole, and up a thin tube. As long as air gets in, nothing happens.
[Cut-away of the tank: fuel level rises and covers the hole]
But when the petrol in your tank rises and covers the hole, air can't get in anymore.
[Diaphragm flexes, latch releases, valve snaps shut. Label: DIAPHRAGM]
The suction builds, pulls on a rubber diaphragm, and that trips a latch that snaps the valve shut.
[Handle drops with a click]
That's the click. Most nozzles do it with no electronics at all.
[Quick splash covers the hole: early click]
And if it clicks off early? Usually a splash just covered the hole for a moment.

Fact check:
- Venturi suction, sensing hole near the spout tip, tube to a diaphragm, latch closes the valve: patents [US3085600](https://patents.google.com/patent/US3085600), [US4027708](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/4027708), [US5992479](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/5992479); explainers [Mental Floss](https://www.mentalfloss.com/article/28113/how-gas-pump-knows-when-shut), [Science ABC](https://www.scienceabc.com/pure-sciences/how-does-the-gas-pump-automatically-shut-off-when-the-tank-is-full.html)
- Early clicks from splashback: [Jalopnik](https://www.jalopnik.com/1814744/this-is-why-the-gas-pump-keeps-shutting-off-on-you-all-1842036809/), [Mental Floss](https://www.mentalfloss.com/transportation/cars-trucks/reason-why-gas-pump-nozzle-always-shuts-off)
- "Most nozzles ... no electronics": standard nozzles are purely mechanical; some newer designs add an electronic pressure switch, so the script says "most".

---

## 3. How your phone's GPS finds you (~125 words)

[Phone on a car dashboard, map app, sunny road; camera rises up through the clouds into orbit]
Your phone finds you using clocks in space.
[Satellites orbiting Earth. Label: 20,200 KM UP]
About twenty thousand kilometres up, GPS satellites carry atomic clocks, and each one keeps broadcasting the exact time and where it is.
[Signal rings travel down to the phone]
Your phone hears those signals. They travel at the speed of light, so the tiny delay tells it how far away each satellite is.
[Four spheres intersect at the phone. Label: 4 SATELLITES]
With four satellites, it works out exactly where you are, and the right time too.
[Back up to a satellite; its clock ticks fast. Label: +38 µs / DAY]
But here's the wild part. Up there, gravity is weaker, so the clocks run fast, by about 38 millionths of a second a day.
[Map pin drifting away across the city]
Ignore that, and your map would drift off by more than ten kilometres every day.
[Clock being tuned before launch, rocket lift-off, then back to the dashboard]
So before launch, engineers tune each clock to tick slightly slow. Up in orbit, it speeds up to match the ground exactly, and your blue dot stays on the right road.

Fact check:
- Altitude 20,200 km; 24+ satellites, at least 4 in view: [GPS.gov space segment](https://www.gps.gov/systems/gps/space), [ESA Navipedia](https://gssc.esa.int/navipedia/index.php/GPS_Space_Segment)
- Net clock gain about 38 µs/day (gravity +45, speed -7); 38 µs x speed of light is about 11.4 km; clocks tuned to 10.22999999543 MHz before launch: [Penn State GEOG 862](https://courses.ems.psu.edu/geog862/node/1714), [Ohio State](https://www.astronomy.ohio-state.edu/pogge.1/Ast162/Unit5/gps)
- "Four satellites": 3 for position + 1 to solve the phone's own clock error (standard GPS principle).

---

## 4. EVOLUTION FORMAT v2: Sydney's bins vs the cockatoos (~165 words, ~58 s)

Status: v2 draft for owner review (v1 rejected: "needs to feel like progress over time with a polished solution at the end").
Rule for every level: each fix solves the last fix's flaw, and then shows its own flaw. Level 6 is the engineered answer, with an x-ray of how it works.
Visual: a year ticker in the corner (2018 → 2024) advances with each level. Each level ends on a red "FLAW:" box.

[LEVEL 1 · 2018. Plain wheelie bin. A cockatoo prises the lid, walks the rim, and the lid flips over]
Level one: a normal wheelie bin. Then a cockatoo works out it can prise the lid with its beak, walk it back, and flip it open.
[Map: 3 dots spread to 44. Labels: 2018: 3 SUBURBS → 2019: 44 SUBURBS]
Other cockatoos copied it. Three Sydney suburbs in twenty eighteen. Forty-four a year later.
[LEVEL 2. A brick drops on. The bird shoves it off. FLAW: BIRDS PUSH]
Level two: weigh the lid down with a brick. The flaw: cockatoos just push it off.
[LEVEL 3. A rubber snake. The bird flinches, then ignores it. FLAW: FEAR WEARS OFF]
Level three: scare them with a rubber snake. It works, until they realise it never moves.
[LEVEL 4. Sticks wedged through the hinge; the lid can't flip. Then the truck arrives and the stuck lid won't open. FLAW: TRUCK CAN'T EMPTY IT]
Level four: jam the hinge so the lid can't flip. Birds are beaten, but so is the garbage truck.
[LEVEL 5. A strap clips the lid shut. A calendar flips weeks; an "unclip!" reminder appears, then one is missed. FLAW: YOU HAVE TO REMEMBER]
Level five: a clip. You undo it every bin night. Forget once, and nothing gets emptied.
[LEVEL 6 · POLISHED. A gravity lock. X-ray: a weighted latch hooks the lid. The truck arm lifts and flips the bin; the weight swings and the latch releases. Upright again, it re-locks]
Level six: the gravity lock. Upright, a weighted latch holds the lid shut. When the truck tips the bin upside down, the weight swings and the lid falls open. Flip it back, and it locks again.
[The bird tugs the locked lid, then gives up. Wide shot: a street of bins all fitted with locks]
A cockatoo can't turn a bin upside down. Councils around Sydney have trialled them. From a plain lid to a lock that knows which way is up, all thanks to a bird.

Fact check:
- Technique and spread from 3 suburbs (2018) to 44 (end of 2019) by social learning: Klump et al. 2021, Science. [Max Planck](https://www.mpg.de/17217291/clever-cockatoos-learn-through-social-interaction), [NPR](https://www.npr.org/2021/07/22/1019413219/cockatoos-seem-to-be-more-culturally-complex-than-we-thought)
- Bricks pushed off, rubber snakes don't work well, sticks/objects used to block lids, 50+ defences: Klump et al. 2022, Current Biology. [Max Planck](https://www.mpg.de/19174958/0906-ornr-in-australia-cockatoos-and-humans-are-in-an-arms-race-over-garbage-access-987453-x), [Scientific American](https://www.scientificamerican.com/article/cockatoos-work-to-outsmart-humans-in-escalating-garbage-bin-wars/)
- Gravity locks only let the lid open when the bin is inverted; trialled by Campbelltown (Sydney) and Wingecarribee councils: [Campbelltown Bin Lock Program](https://www.campbelltown.nsw.gov.au/Services-and-Facilities/Waste-and-Recycling/Waste/Bin-Lock-Program), [Wingecarribee LidStop trial](https://www.wsc.nsw.gov.au/Residents/Waste-Education-and-Resources/LidStop-Bin-Program-Trial), [The New Daily](https://thenewdaily.com.au/life/2023/06/06/cockatoos-council-trial-bin-locks)
- Levels 4-5 flaws (a jammed lid or strap stops the truck emptying the bin) are the logical consequence, not a study finding; worded as plain cause and effect.
- Not claimed: that gravity locks are 100% bird-proof (some reports say birds beat some devices). The script says "can't turn a bin upside down", which is the mechanism, not a guarantee.
