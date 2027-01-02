# DECOROSA — How the animations work

Map of the moving parts, in the order a visitor meets them.

| System | Files |
|---|---|
| Smooth scrolling | `src/scripts/lenis.ts` |
| The ladder drawing | `src/components/Ladder.astro` |
| Landing wordmark (starburst → Contacts) | `src/components/Logo.astro`, `src/scripts/logo.ts` |
| Landing entry composition | `src/components/LadderEntry.astro` |
| Entry transition (landing → showcase) | `src/scripts/transition.ts`, `.sky-cover` in `global.css` |
| Showcase spiral | `src/scripts/showcase.ts`, `showcase/Scene.astro`, `PanelCard.astro`, `Ladder3D.astro` |
| Sideways sections (bio / works / artifact) | `src/scripts/hscroll.ts` + `bio.ts`, `works.ts`, `artifact.ts` |
| Live artifact pieces (run cards + detail heroes) | `works/ArtifactPiece.astro`, `MotionNode.astro`, `src/data/motion.ts`, `src/scripts/pieces.ts` |
| Artifact pages (stories, worlds, next work) | `src/scripts/artifact.ts`, `drago.ts`, `leaves.ts`, `ricami.ts`, `vestiti.ts`, `stories/*`, `worlds/*`, `works/NextWork.astro`, `.world` in `global.css` |
| Site menu | `src/components/SiteMenu.astro`, `src/scripts/menu.ts` |
| Contacts micro-motion (floating labels, sweeping rules) | `src/components/pages/ContactsPage.astro`, `src/components/MailForm.astro` |

**Reduced motion:** everything below is skipped when `prefers-reduced-motion` is on
(`motion.ts → prefersReduced()`), and the showcase swaps to a plain list via CSS.

## First-paint gate — `BaseLayout.astro` + `global.css`

On hard loads, an inline `<head>` script adds `.is-loading` to `<html>` before anything
paints (`html.is-loading body { opacity: 0 }`), and removes it once `window.load`,
`document.fonts.ready` and the sky texture (`/assets/sky.webp` — keep in sync with
`--sky-bg`) have all resolved, capped at 2.5s. The page then appears all at once via a
fast (0.15s) body opacity fade — no staggered glyph pop-in, no sky reflow. SPA swaps
are untouched (the script is head-inline, so it doesn't re-run).

## Smooth scrolling — `lenis.ts`

Lenis intercepts the wheel **and touch** (`syncTouch`); a wrapped `scrollTo` shapes user input, told apart via Lenis's `virtual-scroll` event. **Wheel** (×0.6, lerp 0.06): the target is clamped to `WHEEL_LEAD` (0.6 viewport) ahead of the page, capping speed at ~2 viewports/s so repeated notches can't pile up. **Touch** (×1.3): drags follow the finger; on release our own fling replaces Lenis's (whose momentum is per-frame, i.e. weak on 120Hz phones) — finger speed (last 100ms, real time) × `FLING_TIME`, capped at `FLING_MAX`, eased out over a duration that keeps it under `FLING_SPEED` viewports/s; each flick starts from where the page is, so flicks don't stack. Scripted moves (`glideTo`/`jumpTo`) pass untouched.
It is driven by GSAP's ticker and pings `ScrollTrigger.update` on every scroll, so the
spiral animation stays in sync. `initLenis`/`destroyLenis` are idempotent because View
Transitions re-run page scripts; `stopLenis`/`startLenis` pause it while a detail panel
is open; `jumpTo` moves page and Lenis together for scroll restoration. The HMR
`dispose` hook exists because two live Lenis instances fight over the wheel and
scrolling freezes in dev.

## The ladder drawing — `Ladder.astro`

One SVG used on both the landing and the showcase — that sameness is what sells the
entry transition. It fakes 3D at build time: each rail is three quads (front, top,
side) extruded up-and-right; rungs are round-capped rects. Depth comes purely from
paint order: left rail → rungs → right rail, so rung ends sit visibly *on* the left
rail but tuck *behind* the right one. `rungs` sets the length (landing/showcase use 95);
the viewBox is computed so the SVG scales to any size.

## Landing wordmark — `Logo.astro`

The starburst-TM is the only clickable glyph, so it advertises itself two ways: a **slow
idle spin** (20s linear) catches the eye, and the **`nav.contacts` label** centred above
it, in the ladder label's type treatment, names the destination.

The label is invisible at rest. It **peeks once** when the page appears
(`starburst-label-peek`, 4.3s after a 0.6s delay): from 0.6em below at opacity 0 it springs
up with an overshoot and two damped bounces (0.84s), holds while the triangles play, then
hops and drops (ease-in) 1em out of sight. Between it and the star, **three black
triangles** (`.starburst__triangles`, a `HintTriangles`) point down.

`HintTriangles.astro` is the hint sign of the whole site (here, scroll hints, click hints):
one solid path, barely bowed, in the manner of the wordmark's D, three times in a row, 1em
wide, pointing down (users turn it with `rotate`). Its `hint-triangles` keyframes are a
held-step `clip-path` that switches them on whole, one at a time from the first (0.25s apart);
they go out together, and the 1s cycle runs three times. The user starts it by setting
`animation-name` (and a delay). Here it starts as the label settles. They hang off `.starburst__label.is-peeking ~`, so the handoff below also
removes them. The label's `padding-bottom` (3em) leaves the gap they sit in. The peek is suppressed while `html.is-loading` is set, so its delay starts
when the first-paint gate lifts rather than playing to a hidden page. **Hover/focus** brings it back — 0.45s up to full
opacity, against a slower 1.1s fall on the way out (the two halves live on the `:hover`
and base `transition` respectively) — freezes the spin (`animation-play-state: paused`)
and pops the star to `rotate(-18deg) scale(1.1)`, a counter-turn against the direction it
was spinning.

The peek lives on an `.is-peeking` class, and `logo.ts` strips that class the moment the
animation ends **or** the pointer/focus arrives — a one-way handoff from animation to
transitions. That is what lets a hover *during* the peek take the label over mid-flight;
expressing it in CSS alone does not work, because a running animation outranks the
transition, and cancelling it from inside the `:hover` rule would restart it on the way
out. The handoff also has to freeze the peek's current `opacity`/`translate` inline,
flush, then release them: Chrome does not interpolate out of a *cancelled* animation, so
without that pin the label snaps to the hover pose instead of rising into it.

One last detail: that `padding-bottom` also bridges the gap down to the star, so a
pointer travelling from glyph to label never leaves the link.

The glyph is **two transparent layers on one crop**: `starburst.png` is the star
silhouette with its TM counters filled in, `starburst-tm.png` the white TM alone, laid
over it and left out of the rotation — so the badge spins while its lettering stays
upright. Only the star's `<img>` and its `.starburst__spin` wrapper move; the `<a>` and
the label must stay untransformed, or the label would ride along.

Under reduced motion the spin, the pop and the triangles are dropped and the label sits at 0.75 opacity,
carrying the affordance alone.

## Landing entry composition — `LadderEntry.astro`

Three stacked layers recreate the brand image "ladder into a hole":

1. `[data-hole]` (z1) — the sky ellipse. Its background uses `background-attachment:
   fixed`, so the ellipse is a *window* onto a viewport-sized sky — the exact framing
   the showcase uses. That's why the hole can "grow" seamlessly later. It must therefore
   carry **no transform** (it is centred with `left: 4%`, not `translate: -50% 0`): a
   transform re-anchors a fixed background to the element's own box, which showed a
   blown-up crop of the image centre and made the sky jump the instant the transition's
   viewport-framed cover took over.
2. `[data-ladder-clip]` (z2) → `[data-entry-ladder]` → incline wrapper → the SVG.
   The ladder has 95 rungs but only the top shows; `clip-path: inset(...)` hides the
   long tail hanging below the stage. Outer element = position/size only (the
   transition overlays its flight clone on *it*); inner element = the fixed 13°
   incline. Hover nudges the incline up slightly.
3. `[data-rim]` (z3) — a page-coloured overlay whose CSS `mask` keeps it opaque only
   *below the hole's centre line and outside the ellipse*: the crescent of "ground" in
   front of the hole. It occludes the ladder's lower length exactly along the curve.
   Mask geometry mirrors the hole's (centre 50%/78.75%, radii 46%/17.25%).

## Entry transition — `transition.ts`

Clicking the entry runs a GSAP timeline instead of a normal navigation:

1. **Build the flight.** `buildFlight()` appends a live replica of the showcase
   transform chain (`.scene → .stage → .ladder-group → .ladder3d`) with a clone of the
   landing SVG inside, sized to the box's drawn-content area (the real SVG letterboxes
   in `.ladder3d`). The stage tilt starts at 0deg (flat), so the clone is overlaid
   exactly on the landing ladder with a 2D translate + uniform scale on the wrapper.
   The replica scene is sized to the showcase's scrolling viewport (classic-scrollbar
   probe). All shared values (perspective, stage offset/tilt/scale, incline, ladder
   size) come from the scene tokens in `tokens.css`, so they can't drift from
   `Scene.astro`; ⚠ only the *structure* of the replica chain must still mirror it.
2. **Grow the hole.** A fixed, viewport-sized sky cover (`.sky-cover`) is added and
   clipped to an ellipse exactly over the existing hole, then the clip radii grow by
   `coverScale()` (the factor at which the ellipse contains all four viewport corners).
   Only the clip window grows — the sky image never scales — so the end state matches
   the showcase backdrop pixel-for-pixel. In step, the rim scales out by the same
   factor with the same ease (clip edge and rim opening are the same ellipse
   throughout) and the ladder's clip opens to release the hidden tail.
3. **Lift the ladder.** At t=0.75s the landing ladder is hidden and the (identical,
   overlaid) flight clone takes over; wrapper → identity and stage tilt → `--stage-tilt`
   tween together (0.85s, power3.inOut), so the flight ends pixel-identical to the real
   perspective-rendered showcase ladder. (A 2D FLIP can't do this: the perspective
   foreshortening is non-affine over the ladder's length, so bbox matching leaves a
   visible size/offset snap.)
4. **Hand off.** Two sessionStorage flags are set, then `navigate(href)` swaps pages.
   The swap itself is pixel-continuous: the flight ends on the real ladder's pose, and
   every sky paint (hole, cover, showcase backdrop) shares one viewport-anchored
   framing — `--sky-bg` in `tokens.css` uses an explicit, scrollbar-independent
   `background-size` instead of element-based `cover`, so the scrollbar appearing on
   the showcase can't reframe the image. On arrival, `playReveal()` (flag
   `decorosa:entering`) only fades in the fixed chrome (back link, language toggle) —
   covering the just-landed ladder would read as a blink — and `showcase.ts →
   playIntro()` (flag `decorosa:enter-intro`) plays the spiral entrance.

## Showcase spiral — `Scene.astro` + `showcase.ts`

**Scroll driver.** The scene is `position: sticky` inside a tall section
(`(panels+1) × 300svh` — long on purpose, so the descent is slow on touch too). A single ScrollTrigger scrubs progress 0→1 across it; all
motion derives from that one number, written to CSS custom properties:

- `--spin` = `progress × 360° × turns` on the two card groups; `−spin` on the ladder
  (counter-rotation makes the spiral feel mechanical, like a rotisserie).
- `--descend` = `−progress × travel` on the stage (camera descends past the lowest
  card, `travel = max(dropY)`).
- `--sky-shift` = slight sky drift for parallax.

**The turns constant.** With cards every 120° and `turns = 4/3`, each card completes
`(4/3×360 − 120×i)°`... in practice: every card arrives *facing front exactly when its
dropY passes viewport centre*. Change card count/angles/drops and `turns` must be
retuned together (see the note in `panels.ts`).

**The side titles** (`PanelCard.astro` + `sortNear` inside `onSpin`). Each panel carries
its big Futura title to its right. A panel's apparent size comes from perspective alone —
`scale(z) = P / (P − z)` with `z = radius·cos(worldAngle)` — so "the closer half of its
size range" is a fixed z threshold: the z at which `scale` reaches the midpoint of
`[scale(−r), scale(+r)]` (`nearThresholdZ` in `showcase.ts`). Crossing it toggles
`.is-near`, and CSS fades/slides the title in. Because the title lives inside the card's
3D box and is sized in px, perspective grows it with the panel as it approaches.
The small subtitle under it uses `.is-nearer`: the same window narrowed by
`SUBTITLE_LEAD` (14° of spin) on each side, so it arrives after the title and starts
leaving before it; its fade is longer (1.2s in after a 0.25s delay, 0.8s out). Its size
is divided by `--scene-scale` so it stays legible on tablets; on phones (≤640px) it is
a fixed, smaller size and wraps at 70% of the title's width, or at a panel's own
`subtitlePhoneWidth` (panels.ts) where that would cross the screen's edge.

**The click hints** (`ClickHint.astro` + `onRest`/`showHint` in `showcase.ts`). Each panel carries
the triangles pointing at it, their caption at the tail. At show time `placeHint` tries the poses of
`hintPoses` in turn and keeps the first where the whole drawing is on screen and clear of
the artwork (its box pulled in 8%), the title and subtitle lines and the corner buttons:
top-left (`hint` in panels.ts, % of the box), bottom-right pointing back (`hint.flip`, then
the mirrored spot), above / below the artwork pointing straight down / up. A pose
is `data-hint-pose` + `--hint-spot-*` (the spot); ClickHint's CSS turns the box about its
tip (`--r`; the caption counter-turns, so it stays upright), held `--hint-gap` short of the spot. None fits: no hint (the next rest retries); placed 8px inside the screen's
edges, it may then run up to 8px past them; a scroll that carries it further retires it
(`.is-hint-gone`). `.is-hinted` is added only to a panel at
rest facing front: within `HINT_WINDOW` (40°) of its frontal point, once no orbit tick
has come for `HINT_SETTLE` (220ms) — so never mid-swing, nor during Lenis's glide-out. The
intro's `onComplete` calls `onRest` directly, so the first panel's appears the moment the
intro settles; leaving the window clears it. Once started the reveal always plays out:
both early exits (off screen, leaving the window) wait for `HINT_REVEAL` (1s, the first round,
`retireHint`). A panel clicked through is never hinted again, on later visits too (its id
goes in localStorage `decorosa:hint-opened`). The caption fades
in while the triangles play their three rounds; `HINT_LIFE` (3s) after it appeared
`.is-hint-gone` fades the caption out. It only replays once the panel has left the window and
come back.

**The tiger's mouth** (`PanelCard.astro` + `mouthOpen` in `showcase.ts`). The "MY" artwork is
the chest with its mouth shut; over one column of it (`panel.mouth.box`, in % of the artwork's
own box) sit two strips, both plain rectangles: `open`, cut from a second photo of the piece
with its drawer pulled out, and `shut`, cut from the artwork itself. `--mouth-open` drives
both as **one moving seam**: the open strip scales vertically about its *top* edge (the jaw
line), the shut strip about its *bottom* edge at `--mouth-squeeze` times the rate, so the two edges
always meet, and the shut strip is gone by the time the open one is ~63% out. That rate is
measured to the open strip's **seam row** (`mouth.open.seam`), not to its full height: below
that row only the drawer pull hangs free, and chasing the file's bottom edge instead parts
the strips around that overhang. So the whole drawer is present from the first frame,
squashed flat against the jaw line, and unfolds downward while pushing the closed face out
of sight — not a curtain lifting off a still picture. The strips are rectangles *because* they
are scaled: a shaped cut-out would deform against paint that is not moving, while straight
sides stay straight. The open strip is the taller file, so at full stretch it hangs past the
bottom of the card box, as the real drawer does. Artwork and strips load as one group of
smaller copies (scripts/image_sizes.py) with `aspect-ratio` pinned to the full files', so
which copy loads never moves the seam. The drive is
`cos(worldAngle)` — the same number that sets the panel's apparent size — smoothstepped from
shut at `cos 0.1` to open at `0.85`: the piece comes at you growing *and* opening, and shuts
again on the way out. At ≤ 1100px (phones either way up) the window narrows to `0.6 → 0.93`,
since a side-on panel is still off-screen there — both moves happen in view. The same three layers are packaged as `TigerPiece.astro` and reused
twice off the spiral: as the first card of the works run and as the hero of the page that
card opens (artifacts flagged `tiger` in `artifacts.ts`; artwork and strip geometry shared
from `tigerArt`/`mouthVars` in `panels.ts`). Only the drive differs — there is no orbit
there, so `.is-live` (hover, or the touch cycle — see Live pieces) flips `--mouth-open` 0 → 1 and each strip's `scale` transitions across
it, eased to match the smoothstep. Hover also shakes the piece: `shake` (global.css, shared with the Drago), three swings
that die away over 0.42s about a pivot high in the box, one shot per turn rather than an
idle loop. The angles are small (±1.8° at most) because the piece is wide — a couple of
degrees already throws its far corners a long way. In the run it is 160% of its card box
and hangs a little below its centre, about as low as it can go: wide enough to read,
narrow enough to keep its corners clear of the run's clipped top edge while it swings, and
low enough that the fully hung drawer reaches just past the bottom of the box — what is
left between there and the title is all the room it has, since the title row is shared
alignment and cannot move. The whole artwork (all three layers) also tilts,
`--glide` — a function of the orbit, not of the clock, so it only turns while the page is scrolling. It is spread
over the panel's *whole journey* rather than repeating every turn: the world angle is
unwrapped (`spin` climbs past 360°), every panel makes its one frontal pass at worldDeg 360°
(the angle/turns coupling in `panels.ts`), and the swing runs ±240° — half a full spin —
either side of it. So the piece leans one way the entire time it is coming up, turns **once**,
60° past facing us, and swings back for the rest; each leg is smoothstepped, so that single
reversal eases rather than snaps. A swing that repeated every orbit instead would reverse two
or three times while the panel is on screen, which reads as ticking. Amplitude ±4.5°. That is
why the layers sit in their own `.card__art` box: the card's own transform is the spiral
billboard.

**The DSOTM twitch** (`PanelCard.astro`, `panel.twitch`). On hover (touch: always, on a
9.5s `twitch-touch` loop with the pauses doubled) the artwork is swapped for `.card__twitch`, a background strip of its 8
mirror/rotation copies with the untouched one first, and a `steps(1)` keyframe loop drives a
registered `--twitch-frame` integer through short bursts on a 5s loop, 0.3–1.9s apart (plus ±3px jumps) — a
TV losing its signal. Each copy is warped at build time (a per-axis power curve, edges pinned)
so the point the shapes converge on stays put. The strip sits at opacity 0 at rest so it is
already loaded by the first hover.

**Card placement & billboarding** (`PanelCard.astro`). Each card's transform is
`rotateY(angle) translateZ(radius) translateY(drop) rotateY(−(spin+angle))`: the first
three place it on the spiral (inside the spinning group), the final counter-rotation
cancels the *total* world rotation so the card always faces the viewer. Every panel is a
cut-out with no frame; it sets `--card-w/--card-h` inline from its `width` and its artwork's
proportions, so the same billboard transform drives a box of any shape.

**The occlusion sandwich** (`Scene.astro`). Three sibling `.scene` layers — cards
behind / ladder / cards in front — each with its **own** `perspective`, i.e. its own
flattened 3D context. Planes in separate contexts can never slice through each other
(which real shared-context 3D would do, ugly). `sortLayers()` in `showcase.ts` moves
each card DOM node between the back/front groups as it orbits, so cards still *read* as
going around the ladder. The cut-off (`isFrontOfLadder`, `panels.ts`) is **not** the
`z = 0` crossing but `cos(spin + angle) ≥ radius / perspective`: under perspective a
card's apparent x is `P·r·sin t / (P − r·cos t)`, which turns around ~17° later than
z = 0 does. Swapping at z = 0 pops a card in front of the ladder while it is still
visibly travelling outward — it reads as cutting straight through the ladder. Swapping
at the turning point, a card stays behind for its whole outward swing and returns to the
front only once it is genuinely on its way back.
The `.scene` layers are `pointer-events: none`; clicks land on each card's own `<a>`
button.

**The ladder's thickness** (`Ladder3D.astro`). A single spinning plane would vanish
edge-on, so the ladder is three planes, each rendering one `part` of the shared SVG
(full viewBox each, so at rest they stack back into the exact flat drawing —
pixel-identical to the flight clone). The rung plane spins with the group (rungs
foreshorten naturally); each rail is counter-rotated (`rotateY(−spin)`, pivoted via
`transform-origin` on the centre of its drawn strip) so it always faces the viewer:
the rails still converge as the ladder turns (their pivot lines orbit the axis) and
with perspective distance, but keep their drawn width. Centre pivots keep the rung
junctions covered in every phase (the strip extends equally both sides of the pivot)
and make the rails converge exactly onto each other edge-on. There, a seamless flat
silhouette of each rail (`rail-*-flat` parts) fades in over the isometric faces
(opacity `sin⁴(--spin)`, 0 at rest) so the side reads as one solid white face instead
of a striped double edge. Tiny ±0.5px `translateZ` biases reproduce the flat paint
order (rungs over left rail, right rail over rungs) without coplanar z-fighting.
`--ladder3d-w` is derived from the height so the box matches the viewBox ratio
exactly — the rail pivot origins are plain viewBox percentages.

**Rendering gotchas encoded here:** an `<svg>` directly inside `preserve-3d` fails to
rasterize in Chrome — hence the flat wrapper div in `Ladder3D.astro`; and
`overflow: hidden` + `perspective` on the same node breaks 3D in Safari — hence
`.scene-clip` (clip) separate from `.scene` (perspective).

**Entrance intro** (`playIntro`). When arriving via the entry transition, the card
groups start one "scroll slot" back (−240° spin, +700px `--rise`) and ease to rest
over 2.4s — the first panel enters exactly like panels do on scroll. The ladder is left
alone; it just landed via the flight. Two guards keep it clean: an inline pre-paint
script in `Scene.astro` (re-run on SPA swaps via `data-astro-rerun`) parks the spirals
in the start pose *before first paint*, so the first card never flashes at rest; and
scroll is locked for the duration (`stopLenis` + the ScrollTrigger update ignored via
an `introPlaying` flag), with any leaked scroll (scrollbar/keyboard) reset to 0 on
completion before control is handed back.

**Scroll memory.** Leaving the showcase stores `window.scrollY` in `sessionStorage`
(`decorosa:showcase-scroll`, written on `astro:before-swap` and `pagehide`, only while
the showcase is the live page). Coming back — link, back button or reload — the scene
fades in while gliding down to that height, so the spiral turns back into place.
`showcase-return.ts` (global, since the page script may not be loaded yet) sets the start
pose on `astro:after-swap`: `html.is-returning` hides `[data-driver]` and the page is
scrolled (instantly — `html` is `scroll-behavior: smooth`) half a viewport above the
stored height. It has to be then, inside the view transition's update: by
`astro:page-load` the new page is already captured and on screen. `restoreScroll()` then
syncs Lenis to that pose (`jumpTo`, before the ScrollTrigger is created, so the first
spin/panel sort match), and a frame later drops the class (0.9 s opacity fade,
`global.css`) and `glideTo`s the stored height (Lenis, input locked, ease-out, 1.3 s). Arriving from the landing is the exception: the intro replays,
so the stored offset is dropped and the page starts at the top.

## Sideways sections — `hscroll.ts`

The three horizontal sections are plain overflow-x containers, not panels: `hscroll.ts`
holds the parts they share and each page's controller supplies the rest. All three are
lifecycle-safe (listeners collected in a `cleanup` array, dropped on `astro:before-swap`)
and Lenis is not involved — these pages don't scroll vertically at all.

- `wheelToScroll` — every wheel event is consumed and its dominant delta (`deltaY`
  or trackpad `deltaX`) added to `scrollLeft` (on the downward artifact
  pages, `deltaY` to `scrollTop`). Not left native: once a gesture's first
  event is cancelled, the browser won't scroll natively for the rest of it.
- `onScrollFrame` — scroll + resize coalesced to one callback per animation frame.
- `writeCentreProximity` — writes `--near` (1 at the viewport's centre along the axis,
  0 half a viewport away) so CSS decides what "closer" looks like. All rects are measured before
  any style is written, and unchanged values are skipped, so a still section costs nothing.
- `applyDepthParallax` — every `[data-depth]` layer gets
  `translateX(scrollLeft × (1 − depth))` (`translateY`/`scrollTop` on the `y` axis): depth 1 moves with the content (reads as fixed
  to the world), depth ≈ 0 stays with the viewport.

**Scroll hint** (`ScrollHint.astro`, bio, works, showcase, detail pages). The landing's
triangles (`HintTriangles`) pointing the way the page runs, bottom-right with their caption
above on bio and works (`scrollHint`, pointing right) and on the showcase
(`showcase.descend`, pointing down). One play is pure CSS (0.9s delay, held back by
`html.is-loading`): the caption fades in (`scroll-hint-label`, 4.2s), the triangles play their
three rounds from 0.6s into it, the caption fades out. It loops: on the caption's
`animationend` a timer restarts the play 3s later (`.is-reset` = one frame of
`animation: none`; the restart's pause is 3s minus `--delay`). Once
the visitor has scrolled `scroller` (selector, or `window`) by `REACH` (3/4) of the screen
along its axis, counted from where they first took it (wheel / touchmove / scroll keys —
programmatic scrolls before that don't count), it fades out for good (`.is-done`) and
`.scroll-label` fades in, a grey pill "↔ caption" at the bottom-right corner
in the LangToggle/BackLink look; the scroller's key goes in localStorage
`decorosa:hint-scrolled`, so later visits, in later sessions too, show only the pill. Reduced
motion: all of it still, left on show until that scroll. Detail pages pass no `label`: the
triangles alone, smaller, tucked into the bottom-left corner, pointing right — down on
portrait — unless `down` / `across` fix it (`data-points`) — plus `tone` / `portraitTone`
(light on dark worlds, and on the stories listed in
`darkCorner` in ArtifactPage, whose opening screen is dark in that corner) and `once`: a
module-level flag keeps it on the first detail page of the visit only — later ones drop
it on `astro:after-swap`, before it paints. The showcase passes `showcase` (placed in
`Scene.astro`'s sticky clip): `--delay` 2.4s, past the entrance spin, and no loop: one play per
visit to the showcase, until the same 3/4-screen scroll (`scroller="window"`) retires it
for good; no pill. On phones it stands above the next panel, which peeks in at the bottom.
The `once` flag is in-memory only; a full reload starts over.

**Bio timeline** (`bio.ts`, `BioPage.astro`). A ruler of spray-can strokes, one group per
event with the event's own (taller) stroke dead centre of its slot; the track's
lead-out is `50vw − (last slot)/2` so the scroll ends with the last event dead centre,
while the lead-in is half of the same figure (`25vw − (first slot)/4`) — the page opens
with the first event left of centre so the following events peek in from the right and
signal the scroll direction. The page uses black, white and greys only, apart from the
pictures (the focus ring too: `--accent` is black there). Each card shows its picture whole,
in the picture's own proportions, and all cards have about the same area (`--side`², the
width being `--side × √(w/h)`), so standing and lying ones balance. A slot is its card at
full swell (×1.19) plus some empty ruler (`--air`), so neighbours never touch. A seeded RNG
in the frontmatter gives the irregularity — the air (years sit at uneven distances, tick
count follows so density stays even), a few percent of card size, and the per-tick jitter
(height, tilt) — so the irregularity is
identical on server and client and stable across builds. The spray look is one SVG filter
(`#spray`) applied to each ruler group: a slow displacement bends the strokes off-straight,
a blur is the overspray, a fast displacement the paint dust, and an alpha ramp gives back
the body the blur cost. `--near` swells each photo
as it crosses the middle. The photo is always on show; its label (title + description) is
a dark tab tucked behind it (`z-index: -2` in the card's stacking context, under the
comic's plates) that slides out of its right edge, bottom-aligned; under 40rem it rises
above the card instead (on short phones the ruler stands lower, to make room). `--hover` drives it (plus a
little extra swell): set by `:hover` only under `(hover: hover)` — a tap would stick it
on — and by `:focus-visible`. On touch (`hover: none`) `markCentreEvent` in `bio.ts` puts
`data-active` on the event nearest the centre (within 35% of the viewport width, a 24px
handover margin so a scroll stopping between two events never flickers), which sets
`--hover` too; it runs even under reduced motion, since the label is content. The label
is `pointer-events: none` and its slot is lifted (`z-index`) while it shows. A
multi-page event (the comic) shows as a pile: two grey plates behind the top page,
fanned a little further apart on hover. An event with `popOut` (the film of 1994, the comic, Portugal) also pops its
other photos or video out on hover or keyboard focus, on desktops only (`(hover: hover)` and 60rem):
`.bio-pop`, a sibling behind the card, holds them in a column as tall as the viewport allows
(`popOf` in the frontmatter works its width out from the photos' proportions, in `svh`), each
one waiting behind the cover (translate/scale/rotate) and flying to its place one after the
other, last out first back in. It stands left of the card, or past the label when
`pickPopSide` in `bio.ts` finds no room there (`data-flip`). Portugal's column stands in the
middle of the viewport's height; the comic's (`low`: pages 2–5, page 1 being the cover) starts just under the logo, and
the comic has extra empty ruler around it (`room`, same desktop condition) so that its column
clears the neighbours' cards on either side. The column is
`pointer-events: none` like the label, and simply appears under reduced motion. 1994's film
(`above`, a single item) stands higher than the neighbours' cards instead, as tall as the room
between them and the logo, so it needs no `room`. `playWhileOut` in `bio.ts` plays a popped-out
video, muted and looping, only while it is out (`preload="none"`, so nothing but its poster
loads before); under reduced motion it stays on the poster. Each card is a button that opens its
event's `<dialog>` as a panel over nearly the whole viewport (96vw × 94svh): close row,
artwork row, caption. A video has controls there and pauses when the panel closes; it stands
beside the cover at about its own size, or under it on phones, where the row would hide it. The panel's layout hangs off `.bio-zoom[open]`, never the dialog
itself — a plain `display: grid` there outranks the UA's `dialog:not([open])` rule and
leaves every panel sitting open on the page. The artwork row is a flex row taking every pixel left over — each
page whole and as tall as the panel allows, the set scrolling sideways (`justify-content:
safe center`, so centring never pushes the first page out of reach) with the shared
`wheelToScroll` on it. The dialogs sit outside the timeline's scroller, so its own
wheel handler never fires under an open one; `bio.ts` opens them by delegation and closes
on the close button, on Escape, or on a click that lands outside the dialog's own box (the
backdrop reports the dialog itself as its target).

**Works run** (`works.ts`, `WorksPage.astro`). A finite strip: the artifact cards, then
the `EndCard` that leads back to the showcase. The track
carries half a viewport of padding at each end, so the first and the last card can each
be brought to the centre — no JS start offset, `scrollLeft: 0` already opens on the first
card dead centre. `--near` swells the card crossing the centre — every title sits in a
fixed two-line box (a long label overflows it instead of growing the card), so all the
cards keep the same height and stay aligned as they scale. On click the clicked
card's media is stamped with `view-transition-name: artifact-hero`; the artifact page's
hero carries the same name in CSS, so Astro's View Transition morphs the card into the
page. Coming back (menu or browser back) from a detail page, the run opens centred on that card instead: `came-from.ts` records the path
each SPA swap leaves, and `works.ts` matches it against the `href` of the cards marked
`data-return` (every artifact card; not the
back-to-showcase card, so arriving from the showcase still starts at the first card).

**Status stars** (`StatusBadge.astro` in `ArtifactCard.astro`). On `available` pieces:
the wordmark's `starburst.png` as a mask over yellow, spinning like the logo's (20s linear) at
the drawn piece's bottom-left corner (`--badge-x/-y`), outside the media so it never rides the
hero morph. Its label lies across it, always visible and left out of the spin. Hover on the star (or
keyboard focus on the card) swells both. Reduced motion: no spin.
On `commissioned` pieces the same star is black with a white label, and passing: `works.ts`
fades and shrinks it (`.is-gone`; reduced motion: only the fade) once it has been 90% in view
for `PASSING_LIFE` (4s) without a break. Scrolled away sooner, it starts over on return; once
gone it stays gone until the page is opened again.

**Works click hints** (`ClickHint.astro` in `ArtifactCard.astro`, + `placeHint` in `works.ts`).
The showcase's click hint, smaller, with the same play. It points at the drawn
piece's top-left corner (computed at build time from the `meet` layout or the tiger's, set
as `--hint-spot-*` in `--artifact-w` units). It sits in the card, outside the media, so it
never rides the hero morph. A card plays it once per page visit, while an IntersectionObserver
sees it 90% in view, once the row has been still for `HINT_SETTLE` (350ms, the swell has
caught up) — never mid-scroll, where the placement would be measured for a spot the card is
leaving; `.is-hint-gone` follows
`HINT_LIFE` (3s) later. Never over the piece. Poses, first
that fits (triangles and caption measured, 8px inside the screen, and 8px below the run's
clipping top edge at the card's full ×1.2 swell, since the card may be scrolled to the centre
while the hint is up): `data-hint-pose="tl"`, from the upper left, all of it left of the piece;
`"under"`, the same with the caption under the tip, narrower (phones);
both slide down the piece's left side to clear the top edge (`--hint-nudge-y`).
`"top"`, straight down onto the corner, all above the piece (the tiger on a phone), slid right along
its top edge to stay on screen (`--hint-nudge-x`). If none fits, it waits: the card is
retried each time the row settles. The first click on any
artifact card sets localStorage `decorosa:hint-work-opened`: no more hints, later visits too.

**Live pieces** (`ArtifactPiece.astro`, `motion.ts`, `pieces.ts`). Every artifact but the
tiger is drawn as an SVG whose viewBox is its cut-out's pixel grid: the cut-out, then the
layers `scripts/build-artifact-motion.py` cut from it, each back exactly where it came
from, so at rest the piece is the photo. All of it is in viewBox units, so `sized.ts` can
swap every picture for the copy the drawn size needs (cut-out and layers together) without
moving anything. A moving *part* always has a *patch* under it — flat
sampled colour (wall, board, eye-white) — which is what shows in the sliver it uncovers;
patches stop short of a part's joint, so the wedge a rotation opens there shows the
original instead. Like the tiger, one switch drives it: `.is-live`, which `pieces.ts` sets on hover (or focus
on the card) with a pointer, and on touch — no hover there — cycles by itself while the
piece is on screen (`IntersectionObserver`): live 3.6s (the veins' erase + draw, the
longest one-shot), rest 1.75s. One-shots replay on each turn, held
poses open and fold. Per piece:

- *Attacchini* — the three fowl heads `peck` (two dips about the neck base, `--tilt` per
  head, staggered by `--d`); the bowler `hop`s off the cornice, spins, lands with a
  squash. Nothing is behind the hat, so its shape is masked out of the base (`hat-cut`)
  rather than patched. The photo only shows the brim down to the cornice's edge, so the
  script fits an ellipse to the brim's two tips and paints in its front half; the hat is
  drawn *under* the base, so that half stays behind the cornice until it lifts. The cornice's top edge, lost in
  the hat's shadow, is the one patch (`cornice`, under the hat). The run's `padding-block` leaves the hop room under the clipped top.
- *Leaf table* — `draw`: the ink layer is masked by its time map (grey = when the stroke
  is reached, travelling along the veins left to right from the top's left tip) through a `feComponentTransfer`
  that `pieces.ts` drives, a soft front 1/14 of the drawing wide: first the slope is
  flipped and the front sweeps the ink away (1.2s), then it sweeps again the same way and
  draws it back (2.4s). At rest the intercept is past the end, so all the ink shows. The clean top runs right up to
  the cut-out's silhouette on its far sides and to the dark rim on the near one, so no
  vein stub is left in the base.
- *Giungla* — the three boards are `crop`s of the cut-out (no base) that `fan` apart and
  hold while live; riding on them: the panther's irises (`eye`), the blue tiger's
  `snap` (a fur-blue lid in the mouth's shape, scaled about its lip line), the red tiger's
  `blink`, and the leopard's tail in two bones (`swish-tip` nested in `swish-run`). In
  the run (`ArtifactPiece`'s `loop` prop, set by the card) the blink (two in 1.6s) and the
  tail (one 2.5s swish) loop on their own, hover or not, each with a 2.5s rest — periods
  of 4.1s and 5s, so they never keep time. On the detail page they are one-shots per  turn, quicker (same keyframes, shorter duration).
- *Drago* — the finials' irises (`eye`) slide between a socket patch and a frame layer
  (the box minus the eye-white), so they go *behind* the lids; `pieces.ts` turns every eye
  towards the pointer, up to its `travel`, and on touch screens CSS glances them about
  instead. While live the whole piece `shake`s like the tiger and flames lick off its
  sides (`Flames.astro`, drawn, not cut from the photo): curvy tongues, a yellow core in a
  root-to-tip gradient, edges ragged by a still turbulence displacement. Every turn
  `pieces.ts` re-rolls them, each edge on its own (so the sides never mirror): `per` (4–6,
  random each turn) flames per edge, evenly spread from end to end of the edge just inside the door's red
  frame, each nudged by up to ⅓ of the spacing, each with a random height (160–230px) and
  width (×0.8–1.25), curl side, `--tilt`, pace (`--t` 0.62–0.74s) and
  start (`--d` 0–0.06s). Each `flame` flares up and drifts along one smooth arc — out by
  `--dx` (to the edge's `to`, interpolated at its root) barely slowing (`flame-out`), up by
  `--dy` from the start and ever more steeply (`flame-rise`), both quadratic in time —
  sways and fades; the last is gone by 0.8s. Shake and flames run on `.is-burning`, which
  `pieces.ts` sets for those 0.8s when a turn starts, so hovering out doesn't cut them short
  and hovering back in before they end doesn't restart them.
- *Llorona* — each drawer is a `crop` that `pull`s (scale 1.07 + drop shadow, 50ms apart,
  held while live) — plain crops of the cut-out, no layers from the script.
- *Le jeu de vivre* — the painted eye follows the pointer.
- *Toucans* — the right bird's head and beak `poke` twice about the neck; the door's
  keyhole plates are inpainted off the moving part and laid back on top, so they stay put.
- *Ricami* — `sway`: the drawing's thread (a `thread` layer under `still`, the rest of the
  drawing, cut where the spool and the needle's eye hold it) goes through two chained
  `feDisplacementMap`s, each fed a precomputed map (`sway-a`: a bow from spool to eye and
  the loose end lifting; `sway-b`: an S-bend and the end curling — zero at the held points,
  so the cuts never show; built 40px past the cut-out's sides and foot, and the filter
  spans them — the `sway` box — so the thread swings out of it uncut). `pieces.ts` plays each map's `scale` on its own sines (1.4s +
  0.56s, 1.9s), always while on screen, eased from 16 to 34 while live.

All of it sits inside `prefers-reduced-motion: no-preference` (and `pieces.ts` bails out).

**Artifact pages** (`artifact.ts`, `ArtifactPage.astro`, `stories/*`, `worlds/*`). One
sideways track: the artifact's story (or its world), then `NextWork`; a fixed orange bar
along the bottom shows how far along it is (`--progress`). On portrait screens
(`PORTRAIT` = `(orientation: portrait)`, same query in the components' CSS) the track is a
column scrolled top-to-bottom (touch natively, the wheel through `wheelToScroll`) — so is a collection's page (`data-down`) on every
screen, its `NextWork` and scroll hint laid out as on portrait: slices go full-width,
`--pan` motions run on the other axis, worlds are
`220svh` tall with re-placed focals. (Downward pages must not nest an `overflow: hidden`
wrapper as tall as the page: use `clip`, or it may catch trackpad gestures.) The exception is
Supportiamo (`across` in `ArtifactPage`, `data-across`): sideways on portrait too, `NextWork`
to the right of the room and the hint pointing right. There sideways swipes are native
(`touch-action: pan-x`) and up-and-down ones scroll it sideways as well (`dragToScroll`, with
a glide on release); either fills `NextWork`'s bar past the end. `artifact.ts` picks the axis at init and re-inits
when the orientation flips; every measure below follows it. It writes, per frame:

- `--pan` on every `[data-pan]` slice: −1..1 as it crosses the screen (1 entering right /
  bottom, 0 centred). Slices read it locally — two full-bleed shots sliding past each other vertically (sideways on portrait), the
  stripe backdrop drifting, an image moving inside its window. Bounded, unlike
  `applyDepthParallax`, whose offset grows with `scrollLeft` (still used by the worlds:
  300vw, `overflow: hidden` so translated layers can't extend the scroll range).

`[data-play]` videos play only while a quarter of them is on screen (controls instead,
under reduced motion); videos swapped in by the ClientRouter (DOMParser-built,
source selection failed) get `load()` first.
TigreStory's other moves are CSS only: the info panel's wave draws itself (dash offset).
The tiger chest on the scene's desk is the live `TigerPiece` and the page's view-
transition hero.
`[data-lamp]` (LloronaStory): a fixed screen-sized layer, a broad warm glow painted at
`--lamp-x/--lamp-y` that leaves all but the far corners clear (they dim a little) (registered `@property`s — `@property` is global, so never reuse a name another page registers differently). Not a huge disc slid about by `translate`: Chrome
rasterizes only part of a layer that big, and the rest drops out as a hard-edged band.
With a hover pointer it trails the pointer (eased 0.09/frame, `.is-aimed`, picking up from
wherever the sway left it); otherwise a CSS sway of the two properties (26s, a taller one
on portrait) carries it, and a stepped opacity flicker breathes it either way. Static
under reduced motion.
LloronaStory's other moves: the roll-top's closed shot is clipped to the shutter's box
and slid up into it with `--open`, so its lower edge — handles and all — rises like the
real shutter, stopping just over the open shot's own handle bar so the handles seen first
are the ones that come down (from its own `--pan`, which leaves its two shots unpanned so they stay registered; it fills a full-height shaft: still shut until the slice is well
inside the screen, `--pan` 0.6, so the change is seen; rolled up just past the middle); niche photos drift behind their openings on `--pan` (not the snake nook,
shown whole, nor the cut-out desk on red, which is still); the text panels' gilt stars
turn slowly. Drops (`LloronaDrip.astro`, behind the text panels) trickle down a seeded
wandering curve — short steps down, a sideways drift carried step to step, kicked now and
then into a skid, reined back when it strays — drawn as one Catmull-Rom path and animated
in SMIL so it scales with the SVG: `animateMotion` plus a dash-offset wet streak share one
`keyTimes` (linear). Each stretch's time is length / speed, speed rising with steepness
times a random swell carried over from the stretch before, so the pace keeps changing; on
some stretches the drop catches and crawls (0.15–0.3× speed) — it slows, never stops. It runs 60% of the cycle,
then the streak dries. It also dries as it goes: its stroke is a vertical gradient whose 12 stops (placed where the drop is at even steps of its run) each fade out over 0.8×run from when the drop passes them — on landing the top fifth is gone, the rest lighter the older it is. Past the opening scene they run only in `.seam` lanes, mid-way across a wall slice's right padding (portrait: its right margin, plus a second lane in the left margin; none beside a full-width shaft), never over a niche: sized by the `--drip-u` unit (1.25svh, portrait 0.6svh), wander squeezed by `sway`, cycle slowed by `pace` (2.2×). The drop is a round head (r 0.5, all drop/streak thicknesses ×`SIZE` 1.5) with a tail made of the path itself: six dashes of it, shorter as they widen up to the head's width, sliding just behind it in step, so the taper bends with each veer; head and dashes are painted solid in one group faded as a whole (0.8, `--celadon`, the desk's paint), so they read as one teardrop, with a glint on the head (`rotate="auto"`). Each drop renders twice, one SVG per orientation: on portrait the same run with head, tail and streak `PHONE` (2.2×) as big; `only="portrait"` adds phone-only drops (the left-margin lanes). The opening scene's four drops are `flat`: drawn once, the same as on desktop. The live `ArtifactPiece` stands on the floor as the hero, placed from its rear feet
(y 951 of 1200) so they land just below the wall's foot at any width.

DragoStory's moves. *The body* (`drago.ts`): a fixed canvas (`z-index` 0 inside `.drago`'s
`isolation`, so over the wall, under every slice, and covered by `NextWork`) draws only the
stretch on screen: 6px slices of a procedural sprite (the door's teeth, orange and yellow
trim, the blue scales), each turned to a sine curve along the page's axis and run on enough
to close the gap on the outside of a bend. It starts dead behind the hero (the swing
smoothstepped in) and ends out of sight behind the last slice (`[data-body-end]`); time and scroll both push the wave. Under
reduced motion it is drawn still. *Lanterns* (`DragoEave.astro`, same loop): damped
pendulums written to `--sway`, kicked by the scroll's speed and by a pointer passing over,
with a slight breeze; halos breathe in stepped opacity. *LED rope*: three bulb layers
lit in turn (0.72s, stepped opacity, so compositor only). *Neon title*: per-letter stepped
flicker, the letters picked by `(word length + index) % 9` stutter. On `--pan`: the
*wipe* clips the painted shot over the brown one behind a bright line (done just past the
middle); the *lazy Susan* turns ±150° (on portrait ±40°, a hint; it can also be dragged, see below).
*Spinning the Susan* (`spinSusan` in `drago.ts`, both orientations,
finger or mouse): `touch-action: none` on the round table, so a touch that starts on it never scrolls; the
pointer's angle about the centre adds to `--spin` either way round, and letting go glides on
(exponential decay, 900ms; none if the finger had rested 80ms).

AttacchiniStory's moves, CSS only on `--pan` (each lens its own `[data-pan]`): a lens's crop
scales up to its `--z` about its centre as it reaches the middle of the screen and stays
there (gently, 1.2–1.25x: the photo is small); the frieze slides a little sideways in its
pill. Under reduced motion `--pan` is never written: lenses show zoomed.

InvernoStory's leaves (`leaves.ts`): a fixed canvas (`z-index` 3, over the room) of
sage-and-ink leaf sprites (three shapes, face and paler back) living in page coordinates,
blown left to right by a gusty wind (two slow sines beating, ~0.16 screen widths/s). Each
flutters, sinks a little, turns and flips (the flip squashes it across, past edge-on it
shows its back); scrolling passes them by but also stirs them along the page's axis
(`STIR`). One leaving the screen comes back in from the left. Count scales with screen
area (10–34). Nothing under reduced motion. The table's own vein-drawing move is the
piece's, as on its card.

InvernoStory's clock (`clock.ts`): SVG hands over the collage, in its px, set once a second to
the time in Europe/Rome (`Intl`), whatever the visitor's zone; a plain step, so reduced motion
keeps it. The drawn dial is slanted, so each hand's angle and length go through `DIAL`, a
homography fitted to the numerals. Hidden until first set; stopped while the tab is hidden and
on `astro:before-swap`, set again on `visibilitychange` and `astro:after-swap`.

RicamiStory's moves: each work (`[data-pan]`) slides in from its side, tilted,
until a fifth of the way up the screen (`--enter`, from `--pan`), and drifts along the axis
by `--pan` × its size's `--drift` — the big ones ahead of the scroll, the small behind it
(×0.6 on portrait). Behind them the photo of the threads (`.ground img`, fixed, taller than the
screen) travels slowly up by the `--pan` of `.ground`, a box as tall as the story: its top shows
at the opening, its foot by the next work. The running stitch (`ricami.ts`): one Catmull-Rom path
from the opening needle's tip (over its cloth) through every work's centre (under them) and off the page's foot,
rebuilt on resize, drawn twice (a wider dark stroke under it is its outline); its dashes are written out one by one down to 62% of the screen, then a gap (cheaper to
paint than a mask), and a small needle, turned to the curve, leads it (50px plus a sixth of the opening's drawn one: about 63px on a phone, 74px on a laptop); the thread, its stitches and its outline are sized by that needle (`--needle`), by the same rule on every screen. Under reduced motion `--pan` is never written (all in
place, the photo still at its middle) and the stitch is shown whole, needle-less. The quote's water
letters (`RicamiQuote`) are plain paths, each bobbing and leaning by a CSS transform a beat after
the one before (`ripple`), so a slow wave runs through the words; skipped off screen
(`content-visibility`), still under reduced motion.

DivanoStory: its branch is still; only the photo fruits drift inside their mask, on `--pan`.

SupportiamoStory's moves, CSS only. *The TV's light* (`tv`, 13s loop, on for ~5s): one
opacity animation shared by an SVG (the lit screen, and the beam, widening to the right and
fading out along the wall) and `.sofa--lit`, a faint yellow wash masked to the sofa's shape and multiplied, so its ink stays
black; off under reduced motion. The piece itself is still: no `motion.ts` entry.

BeccoStory's plants, CSS only on `--pan`: each of the eight (`.plant`, a `[data-pan]` box
where it stands) holds a drawing that crosses the screen at `--depth` × the page's speed
(1.05 far to 1.25 near; never under 1, which reads as moving backwards) and is exactly in place at mid-screen. The box is padded along the
axis (`--pad`) so `--pan`, which stops at ±1, doesn't freeze while the drawing still shows.
On portrait the rise is capped (`--rise`) so a root never clears the picture hiding it.
They sway ±1.2° on their roots (`--root`, from `becco-plants.json`); the film's
liana only sways, and the toucan is still on its picture. Under reduced motion all stand still, in place.

VestitiStory's clothes line (`vestiti.ts`): everything on the twine (`[data-swing]` — the
jacket's hanger, each print on its own) is a damped pendulum about where it meets the twine
(`transform-origin`), written as `--swing` (deg, ±10). A change in the scroll's speed
(smoothed, wheel steps are jumpy) jolts the line and what hangs lags behind it; each has
its own pace (~1.3s a swing, ±15%) and settles in a few swings. On portrait the jolt is a
bounce across the line, so every other one swings the other way. The loop runs only while
something moves. The running stitch along the page's foot (`[data-sew]`: a single element,
so it has no joints; on portrait one under the words and one at the end) is sewn as it
comes in: `--sew` (0..1, never unpicked) puts the stitch's end at 85% of the screen (on
portrait over a third of a screen's height), and a needle rides that end while it advances
(`--sewing`). Prints with a second photo (`[data-turn]`) cross-fade to it on hover, or
toggle on tap where there is no hover; the label's two dots follow. Under reduced motion
nothing swings and the stitches are sewn already.

JeuStory: only the snake moves, CSS on `--pan`, no script: its body is a dash moved along a
wave (`stroke-dashoffset`), its head on the same path by `offset-path`. On portrait
`--head` and `--goes` keep its head on the screen until the chequers have scrolled off. It lies
still under reduced motion (`--rest`).

`NextWork`: on click its cut-out takes the `artifact-hero` name (the page's own
`[data-page-hero]` drops it), so it morphs into the next page's hero. Scrolling on past
the end also goes there: wheel delta past the end fills `--pull` (1400px to fill, drains
back when let go), ignored for 450ms after the end is reached so the momentum that got
there doesn't count. On touch screens a finger dragged on past the end fills it instead
(180px of travel, measured from where the drag reached the end; drains on lift).

## Site menu — `SiteMenu.astro` + `menu.ts`

CSS only: the dialog fades (0.25s) while its panel settles down 0.75rem. `@starting-style`
plays it on opening, `transition: display/overlay allow-discrete` keeps it on screen while it
closes; browsers without them just show and hide it. `menu.ts` locks the page's scroll while
it is open. On hover the phone's starburst turns a little and an entry fills with its brand
colour (the current section stays filled).

## Dark-side accordion — `DarkSidePage.astro`

Three `<details>` sharing one `name`, which is what makes them mutually exclusive. The
glide is CSS only — `::details-content` animates `block-size` from `0` to
`auto` (unlocked by `interpolate-size: allow-keywords` on the wrapper) with
`content-visibility` in `transition-behavior: allow-discrete`. Browsers without
`::details-content` simply snap open, which is the correct fallback. The summary marker is
a hairline cross whose vertical stroke collapses (`background-size` → `0`) as the panel
opens. `accordion.ts` only holds the clicked heading in place while a taller panel above it
closes, for Safari, which has no scroll anchoring.

Commissioni's options grey out through `:has(:checked)`; `contacts.ts` keeps a single tick.
The "new life" line, to the right of the first two and halfway between them, moves level with
the one ticked (`translate` ±25% of its box, two equal rows tall; no glide under reduced motion).

The backdrop (gradient + mirrorball + animal) is a `position: fixed` layer, so it holds
still while the column scrolls over it.

Rows of the "Prodotti disponibili" list don't fade their wash in, they *open it from the
middle*: a `::before` with feathered gradient ends goes `scale: 0 1` → `1 1` about its own
centre over 2.5s — far slower than the usual hover, because the spread is the whole
gesture. Text and miniature are untouched; the row still nudges 0.3rem right.

## Contacts micro-motion — `ContactsPage.astro`, `MailForm.astro`

No script. The fields carry `placeholder=" "`, so `:placeholder-shown` (plus
`:focus`) tells CSS whether the floating label sits on the baseline or has ridden up into
its uppercase micro-label position. Focus is drawn by a red rule (yellow on the dark side) scaled from `0 1` to
`1 1` (`transform-origin: left`) over the field's resting hairline — which is why the
inputs turn the global focus outline off. The Email / Instagram values underline
themselves the same way, animating a `background-size` from `0` to `100%`, and the submit
pill grows its arrow out of zero width so its box never changes size (same trick as the
dark-side call to action).

---
*Keep this file and ARCHITECTURE.md up to date with every significant change.*
