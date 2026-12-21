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

---

# BATCH 2: draft for owner approval (21 Dec 2026)

Same rules as batch 1: world style, af_heart voice, years spelled out in words for the voice. How-it-works scripts run about 40-45 s; evolution scripts about 55-60 s.
Evolution scripts use an era tag top-left (only where the year is verified) and a one-word "what changed" label per level, plus a red FLAW card.

---

## 5. Why your microwave doesn't cook from the inside out (~125 words)

[Sunny kitchen; a bowl of leftovers spins on the turntable]
Your microwave does not cook food from the inside out.
[Cut-away of the oven: a box at the side fires waves that bounce around the metal walls. Label: MAGNETRON]
A part called a magnetron fires waves into a metal box, about two and a half billion of them every second.
[Zoom into the food: lopsided water molecules flip back and forth. Label: WATER]
Water molecules are lopsided, so every wave yanks them back and forth. All that jiggling is heat.
[Cross-section of a frozen pie: only the outer ring glows. Label: ~2 CM]
But the waves only soak in a couple of centimetres. The middle gets cooked by heat slowly creeping inwards, which is why it's still frozen.
[Top-down: a pattern of hot and cold spots; the plate spins the food through them. Label: HOT SPOTS]
The waves also bounce into hot and cold spots, so the plate spins to drag your food through them.
[Close on the door mesh. Labels: HOLES ~1 MM / WAVES ~12 CM]
And the door? Those tiny holes are over a hundred times smaller than the waves, so the waves can't squeeze through. Light can, so you can still watch.
[Hand stirs the bowl halfway]
So stir it halfway. That's you, doing the inside's job.

Fact check:
- 2.45 GHz magnetron, ~12 cm wavelength, door holes ~1 mm block the waves but let light through: [HyperPhysics: Microwave ovens](https://hyperphysics.gsu.edu/hbase/Waves/mwoven.html), [US3544751A door seal patent](https://patents.google.com/patent/US3544751A/en), [Vollmer 2004, Physics Education](https://edisciplinas.usp.br/pluginfile.php/4638836/mod_resource/content/1/Michael_Vollmer_2004_Phys._Educ._39_006.pdf)
- Heating by water molecules rotating (dielectric heating): [Wikipedia: Dielectric heating](https://en.wikipedia.org/wiki/Dielectric_heating)
- Penetration: ~1.4 cm in pure water; fairly even heating in the outer 25-38 mm of watery food; the centre heats by conduction ("not inside out"): [HyperPhysics](https://hyperphysics.gsu.edu/hbase/Waves/mwoven.html), [Wikipedia: Microwave oven](https://en.wikipedia.org/wiki/Microwave_oven), [Today I Found Out](https://www.todayifoundout.com/index.php/2010/10/microwaves-dont-cook-from-the-inside-out/). The script says "a couple of centimetres" to cover that range.
- Standing waves create hot and cold spots; turntable moves food through the pattern: [Vollmer 2004](https://edisciplinas.usp.br/pluginfile.php/4638836/mod_resource/content/1/Michael_Vollmer_2004_Phys._Educ._39_006.pdf)

---

## 6. How your seatbelt knows when to lock (~120 words)

[Sunny car interior; a hand pulls the belt slowly and it slides out smoothly]
Pull your seatbelt slowly, and it slides right out. Yank it, and it locks. How does it know?
[Pillar cuts away to reveal the retractor. Labels: SPOOL / SPRING / TEETH]
The belt winds onto a spring-loaded spool, with a ring of teeth on the side.
[Yank: the spool spins fast, a small weighted catch flies outward and grabs the teeth. Label: LOCK 1: BELT]
Lock number one watches the belt. Spin the spool too fast, and a little weighted catch swings out and grabs the teeth.
[Car brakes hard; inside the housing a tiny pendulum keeps moving and tips. Label: LOCK 2: CAR]
Lock number two ignores the belt and watches the car. A tiny pendulum hangs inside. When the car brakes hard, the pendulum keeps going, tips over, and pushes a catch into the teeth.
[Bumpy normal driving: the pendulum barely sways; a passenger leans forward freely]
Normal driving barely moves it, so you can still lean over to grab your chips.
[Hard stop from outside; the belt holds]
Two separate locks, both purely mechanical, ready every single trip.

Fact check:
- Two locks: webbing-sensitive (locks on fast belt withdrawal) and vehicle-sensitive (inertia pendulum tips and pivots a pawl into ratchet teeth on the spool); spring rewinds the belt: patents [US3946965A](https://patents.google.com/patent/US3946965A/en), [US4015796A](https://patents.google.com/patent/US4015796A), [US5145123](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/5145123), [US4726540](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/4726540)
- Not claimed: anything about electronic pretensioners/airbag-linked systems (many modern cars add these). "Both purely mechanical" refers only to the two locks.

---

## 7. How your card pays with no battery (~120 words)

[Sunny cafe counter; a card taps the terminal, beep]
Your bank card has no battery. So how does it talk to the terminal?
[X-ray of the card: a coil of wire loops around the edge, joined to a tiny chip. Label: ANTENNA]
Hidden inside is a coil of wire, looped around the edge of the card, connected to a tiny chip.
[The terminal pulses an invisible field. Label: 13.56 MHZ]
The terminal makes a magnetic field that flips back and forth over thirteen million times a second.
[Card moves into the field; current races around the coil; the chip lights up. Label: POWER]
Bring the card close, and that changing field pushes electricity around the coil. Just enough to wake the chip up.
[The chip answers by flickering the field; a code travels back. Label: ONE-TIME CODE]
The chip answers by tweaking the field, and sends back a code that only works for this one purchase.
[Card pulls away; the field fades; the chip goes dark. Label: A FEW CM]
Pull it away, and the power's gone. That's why you have to tap so close. The field fades within a few centimetres.
[Beep, coffee slides across]
No battery. Powered by the thing it's paying.

Fact check:
- Contactless cards (ISO/IEC 14443) have no battery, are powered by the reader's 13.56 MHz field through a coil antenna, range up to ~10 cm: [Wikipedia: ISO/IEC 14443](https://en.wikipedia.org/wiki/ISO/IEC_14443), [Wikipedia: ISO/IEC 15693](https://en.wikipedia.org/wiki/ISO/IEC_15693), [Gummeson et al. arXiv 2302.08992](https://arxiv.org/pdf/2302.08992)
- Card replies by load modulation (changing how much it draws from the field): [Wikipedia: Near-field communication](https://en.wikipedia.org/wiki/Near-field_communication)
- One-time code: EMV cards generate an application cryptogram per transaction from a transaction counter plus a terminal-supplied unpredictable number, so a recorded code can't be reused: [Wikipedia: EMV](https://en.wikipedia.org/wiki/EMV), counter-based replay protection described in [US11763287](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/11763287). VERIFIED (21 Dec).

---

## 8. How noise-cancelling headphones make silence (~115 words)

[Sunny plane window, engine roar; headphones resting on a seat]
Noise-cancelling headphones fight sound with more sound.
[The engine hum drawn as a wave flowing toward an ear. Label: ENGINE HUM]
Sound is a wave of air pressure: push, pull, push, pull.
[Ear cup cuts away: a tiny microphone on the outside. Label: MIC]
A tiny microphone on the ear cup listens to the noise around you.
[A chip flips the wave upside down. Label: ANTI-NOISE]
A chip flips that wave upside down: a pull wherever the noise pushes, a push wherever it pulls.
[The speaker plays the flipped wave; the two waves meet and flatten into a line. Label: CANCELLED]
The speaker plays that flipped wave into your ear, and the two cancel out.
[A sharp ding gets past the wave; the foam cushion soaks it up. Label: PADDING]
It works best on steady, low hums like engines. Sudden, high sounds are harder to predict, so the padded cushions block those instead.
[Music plays clean, passenger smiles]
So the quietest thing on this plane is your headphones, making noise.

Fact check:
- Microphone samples ambient noise; a circuit makes an inverted (anti-phase) wave the speaker plays to cancel it: [Wikipedia: Noise-cancelling headphones](https://en.wikipedia.org/wiki/Noise-cancelling_headphones), [Scientific American](https://www.scientificamerican.com/article/how-do-active-noise-canceling-headphones-work/)
- Best on low-frequency, steady/periodic noise (engines); high frequencies are left to passive padding: [Wikipedia: Active noise control](https://en.wikipedia.org/wiki/Active_noise_control), [SoundGuys](https://www.soundguys.com/how-noise-cancelling-headphones-work-12380)

---

## 9. EVOLUTION: How a gas lamp became Sydney's smart traffic lights (~170 words, ~58 s)

[LEVEL 1 · 1868. London, outside Parliament: a tall signal post with arms and a gas lamp, a police officer working a handle. Label: GAS]
Level one, London, eighteen sixty-eight: the first traffic signal. A gas lamp, worked by hand by a police officer.
[It bursts into flame. FLAW: IT EXPLODED]
A few weeks later, the gas leaked, and it exploded, injuring the officer.
[LEVEL 2 · 1914. Cleveland street corner: an electric red and green light. Label: ELECTRIC]
Level two, Cleveland, nineteen fourteen: electric red and green. No gas, no fire.
[Green snaps to red; a car slams its brakes. FLAW: NO WARNING]
The flaw: it switched with no warning.
[LEVEL 3 · 1920. Detroit: a four-way tower with three colours. Label: AMBER]
Level three, Detroit, nineteen twenty: police officer William Potts adds amber, so drivers know a change is coming.
[LEVEL 4. A light on a fixed timer, an empty street, one car waiting at red. Label: TIMER. FLAW: IT'S BLIND]
Level four: automatic timers. The flaw: they're blind. You sit at red on an empty street.
[LEVEL 5 · 1960s. X-ray of the road: a loop of wire cut into the asphalt; a car rolls over it and its field wobbles. Label: LOOP]
Level five: a loop of wire cut into the road. Your car's metal changes its magnetic field, so the light knows you're there.
[Two neighbouring lights out of sync; a queue backs up. FLAW: EVERY LIGHT ALONE]
The flaw: each light only knows about its own corner.
[LEVEL 6 · 1970s · POLISHED. Aerial Sydney: every intersection linked by glowing lines to a computer; timings reshuffle as traffic flows. Label: SCATS]
Level six, Sydney, the nineteen seventies. Engineers link every intersection to a computer. It counts the cars at each one and reshuffles the timing across the whole city.
[Globe with lights popping on across the world. Label: 65,000+ INTERSECTIONS]
Today, that Sydney system runs over sixty thousand intersections around the world.

Fact check:
- People: a Victorian-era London police officer (L1) and a Detroit officer (L3), per the owner's "people where needed" ruling.
- London, Dec 1868, gas-lit semaphore outside the Houses of Parliament, worked by police; exploded Jan 1869 from a gas leak, injuring the officer: [Wikipedia: History of traffic lights](https://en.wikipedia.org/wiki/History_of_traffic_lights), [Smithsonian](https://www.smithsonianmag.com/innovation/brief-history-stoplight-180968734/), [Live Science](https://www.livescience.com/57231-who-invented-the-traffic-light.html)
- Cleveland electric red/green signal, 5 Aug 1914 (Euclid Ave & 105th St): same sources. Not claimed: who invented it (disputed between Hoge and Wire).
- William Potts, Detroit police officer, four-way three-colour tower, Oct 1920: [Wikipedia: William Potts](https://en.wikipedia.org/wiki/William_Potts_(inventor)). Some sources say he devised amber in 1917; the script dates the tower (1920), which all sources agree on.
- Level 4 has no era tag (no single verified date for fixed-time automatic signals).
- Inductive loop detectors in use since the early 1960s; metal changes the loop's inductance: [FHWA Traffic Detector Handbook](https://www.fhwa.dot.gov/publications/research/operations/its/06108/02.cfm), [Wikipedia: Induction loop](https://en.wikipedia.org/wiki/Induction_loop)
- SCATS developed by the NSW Department of Main Roads in the 1970s (1974-75); adaptive timing (phase splits, cycle time, offsets); 65,000+ intersections, 218 cities, 33 countries: [SCATS official](https://www.scats.nsw.gov.au), [Transport Victoria](https://transport.vic.gov.au/business/road-and-traffic-management/traffic-lights/signal-coordination-and-automation/scats), [Wikipedia: SCATS](https://en.wikipedia.org/wiki/Sydney_Coordinated_Adaptive_Traffic_System). The script says "over sixty thousand", which holds for every version of the figure.

---

## 10. EVOLUTION: How a hole in the ground became the dual-flush toilet (~160 words, ~55 s)

[LEVEL 1. A hole in the ground behind a tiny shed. Label: HOLE. FLAW: THE SMELL]
Level one: a hole in the ground. The flaw: the smell.
[LEVEL 2. A bowl with a pipe straight down to the sewer; a green stink cloud rises back up the pipe. Label: PIPE. FLAW: SEWER GAS]
Level two: wash it away with water, down a pipe. The flaw: the pipe brings the sewer smell straight back up.
[LEVEL 3 · 1775. X-ray of the pipe bending into an S; water settles in the bend and blocks the cloud. Label: S-BEND]
Level three, seventeen seventy-five. A watchmaker named Alexander Cumming bends the pipe into an S. Water sits in the bend and seals the smell out. Your toilet still has one.
[LEVEL 4. A big cistern; a tiny job, a full tank gushes out. Label: CISTERN. FLAW: ONE BIG FLUSH]
Level four: a tank of water and one big flush, up to eleven litres every single time, even when you only need a little.
[LEVEL 5 · 1980. Adelaide: a cistern with two buttons, full and half. Label: TWO BUTTONS]
Level five, Adelaide, around nineteen eighty. At a company called Caroma, engineer Bruce Thompson builds a cistern with two buttons. Big job, big flush. Small job, half.
[LEVEL 6 · POLISHED. X-ray of a modern cistern: the half button releases only part of the tank. Labels: 4.5 L / 3 L]
Level six: refine it. Today's versions use about four and a half litres, or just three.
[Map of Australia lights up; then the world. Label: AUSTRALIAN INVENTION]
Australian states made them standard, and now they're used around the world. So next time you pick the small button, that's Aussie engineering.

Fact check:
- Alexander Cumming, watchmaker, 1775 first UK patent for a flushing water closet with the S-shaped trap that keeps water in the pipe to block sewer gas; modern toilets still use a trap: [UK National Archives](https://www.nationalarchives.gov.uk/explore-the-collection/explore-by-topic/business-finance-and-innovation/toilet-design/), [Science Museum blog](https://blog.sciencemuseum.org.uk/a-flushing-story/), [Wikipedia: Alexander Cumming](https://en.wikipedia.org/wiki/Alexander_Cumming)
- Levels 1-2 have no era tag (no single verified date). Not claimed: Harington's 1596 design details (sources disagree).
- Old single-flush cisterns ~11 L (some up to 12 L or more): [Hunter Water](https://www.hunterwater.com.au/documents/assets/src/uploads/documents/Fact-Sheets/Saving-Water/Saving-Water-in-Business/Fact-Sheet-Amenities.pdf), [Water Corporation WA](https://www.watercorporation.com.au/Help-and-advice/Waterwise/Bathroom/Why-you-dont-want-a-leaky-toilet), [Tweed Shire](https://www.tweed.nsw.gov.au/property-rates/water-wastewater/water-savings-restrictions/daily-water-use). Script says "up to eleven litres".
- Bruce Thompson of Caroma (South Australia), two-button dual flush around 1980; Caroma launched it 1981 (some say 1982); 6/3 L in 1993-94; today 4.5/3 L: [State Library of SA](https://www.samemory.sa.gov.au/site/page.cfm?u=318), [DAAO: Bruce Thompson](https://daao.library.unsw.edu.au/bio/bruce-thompson/biography/), [Wikipedia: Dual flush toilet](https://en.wikipedia.org/wiki/Dual_flush_toilet), [Wikipedia: Caroma](https://en.wikipedia.org/wiki/Caroma). The script says "around nineteen eighty".
- "Australian states made them standard": all states except NSW legislated dual flush in new buildings (State Library of SA). Worded as "states", not "Australia", to match. "Used around the world": dual flush is sold internationally (Wikipedia: Dual flush toilet).

---

## 11. How a cut heals itself (~150 words, ~50 s)

Status: APPROVED by owner 2026-12-21.
[Sunny kitchen: a knife slips while slicing tomatoes; a small cut on a fingertip. Label: CUT]
You slice your finger. Within seconds, your body starts a repair job.
[Zoom inside the cut: torn blood vessel; tiny discs rush in and stick to the edges. Label: PLATELETS]
Tiny cells called platelets rush to the gap and stick together, like a plug.
[Sticky threads shoot across the gap, trapping red blood cells in a net; it hardens on top. Label: FIBRIN, then SCAB]
They release a protein that spins sticky threads, trapping blood into a clot. That clot dries into a scab: a temporary roof.
[White blood cells crawl in and gobble bacteria; the area glows red and swells. Label: WHITE BLOOD CELLS]
Underneath, white blood cells hunt down germs and clear the mess. That's why it goes red and puffy.
[Builder cells lay down ropes of collagen; new tiny blood vessels sprout into it. Label: COLLAGEN]
Next, builder cells weave collagen, like scaffolding, and new blood vessels grow into it.
[Skin cells slide in from both edges, under the scab, until they meet; the scab pops off. Label: NEW SKIN]
New skin cells crawl in from the edges, under the scab, until they meet in the middle. Then the scab falls off.
[Months pass on a calendar; the scar fades. Label: SCAR: ABOUT 80% STRENGTH]
The patch keeps getting rebuilt for months, but a scar is only about eighty percent as strong as the skin it replaced.
[A finger goes to pick the scab; the construction crew underneath looks up]
So picking your scab? You're ripping the roof off a building site.

Fact check:
- People: a hand only (kitchen accident), per the owner's "people where needed" ruling.
- Phases (haemostasis, inflammation, proliferation, remodelling); platelets plug, fibrin mesh, white blood cells clear germs and debris, fibroblasts lay collagen, new vessels form, remodelling can last up to 12 months: [StatPearls: Physiology, Wound Healing](https://www.ncbi.nlm.nih.gov/books/NBK535406/), [StatPearls: Wound Healing Phases](https://www.ncbi.nlm.nih.gov/books/NBK470443/)
- Scab = dried clot of platelets, fibrin, red and white blood cells; protects the tissue underneath; picking it removes new tissue: [Cleveland Clinic: Scab](https://my.clevelandclinic.org/health/body/scab)
- Skin cells grow in under the scab; scar tissue only about 80% as strong as the original skin: [Johns Hopkins: How Wounds Heal](https://www.hopkinsmedicine.org/health/treatment-tests-and-therapies/how-wounds-heal), [Cedars-Sinai: How Wounds Heal](https://www.cedars-sinai.org/health-topics/how-wounds-heal)

---

## 12. How sunlight makes your skin tan (~140 words, ~48 s)

Status: APPROVED by owner 2026-12-21. Framing: a tan is a damage response (Cancer Council Australia's position); the video must not read as promoting tanning.
[Sunny Australian beach; a person on a towel; UV drawn as arrows hitting their shoulder. Label: UV]
A tan isn't your skin getting healthier. It's your skin putting up an emergency shield.
[Zoom into the skin: a cell's DNA ladder; a UV arrow hits it and a rung snaps. Label: DNA DAMAGE]
Sunlight carries ultraviolet, or UV. It gets into your skin cells and damages their DNA.
[A guard protein spots the broken rung and sends out a signal. Label: P53]
A guard protein called p53 spots the damage, and the cell sends out an alarm.
[Deeper down, a cell with long arms picks up the signal and fills with dark grains. Label: MELANOCYTE]
Deeper down, pigment cells called melanocytes pick up that alarm and start making melanin, a dark pigment.
[The arms pass packets of pigment up into the skin cells around them. Label: MELANIN]
They pass packets of it up their arms into the skin cells above.
[In each cell the packets gather over the nucleus like an umbrella. Label: UMBRELLA]
Inside each cell, the melanin gathers over the nucleus, like an umbrella over the DNA.
[Calendar flips forward; the shoulder darkens. Label: DAYS LATER]
That takes time, which is why a tan shows up days after the sun, not straight away.
[The umbrella leaks: UV arrows still slip through. Label: WEAK SHIELD]
But it's a leaky umbrella, far weaker than sunscreen.
[Same person, now in a hat and shade, sunscreen on. Label: NO SAFE TAN]
So a tan is really your skin's damage report. That's why Cancer Council says there's no such thing as a safe tan.

Fact check:
- People: one beachgoer (needed to show skin and the sun).
- UV damages DNA in skin cells (keratinocytes); p53 switches on POMC, whose product alpha-MSH signals melanocytes (MC1R) to make melanin; mice lacking keratinocyte p53 did not tan: [Cui et al. 2007, Cell (PubMed)](https://pubmed.ncbi.nlm.nih.gov/17350568/), [Harvard Medical School news](https://hms.harvard.edu/news/famous-factor-triggers-tanning-response), [Scientific American](https://www.scientificamerican.com/article/protein-p53-fixes-dna-damage-promotes-tanning/)
- Melanin is transferred from melanocytes to keratinocytes and forms a cap over the nucleus, thought to shield DNA: [PMC review](https://pmc.ncbi.nlm.nih.gov/articles/PMC5132026)
- Delayed tan appears roughly 1 to 5 days after exposure (sources vary), so the script says "days after", not a number: [Technology Networks (Tel Aviv University study)](https://www.technologynetworks.com/proteomics/news/why-does-your-tan-appear-after-youve-left-the-beach-377170), [PMC review](https://pmc.ncbi.nlm.nih.gov/articles/PMC4333058)
- Tan protection is modest (estimates around SPF 2 to 4, UVA tans below 1.5), so the script says "far weaker than sunscreen" and gives no number.
- "No such thing as a safe tan"; any UV tanning causes skin damage: [Cancer Council Australia: Tanning](https://www.cancer.org.au/about-us/policy-and-advocacy/prevention/uv-radiation/related-resources/tanning), [Better Health Victoria](https://www.betterhealth.vic.gov.au/health/ConditionsAndTreatments/skin-cancer-tanning)
