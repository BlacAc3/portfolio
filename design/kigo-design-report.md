# Kigo studio design study and F1 hypercar concept

Dec 26, 2026 · @Ezeala Aaron

Kigo Studio’s signature move is simple: every section is a sheet of paper, and scrolling or changing page pushes a new sheet over the old one. Pit Lane Atelier keeps that move and rebuilds everything around it from a hypercar workshop: carbon, walnut, cognac leather and machined aluminium panels slide in from the side and stack, sparks replace the falling petals, five start lights open the site, and racing red is kept for the one thing you can press. The [working mock-up](https://claude.ai/artifact/NA2hXQKDazxEfGZYzYDZwZ) shows all of it; this doc explains how Kigo works and how to build the new version.

## How Kigo Studio is built, top to bottom

Kigo’s site is a Nuxt (Vue) build, an Awwwards Honorable Mention on Oct 25, 2026, tagged Vue.js, Nuxt.js and Canvas API ([Awwwards](https://www.awwwards.com/sites/kigo-studio)). Its whole look comes from one idea: every section is a sheet of paper, and the site moves paper around. Images are served through Nuxt Image (`/_ipx/` URLs, WebP at quality 82).

### The page, section by section

| Section | What you see | How it behaves |
| --- | --- | --- |
| Header | Wordmark “Kigo” with a red dot, centred nav, a boxed CONTACT button with a red 押 (“press”) seal, EN/ES switch | Transparent at the top; once you scroll it becomes a frosted pill (white, blurred backdrop) behind the links. The active page is greyed and a small red dot slides under the next link while a page loads |
| Hero | Washi-paper background, ink-wash mountains in mist, a hand-drawn cherry branch on the right, red brush kanji 季語 (“kigo”, a season word), huge heavy caps “SOFTWARE IS CHEAP / WHAT IS NOT?” | The last word cycles TASTE, SKILL, TRUST in a pink italic serif. Petals fall over everything. The layers (mist, mountains, branch) sit on separate planes for light parallax |
| Clients | Vertical Japanese text 希望なら、何でも出来る (“if you wish it, anything is possible”), a black “STUDIO REEL 2026.” video card, a large illustrated dancer whose ribbons cross the section, client logos in a 2-column grid | The figure is a cut-out PNG layered over the paper, so it breaks the grid edge. Logos are plain black on cream |
| Services | Four full-width “postcards”: WEBSITES, ECOMMERCE, APPS, AUTOMATIONS. Each has three short benefit notes at the top, a giant coloured word, a printed-texture band (indigo, sky, teal, sand) and one woodblock character (oni mask, kabuki actors, koi, a woman with a tiger) | This is the “paper being pushed” effect: each card is pinned while the next slides up over it, starting tilted about 3 to 4 degrees and coming in from the side, then straightening as it lands. Cards stack with a small offset, so the top edge of each earlier card stays visible like a pile of postcards |
| Our work | Centred title, then project cards in a staggered two-column layout. Each card: client in bold caps, a one-line description, scope tags separated by red dots, a 押 seal, an arrow, and the project image | Illustrated figures sit across the card edges. The whole thing is a horizontal storytelling gallery on scroll |
| About | Two founder cards with portrait, role and a short bio | Same paper card style |
| FAQ | “Frequently asked *questions*” with flower illustrations on the rows | Accordion; one row open at a time |
| Footer CTA | “STILL THINKING ABOUT USING AI? LET’S COMPARE *results*” with a red sun and a black bonsai silhouette, then link columns | The whole headline is one link to Contact |

### Type and colour

- **Display:** a heavy geometric grotesque in caps, tightly tracked (Poppins-style). It carries every headline.
- **Accent:** a high-contrast italic serif (Playfair-style) for one word per headline: *SKILL*, *results*, *team*, *questions*. It is always pink or red.
- **Body:** the same grotesque at regular weight, dark grey.
- **Japanese characters:** brush kanji for the big red mark, a Mincho serif set vertically for the poem.
- **Colour:** off-white paper with grain, near-black text (#202020), one red (seal, dots, sun), one pink (accent words, buttons, petals). Each service card brings its own deep colour (oxblood, deep teal, rust, brown) for its big word.

### Motion

- **Petals:** a Canvas layer fixed over the page. Each petal is a small pink shape that falls slowly, sways left and right on a sine wave, rotates, and flips (its width scales towards zero and back to fake 3D). Count stays low, about 6 to 12 on screen.
- **Postcard stack:** described above. Scroll position drives it directly, so it moves exactly with the wheel.
- **Page change:** when you click a nav link, both pages exist in the page at once (two `main` elements). The old page shrinks to about 82% of its size and darkens against a charcoal backdrop, and the new page slides in over it as a fresh sheet. The cursor becomes a circle with three loading dots meanwhile. The new page’s hero text then sets itself in.
- **Headline swap:** the italic word is replaced every few seconds with a short fade and slide.
- **Small touches:** a red dot moves along the nav to show where you are going; seals and arrows appear on every clickable card so you always know what can be pressed.

### The Japanese ideas underneath

- **Ma (empty space):** big quiet margins around each block of type.
- **Kanso (simplicity):** one headline, one figure, one colour per screen.
- **Fukinsei (asymmetry):** figures cut across card edges, headlines sit left with art on the right.
- **Seasonal word (kigo):** the brand name itself, which is why petals and seasons run through the whole site.
- **The seal (hanko):** the red 押 stamp marks every action, the same way an artist stamps a finished print.

## How to rebuild each Kigo mechanic

Everything here works in plain HTML, CSS and JavaScript; GSAP is optional and only makes the timing easier to tune. The mock-up linked above uses no library at all.

### 1. The pushed-paper stack (services)

1. Wrap the cards in one tall section. Give each card `position: sticky; top: calc(var(--i) * 18px)` so every new card stops a little lower than the one before. That offset is what leaves the earlier edges showing.
2. For each card, read how far it is from its resting place: `p = clamp(0, 1 - rect.top / innerHeight, 1)`.
3. Drive the incoming card from `p`: `transform: translateX((1-p) * 12vw * side) rotate((1-p) * 4deg * side)`, where `side` flips between 1 and -1 card by card so they arrive from alternating sides.
4. Drive the card underneath from the next card’s `p`: scale it to about 0.94 and dim it with a dark overlay at about 35% opacity. That depth cue sells “paper pushed on top”.
5. Run it in one `requestAnimationFrame` loop that reads positions once and writes transforms once. Use only `transform` and `opacity` so it stays at 60 fps.

### 2. The page-change sheet

1. Intercept internal link clicks (Nuxt does this with `<NuxtPage :transition>`; in React, Framer Motion’s `AnimatePresence`; in plain sites, the View Transitions API).
2. Keep the old page in the DOM. Animate it to `scale(.82)` with `filter: brightness(.5)` over 600 ms, on a charcoal backdrop.
3. Mount the new page as a fixed sheet off-screen (`translateX(100%)`, or `translateY(100%)` as Kigo does on desktop) and slide it to 0 over 900 ms with `cubic-bezier(.76, 0, .24, 1)`, a strong ease-in-out that feels like a hand pushing paper.
4. When it lands, remove the old page, reset scroll to the top and start the new hero’s text animation.
5. Show a loading cursor or a moving dot in the nav while it runs.

### 3. Falling petals (the particle layer)

1. One full-screen `<canvas>` with `position: fixed; pointer-events: none`, sized to `innerWidth * devicePixelRatio`.
2. Keep a small array of particles: position, velocity, rotation, a sway phase and a life.
3. Each frame: add gravity, add `sin(time + phase)` to x for sway, rotate, and draw the shape. Recycle particles that leave the screen instead of creating new ones.
4. Cap the count (Kigo keeps it near 10) and stop the loop when the tab is hidden or `prefers-reduced-motion` is set.

### 4. Rotating accent word

A span holds the italic word. Every 2.5 seconds, slide the current word up and out, swap the text, slide the new one in from below. Keep the h1’s full text (all three words) in the markup so search engines and screen readers read it once.

### 5. Frosted nav

Add a class once `scrollY > 40`. That class gives the nav a background of about 70% opacity with `backdrop-filter: blur(12px)`, a soft rounded shape and a hairline border.

### 6. Cut-out figures that break the grid

Place figures as absolutely positioned transparent PNGs (or SVGs) above the cards with a higher `z-index`, offset so they cross a card edge. Move them slightly slower than the scroll for parallax.

## The adapted concept: Pit Lane Atelier

Kigo turns a Japanese print studio into a website. Pit Lane Atelier does the same for a hypercar workshop that builds race cars: the race team gives the energy (sparks, lights, timing, kerbs), and the hypercar maker gives the finish (carbon, wood, leather, machined metal). Every Kigo device keeps its job and gets a motorsport body.

### Kigo device, and what replaces it

| Kigo | Pit Lane Atelier | Why it fits |
| --- | --- | --- |
| Washi paper ground | Carbon-black ground (#0D0E10) with a faint asphalt grain | The car’s base material, the way paper is the print’s |
| Falling sakura petals | Sparks: short bright streaks thrown backwards and down, cooling from white to amber to orange | F1 cars throw sparks when the plank’s titanium skid blocks touch the track. Calm when idle, a burst when you scroll fast |
| Pushed postcards | Pushed material plates: carbon, walnut veneer, cognac leather, machined aluminium. Each slides in from the side like a panel fitted onto a chassis | Each plate is one hypercar material, so the stack reads as a cabin being assembled |
| Red kanji 季語 | Five start lights that come on one by one at load, then go out and reveal the page | “Lights out” is motorsport’s most recognisable moment |
| Rotating italic word | “Speed is cheap. What isn’t? *Precision.* / *Craft.* / *Control.*” | Same rhythm; the words are yours to change |
| Red 押 seal on buttons | A small three-dot “go” marker, or the word BOX on a pit board | Marks what can be pressed |
| Ink-wash mountains | A hand-drawn, invented circuit line drawn in copper as you arrive | A track outline is the landscape of the sport |
| Client logos | A timing tower: P1, P2, P3 rows for your tools and stack | Lists are how F1 shows order |
| Red sun and bonsai in the footer | A large copper rev-counter arc with a red redline | One round object, one accent, like Kigo’s sun |
| Page-change sheet | The old page drops back and darkens like a car rolling into the garage; the new page slides in from the right with a thin red-and-white kerb strip on its leading edge | The push you described, from the side |

### Material library

The details that make it read as real, each with how to draw it in CSS or SVG.

| Material | Real detail to copy | Web recipe |
| --- | --- | --- |
| Carbon fibre | 2x2 twill weave; the gloss shifts as the light moves; clear lacquer on top | A small SVG tile of offset gradient blocks repeated; a soft radial highlight that follows the cursor |
| Walnut or rosewood veneer | Long straight grain, matched halves (book-matching), deep gloss lacquer | SVG `feTurbulence` stretched along one axis, coloured brown with `feColorMatrix`, under a white gloss gradient at low opacity |
| Cognac leather | Fine pebble grain, contrast stitching in cream thread | High-frequency turbulence noise on tan; stitching as a dashed 2px outline set 10px inside the edge |
| Machined aluminium and titanium | Brushed lines, spun circular finish on dials, chamfered bright edges. Pagani mills its gauge housing from one piece of aluminium ([CarBuzz](https://carbuzz.com/news/interiors-explained-how-4-materials-make-the-pagani-huayra-s-interior-the-best-in-the-world)) | Hairline `repeating-linear-gradient`; a `conic-gradient` for spun dials; a 1px light top edge for the chamfer |
| Tyre rubber | Matte black, coloured compound band on the sidewall | Flat #1A1A1A with no shine; a coloured ring. Soft red, medium yellow, hard white, intermediate green, full wet blue ([Formula 1](https://www.formula1.com/en/latest/article/the-beginners-guide-to-formula-1-tires.61SvF0Kfg29UR2SPhakDqd)) |
| Asphalt and track | Grey grain, white lines, red-and-white kerbs, rubber marks on the racing line | Grey noise; kerb as `repeating-linear-gradient(90deg, red 0 24px, white 24px 48px)`; a dark blurred streak for rubber marks |
| Timing screen | Monospace digits; purple for fastest overall, green for a personal best, yellow for slower ([RacingNews365](https://racingnews365.com/what-sectors-are-f1-and-what-do-the-different-colours-mean)) | Tabular-figure mono font; colour only on the small sector bars |

### Palette

| Role | Colour | Where it goes |
| --- | --- | --- |
| Ground | Carbon #0D0E10 | Page background, about 60% of the screen |
| Text | Ivory #F2EDE4 | Headlines and body |
| Support | Walnut #5A3A22, cognac #A0612F, aluminium #C9CCD1 | The material plates, about 30% |
| Detail | Brushed copper #C08552 | Hairlines, the circuit line, dials, under 5% |
| Accent | Racing red #E3261B | One action per screen, kerbs, redline, start lights. Nothing else |
| Data only | Purple #A25BFF, green #2BD46B, yellow #F5C400 | Inside the timing tower, never as decoration |

### Type

- **Display:** Archivo at its widest setting (width 125, weight 800), in caps. Wide, heavy letters read like a car’s livery numbers.
- **Accent:** Instrument Serif italic for the one rotating word. It plays the role Kigo’s pink serif plays, and its elegance is the hypercar side.
- **Data:** JetBrains Mono with tabular figures, for lap times, numbers and labels.
- **Body:** Archivo at normal width, 16 to 17px.

### How to use these materials without making it busy

1. **One material per section.** Each plate has one surface. Never put carbon on wood on leather in the same view.
2. **Hierarchy before texture.** Set the type and layout first; the material is the background of a section, not a decoration on top of it.
3. **Contrast in pairs.** Warm against cool: walnut next to carbon, leather next to aluminium. That pairing is what makes hypercar cabins look rich, not the number of materials.
4. **Detail at the edges.** Stitching, chamfers and kerbs live on borders and corners, where a craftsman would put them.
5. **Red is a signal.** It appears only where something starts or can be pressed, exactly like a start light.
6. **Motion with a reason.** Sparks answer your scroll speed, lights answer the page loading, plates answer you moving down. Nothing moves on its own just to move.
7. **Original only.** No team, car-maker or F1 logos, liveries or names. The circuit is invented.

## Brief for the coding session

This is the part to hand to the build session once you choose which one. The [working mock-up](https://claude.ai/artifact/NA2hXQKDazxEfGZYzYDZwZ) is a single HTML file with no libraries, so its code can be lifted section by section.

### Page order

1. **Start lights intro:** five pods light at 380 ms intervals, hold 0.7 to 1.2 s (random, like a real start), go out, and the intro panel slides up. Always offer “Skip intro” and skip it entirely under reduced motion.
2. **Hero:** headline with the rotating italic word, one line of intro, a live lap readout with sector marks, and the invented circuit drawn in copper. A small dot laps the circuit and throws a few sparks in the corners. A kerb strip closes the section.
3. **The grid (timing tower):** the stack, P1 to P5, each row sliding in with a 90 ms stagger.
4. **What I build:** four sticky material plates (carbon, walnut, leather, aluminium) that slide in from alternating sides, tilted 5 degrees, and straighten as they land. The plate underneath scales to 95% and darkens to 45%.
5. **Race results:** project cards in two staggered columns, each with a tyre-compound colour stripe, scope tags split by red dots, and a BOX marker.
6. **Pit questions:** accordion with lap numbers L01, L02; the open one turns purple.
7. **Footer:** big closing line, a rev counter whose needle sweeps towards the redline when it scrolls into view, link columns.

### Motion values

| Effect | Duration | Easing | Trigger |
| --- | --- | --- | --- |
| Page sheet in | 950 ms, 150 ms delay | cubic-bezier(.76, 0, .24, 1) | Nav click |
| Old page back | 700 ms to scale .84, brightness .4 | Same | Nav click |
| Plate landing | Tied to scroll, over 90% of a screen height | Linear to scroll | Scroll |
| Rotating word | 500 ms out, 500 ms in, every 2.8 s | Same curve | Timer |
| Circuit draw | 3.2 s | Same curve | Lights out |
| Rev needle | 2.4 s | Same curve | In view |

### Sparks recipe

- One fixed canvas over the page, `pointer-events: none`, `mix-blend-mode: screen`, drawn with `globalCompositeOperation = 'lighter'` so overlapping sparks glow.
- Each spark is a short line from its last position to its new one, so speed reads as a streak. Life 28 to 62 frames; colour goes white, then amber #FFC85A, then orange #FF6E1E, fading out.
- Physics per frame: drag 0.985, gravity 0.32 px; sparks that hit the bottom bounce at 32% and slow down, like real sparks skipping on tarmac.
- Sources: scroll speed (more sparks the faster you scroll), an occasional sweep along the bottom edge every 6 to 11 s, the car dot in the hero corners, and a small burst on every button press.
- Cap at 420 sparks, pause when the tab is hidden, and switch off for reduced motion.

### For your real stack

- **React or Next.js:** use Framer Motion’s `AnimatePresence` with a custom variant for the sheet, and `useScroll` plus `useTransform` for the plates. Put the sparks in one `useEffect` that owns a canvas ref.
- **Django templates:** keep the plain script from the mock-up and use the View Transitions API (`@view-transition { navigation: auto; }`) for the sheet between real pages.
- **Textures:** the mock-up makes carbon, walnut, leather and asphalt as SVG in script. For production, render them once to small WebP tiles (carbon 48px, leather 300px, walnut 1200x800) so the browser does less work.
- **Fonts:** Archivo (width axis 62 to 125), Instrument Serif, JetBrains Mono, all on Google Fonts.

### What to replace before launch

The timing numbers, the FAQ answers, the About stats and the contact address are sample text. The project cards use your project names with short descriptions to show the layout; real images go in the material panels at the bottom of each card.

## Sources

- [Kigo Studio](https://kigo.studio), studied in a browser on Dec 26, 2026
- [Kigo Studio on Awwwards](https://www.awwwards.com/sites/kigo-studio)
- [Formula 1: beginner’s guide to tyres](https://www.formula1.com/en/latest/article/the-beginners-guide-to-formula-1-tires.61SvF0Kfg29UR2SPhakDqd)
- [RacingNews365: what sector colours mean](https://racingnews365.com/what-sectors-are-f1-and-what-do-the-different-colours-mean)
- [CarBuzz: the materials in a Pagani interior](https://carbuzz.com/news/interiors-explained-how-4-materials-make-the-pagani-huayra-s-interior-the-best-in-the-world)
