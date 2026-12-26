# Pit Lane Atelier: what the real things look like

Research for the F1 / hypercar theme, 26 December 2026. Each number is marked:

- **[rule]** read in an official FIA document
- **[source]** published by a maker, supplier, reference site or the press
- **[chosen]** no reliable figure found, so this is our design value, picked to look right

## Sparks

- They come from metal skids set flush into the plank under the car. At least the front one must be metal; the 2026 rules allow only titanium alloy Ti6Al4V or 17-4PH stainless steel. **[rule]** ([Technical Regulations, issue 17, C3.6.3](https://api.fia.com/system/files/documents/fia_2026_f1_regulations_-_section_c_technical_-_iss_17_-_2026-04-28.pdf))
- Titanium throws a lot of very bright white sparks. **[source]** ([spark testing](https://en.wikipedia.org/wiki/Spark_testing)) Steel ones are less white. **[source]** ([Sportsmole](https://www.sportsmole.co.uk/formula-1/news/f1s-sparks-to-dim-as-steel-replaces-titanium_571439.html))
- They start at ground level and trail behind the car. In photos they look like lines, because of shutter time.

| Value for the particle system | |
|---|---|
| Colour over life | `#ffffff` → `#fff1cf` → `#ffb347` → `#d9480f` → gone **[chosen]** |
| Launch angle | 2° to 18° above the ground, a few up to 35° **[chosen]** |
| Streak length | speed x 1/60 s, so fast sparks are long and slow ones become dots **[chosen]** |
| Motion | gravity and air drag; light particles slow quickly **[chosen]** |
| Bounce | keeps 25 to 45% of vertical speed, one to three bounces **[chosen]** |
| Life | 0.25 to 0.9 s **[chosen]** |
| Splitting | about 1 in 8 bursts as it burns out **[chosen]**; titanium sparks are said to split sometimes **[source]** ([Biology Insights](https://biologyinsights.com/how-to-tell-if-something-is-titanium/)) |

Sparks come in bursts when something touches down, never as constant rain: when a sheet lands, and at one edge of the screen on a quick scroll.

**Road sparks.** The page is the road and the car runs along one side of it, in the direction you scroll, with sparks trailing behind. The side is the one the cursor, or last touch, is on. Nothing below 180 px/s, which is reading pace. Bursts are uneven, as bumps would make them. Each spark has a height as well as a place on the road: it rises, slows in the air, falls, hops up to three times and skids. At most 250 at once, 120 on phones, none with reduced motion. **[chosen]**

## Start lights

- Five red lights come on in turn, exactly **1 second** apart. The race starts when all five go **out**; the hold after the fifth is up to the starter. **[rule]** ([Sporting Regulations, issue 07, B5.7.2](https://api.fia.com/system/files/documents/fia_2026_f1_regulations_-_section_b_sporting_-_iss_07_-_2026-06-25.pdf))
- There is no green light at the start.
- The real sequence takes over five seconds, too long to make a visitor wait. Intro: same order and an uneven hold, at 380 ms per light (from the design report), skippable, once per visit. **[chosen]**

## Kerbs

- Main types: ribbed, rising to 5 or 10 cm at the back (apexes); ribbed, sinking 2.5 or 5 cm (exits); smooth bevelled, 5 cm. A further type is 80 cm wide and 12 cm high. **[rule]** ([FIA circuit drawing requirements](https://www.fia.com/sites/default/files/regulation/file/List%20of%20Requirements%20for%20the%20Circuit%20Drawing%20-%20published%20on%2018.12.2012_0.pdf), 2012)
- F1 kerbs have been about 2 m wide, the same as the car. Silverstone and the Red Bull Ring cut theirs to 1.5 m in 2024. **[source]** ([Motorsport.com](https://www.motorsport.com/f1/news/why-new-perfect-red-bull-ring-kerb-solution-could-banish-f1s-track-limits-problem/10627857/))
- Ours is 1.5 m, and everything in the hero shares that scale: a rear tyre (0.375 m) is a quarter of the kerb, the white line is 15 cm. **[chosen]**
- We found **no official size for the painted stripes** or ribs. We use 1.6 m blocks with a rib every 20 cm. **[chosen]**
- Red is kept for actions. The design report allows real red-and-white kerbs as an exception, so ours are red and white. **[chosen]**

## Tyres

- Soft red, medium yellow, hard white, intermediate green, wet blue. **[source]** ([formula1.com](https://www.formula1.com/en/latest/article/the-beginners-guide-to-formula-1-tyres.61SvF0Kfg29UR2SPhakDqd))
- Front 305/720-18, rear 405/720-18: 720 mm across on an 18 inch (457 mm) rim, so the sidewall is about 130 mm, 18% of the full width. **[source]** ([Pirelli](https://www.pirelli.com/tyres/en-au/motorsport/f1/tyres))
- Dry tyres are slick: no tread. Our sidewall has a colour band and our own lettering, no maker's name.

### Tyre marks at a kerb

- A tyre that rolls while sliding sideways leaves a curved mark with fine lines in it, darker where the shoulder digs in. **[source]** ([J.S. Held](https://www.jsheld.com/uploads/The-Relationship-Between-Tire-Mark-Striations-and-Tire-Forces.pdf))
- In a slide the rear tyres run outside the fronts. **[source]** ([Critical speed yaw slides](https://www.scribd.com/document/414382579/CriticalSpeedYaw-pdf))
- 2026 tyres are 280 mm wide in front and 375 mm behind; the car is at most 1,900 mm wide. **[source]** ([Mercedes-AMG F1](https://www.mercedesamgf1.com/news/what-are-the-tyre-options-for-the-2026-british-gp), [Pirelli](https://www.pirelli.com/global/en-ww/race/racingspot/formula-1/new-2026-f1-rules-187730/)) Our marks use about those proportions.
- `src/atelier/gl/slide.ts` moves one car out of a slow corner with its tail stepping out, and works out where each wheel goes, its load and its slide. The outside rear carries most of the weight and leaves most of the rubber; the inside rear is faint and the fronts barely mark. The 13 m corner, 59 km/h and 8.6 degree slide are **[chosen]**.
- We found no written source on how rubber sits on kerbs. Ours lands on the tops of the ribs and smears the white line. **[chosen]**

## Racing line

- The quickest line trades the shortest path against the gentlest curve; the gentlest curve alone is not always fastest. **[source]** ([survey of autonomous racing](https://arxiv.org/pdf/2202.07008))
- Ours is found by `design/racing-line.mjs`, which keeps any change that shortens the lap for this car's own physics: 14.06 s down the middle, 12.16 s on the line. **[measured in our simulation]**
- Kerbs are drawn only where that line reaches the edge of the road.

## Game keys

- We found no formal standard for a quit key. Q is a common habit, and browsers use Escape to leave full screen, so both work and there is a button too. **[source]** ([itch.io](https://itch.io/post/11717990), [Chrome](https://developer.chrome.com/blog/better-full-screen-mode))

## Loose wheels

- 2026 wheels have no covers and are forged magnesium. **[source]** ([GPblog](https://www.gpblog.com/en/news/2026-pirelli-tyres-ditch-wheel-covers-in-fresh-f1-design-reveal), [Mercedes](https://www.mercedesamgf1.com/f1-w17-2026-technical-specifications))
- Tyres are 705 to 710 mm across on 18 inch rims. **[source]** ([Autosport](https://www.autosport.com/f1/news/smaller-f1-tyres-similar-grip-pirellis-2026-challenge/10623937/)) Ours are rears, 375 mm wide.
- No brake disc: that stays on the car. The spoke design and lettering are our own. **[chosen]**
- Traced as solid shapes once, when the surface is baked (`src/atelier/gl/wheels.ts`): no model or image files.

## One object per section

| Section | Object | The link |
|---|---|---|
| Web apps | Steering wheel | The part the driver sees and touches |
| APIs and data | Open gear gate | The lever can only follow set paths, one gear at a time ([Engineer Fix](https://engineerfix.com/what-is-a-gated-shifter-and-how-does-it-work/)) |
| Automation | Start button | One press, then the car does the rest |
| Servers | Two tyres, white-marked hard | One set in use, one ready; hard tyres last longest ([Formula 1](https://www.formula1.com/en/latest/article/the-beginners-guide-to-formula-1-tyres.61SvF0Kfg29UR2SPhakDqd)) |

- Steering wheel: about 280 x 190 mm **[source]** ([RTR Sports](https://rtrsports.com/en/blog/how-much-it-costs-a-f1-fly-and-how-it-works/)). Carbon shell, and grips moulded from the driver's hands **[source]** (same page). The 4.3 inch screen is taken from a replica's specification ([German Sim Racing](https://shop.germansimracing.de/en/products/mercedes-amg-petronas-formula-one-team-sim-racing-steering-wheel-2024)); no team publishes theirs. Layout as on real wheels: lights over the screen, a button column each side, three rotary switches, two hand openings. The labels are our own trade. No 3D model is used: the only suitable open one needs a login, and the others copy a team or carry a brand.
- Gear gate: exposed rods and joints, as on the best hypercars **[source]** ([Sports Car Market](https://www.sportscarmarket.com/kb/pagani-huayra)). Our own shape.

## Footer dial

Built like a watch, as the best hypercar instruments are ([SJX](https://watchesbysjx.com/2024/06/bugatti-tourbillon-hybrid-hypercar.html), for construction only). It idles, then holds launch revs. We found no published needle speed, so the movement is tuned by eye: quick to rise, slower to fall, a slight overshoot.

## Objects you can handle

- A 3D object with no visible cue reads as [a heavy still picture](https://medium.muz.li/how-3d-product-models-can-improve-ecommerce-ux-without-hurting-usability-3b9d16bbfa9f), so each one has a short hint and moves once on arrival. No strong study on drag hints was found; that part is a judgement.
- [Free rotation can confuse](https://arxiv.org/pdf/2001.06737), so each object does one real job and only leans a little.
- Anything dragged [needs a tap or click alternative](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements); keyboard support alone does not count.
- [iPhones do not support web vibration](https://caniuse.com/vibration), so only Android gets it.
- Modelling guides used: [blender-claude-skill](https://github.com/MartinRapcan/blender-claude-skill) and [blender-web-3d-skill](https://github.com/czlonkowski/blender-web-3d-skill), both MIT. The live Blender connector was avoided because of [reported security holes](https://nvd.nist.gov/vuln/detail/CVE-2026-10688).

## One palette

Reviewed against the whole site, in OKLCH. The page's black used to lean blue while every object leaned warm; now both are warm.

- **Ground** #0f0d0c, text #f2ede4, copper #c08552. Red is for buttons, kerbs, start lights and the redline.
- **Carbon** near black, **walnut** dark, **leather** espresso with copper thread, **titanium** dark. Walnut is the only strongly brown surface.
- **Grid colours** (purple, green, yellow) and tyre colours keep their meaning but share similar strength. Project cards are marked in copper, since tyre colours mean nothing there.

## Scrolling

Native scroll-driven CSS, which runs off the main thread ([InfoQ](https://infoq.com/news/2026/12/firefox-159-scroll-animations), [WebKit](https://webkit.org/blog/17101/a-guide-to-scroll-driven-animations-with-just-css/)). Other browsers, and people who prefer less motion, get the finished page.

- **Work** is a pit lane: scrolling moves the projects sideways one pixel for one pixel, the even pace advised for this pattern ([Annnimate](https://annnimate.com/learn/scroll/horizontal-scroll)). On phones and short windows the cards stack instead.
- **About** has eight chapters, and a Formula 1 gearbox has eight forward gears. The gear shifts up at each chapter; shift lights fill and words light as it is read.
- **Everywhere:** headings rise from a slot and pictures open like a shutter.

## Timing colours

- Purple: fastest of anyone. Green: your own best. Yellow: no improvement. **[source]** ([RacingNews365](https://racingnews365.com/what-sectors-are-f1-and-what-do-the-different-colours-mean))
- Always paired with a word or symbol, never colour alone.

## Carbon fibre, 2x2 twill

- A 3K bundle has 3,000 filaments and is typically 0.125 in (3.2 mm) wide; 240 g cloth is closer, at 6 per cm (1.7 mm). **[source]** ([Elevated Materials](https://elevatedmaterials.com/carbon-fiber-weaves-what-they-are-and-why-to-use-them), [Easy Composites](https://easycomposites.co.uk/240g-22-twill-3k-carbon-fibre-cloth))
- Each bundle goes over two, under two, shifting by one per row. That makes the diagonal line.
- Each bundle acts like a bunch of tiny cylinders, so its shine runs across the fibres. ([Sadeghi et al., 2013](https://datarepo.eng.ucsd.edu/visiondata/obisker/public_html/cloth/microcylinder-sg13.pdf)) As the light moves, the lengthwise and crosswise bundles swap between light and dark. A flat checkerboard image cannot do this, which is why most web carbon looks fake.
- On top: clear lacquer with its own sharp, separate reflection.

## Walnut veneer

- Book-matching opens neighbouring sheets like a book, so the grain mirrors at the seam. **[source]** ([Wikipedia](https://en.wikipedia.org/wiki/Bookmatched))
- Bentley's high-gloss lacquer is 0.5 mm thick; its open-pore finish is 0.1 mm. **[source]** ([Torque](https://www.torque.com.sg/?p=53381))
- Mirror the grain but not the sheen: the grain leans the other way on each half, so one side goes bright as the other goes dark.

## Leather

- Decorative stitches: guides give 3 to 5 mm; we use **4 mm**. **[source]** ([Segal](https://www.segalmotortrimmings.net/how-to-choose-thread-for-automotive-upholstery/), [Treasurie](https://blog.treasurie.com/stitch-length/))
- Two rows, 5 mm each side of the seam, with small gaps, a slight slant, and leather puckered at each hole. **[chosen]**
- Grain is irregular cells with creases between them, never a repeating tile.

## Machined aluminium

- The highlight stretches across the brushing lines. **[source]** ([GLSL brushed metal](https://en.wikibooks.org/wiki/GLSL_Programming/Unity/Brushed_Metal)) Straight brushing gives a soft band; spun metal gives bright wedges like an hourglass, which turn as the light moves.

## How the sheets move (watched on the reference site, for behaviour only)

- A sheet pins at the top. The next rises from below, tilted a few degrees, straightens as it settles and covers it, leaving a thin edge visible.
- The brief asks for sheets that come **in from the side**, so ours do that, keeping the tilt, the settling and the visible edges.
- Its art, wording, seal characters and petals are not used in either theme.

## About page: a pit board, not a number

- The page used to count chapters 1 to 8 as gears. "8" above "Boxing" read as a score, so the numbers went. **[chosen]**
- A pit board [gives a driver a whole message in one glance](https://jalopnik.com/2039883/why-f1-still-uses-pit-boards), often [one or two words, under the driver's name](https://f1chronicle.com/what-are-the-pit-boards-in-formula-1/). **[source]** Ours says the chapter's name, then details from it.
- Drawn as an object, not a dashboard: a lacquered carbon frame with a grip cut through it, and one brushed titanium plate a chapter, engraved and filled with cream. A new plate slides up over the last. **[chosen]**
- The copper line along the bottom fills once over the whole story.

## Sound: one engine

- The start button is the only thing on the site that makes a sound: a V12 cranks, catches, flares, idles and dies away. Everything else is silent by request. **[chosen]**
- It is worked out in code (`three/v12.ts`), as no recording with a clearly free licence was found.

## Page background: handmade paper

- Unryu paper has [long fibres set in the sheet, giving a cloud-like texture](https://kozo.studio/products/unryu-kozo-paper-white). **[source]**
- Behind text, texture should be [light and low in contrast](https://webflow.com/blog/web-textures). **[source]**
- It is a ready-made repeating image, because [live noise filters have slowed scrolling](https://bugs.webkit.org/show_bug.cgi?id=287982). **[source]** `design/paper.py` makes both sheets.

## Light mode: the garden

**[source]** is published; **[chosen]** is our own decision.

- A [veranda](https://en.wikipedia.org/wiki/Engawa) is a strip of wooden floor between a room and its garden. **[source]** It is the hero, and returns in the footer.
- **Hide.** Undyed vegetable-tanned leather is [left natural by many Japanese makers](https://en.knot-designs.com/blogs/knotmagazine/preserving-the-japanese-craft-of-vegetable-tanned-leather) and [deepens with light and handling](https://en.knot-designs.com/blogs/knotmagazine/the-attraction-of-tochigi-leather-beautifully-aged-for-a-leather-with-character). **[source]** So: smooth, tan, darker towards edges and seams.
- **Hand stitching.** Holes [3.38 mm](https://www.tandyleather.com/products/japanese-pricking-iron) apart; one maker pairs [0.6 mm thread with 3.3 mm](https://leatherworker.net/forum/topic/81153-best-stitches-per-inch-and-thread-size-for-wallet-makeing). **[source]** Drawn at 3.38 mm. On the chest the thread is modelled, twisted, and each stitch sinks into its own hole; it is 0.74 mm thick there so that it still reads on a phone. **[chosen]**
- **Hinoki** is [even blonde with pink highlights and tight, straight grain](https://nakamotoforestry.com/knowledge/sugi-hinoki-japan-principal-lumber-species/). **[source]** Rings 2.7 mm apart. **[chosen]** Objects are cut from a solid block of grain, so lines run along a board and rings show on its cut end.
- **Leaf shadows.** Sun through gaps makes [soft round spots about 1/108 as wide as the distance to the gap](https://arxiv.org/pdf/1107.0820), with [blurred edges](https://informahealthcare.com/doi/full/10.1080/15502724.2024.2365691?src=exp-la). **[source]** Two canopies, near and far, give two softnesses.
- **Leaves** [reflect most near 550 nm and let some light through](https://sites.bu.edu/cliveg/files/2023/10/leaf-optics-jacquemoud-ustin.pdf). **[source]** Yellow-green with light behind, deeper from the front.
- **Colour.** The light mode uses the Khronos Neutral curve, which [keeps a material's own hue](https://www.khronos.org/news/cn/khronos-pbr-3d); a film curve [can shift orange-yellows](https://modelviewer.dev/examples/tone-mapping). **[source]** Measured in sunlight: hide `#b8814b` (palette `#b9804f`), hinoki `#dab98e` (`#dcbf95`), moss `#657542` (`#66793f`).
- **The locking joint** is a simplified keyed scarf joint: the halves slide 0.14 of a unit until their tongues clear, then lift; the key fills that gap. **[chosen]**
- Not found: a standard thickness for lattice bars. Ours are 3 mm at the model's scale. **[chosen]**

## Rules that follow

1. One light for the whole page in each mode, shared by every material and object.
2. One real-world scale per section, so stitches, weave and grain agree with each other.
3. Materials are drawn by code: no photos, no borrowed assets.
4. Reduced motion: sheets change without sliding, no particles, lights skipped.

## Changing between dark and light

- **Into light: a wide, flat brush.** Dry-brush streaks appear because each bristle runs out of ink on its own while the brush moves fast, and [thresholding the paper's height](https://eprints.bournemouth.ac.uk/21093/1/Painterly%20rendering%20techniques.pdf) gives the broken edge. The marks therefore stay where they are laid, and only the brush moves. White is kept to a light band of streaks; the screen is never white. **[chosen]**
- **Into dark: a racing car.** An original shape within the [2026 limits](https://f1chronicle.com/2026-f1-car-dimensions/): 3400 mm between axles, 1900 mm wide, tyres 280 and 375 mm. No team's colours or marks. The dark page opens out behind it like a slipstream. **[chosen]**
- **Why it does not flicker:** the browser holds a picture of the old page, and one mask uncovers the new one. Its [own cross-fade is switched off](https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API/Using), as that shows old and new words at once. The rest of the page waits until the switch is over.
- With reduced motion, or in browsers that cannot do this, the page simply changes.
- Made by `design/models/brush.py`, `design/models/f1.py` and `design/wipe.py`; played by `src/atelier/sweep.ts`.
