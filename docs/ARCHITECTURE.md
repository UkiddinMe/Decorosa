# DECOROSA — Architecture

Scenographic portfolio site: a collage-wordmark landing, a "ladder into a hole" entry
that opens a 3D spiral showcase whose three panels are doorways into the three sections
of the site — **I AM** (horizontal bio timeline), **MY** (a finite lateral run of
artifacts, each opening a sideways detail page (vertical on portrait screens) — a story of full-height slices, or for
now a placeholder parallax "world" — closed by two cards that leave the section) and **DARK SIDE OF THE MOOD** (a text page scrolling over a
fixed disco backdrop, its copy folded into an accordion). Static site, bilingual IT/EN.

> Animations have their own document: **[ANIMATIONS.md](./ANIMATIONS.md)**.

## Stack

| Piece | Role |
|---|---|
| [Astro 5](https://astro.build) | Static site generator; `<ClientRouter />` gives SPA-style View Transitions between pages |
| [GSAP](https://gsap.com) + ScrollTrigger | Scroll-driven showcase spiral, entry transition timeline |
| [Lenis](https://lenis.darkroom.engineering) | Smooth (inertial) scrolling, wired into GSAP's ticker |
| CSS 3D transforms | The spiral itself — no WebGL |
| sharp (dev only) | `npm run slice-logo` bootstrap tool, `npm run build-og` social card |

## Directory map

```
src/
  pages/                  Route files — thin wrappers that only pick the locale
    index.astro           /            (IT landing)
    showcase.astro        /showcase
    contatti.astro        /contatti
    privacy.astro         /privacy              (privacy notice, linked under the contact form)
    bio.astro             /bio                  ("I AM")
    dark-side.astro       /dark-side            ("DARK SIDE OF THE MOOD")
    opere/index.astro     /opere                ("MY" — the artifact run)
    opere/[id].astro      /opere/<id>           (one artifact detail page each)
    en/                   EN twins: /en, /en/showcase, /en/contact, /en/bio,
                          /en/dark-side, /en/works, /en/works/<id>,
                          /en/privacy
  components/
    pages/                Shared per-page components (all real page markup/CSS lives here)
      LandingPage.astro   ShowcasePage.astro
      ContactsPage.astro  Editorial two-column spread, split by a hairline: address
                          column (title, italic standfirst, Email + Instagram rows whose
                          rule sweeps in on hover) and the mail form (MailForm)
      PrivacyPage.astro   The privacy notice: one narrow column of titled sections
                          (`privacy` in i18n), back link to the contacts page
      BioPage.astro       WorksPage.astro      ArtifactPage.astro
      DarkSidePage.astro  Title + an italic standfirst, both centred on one axis,
                          over a fixed backdrop layer (a dark room: deep
                          navy-to-black, a corner vignette, one dim blurred shaft on the
                          right; the text glows softly as the brightest thing), then a native
                          <details name> accordion: Commissioni and Collaborazioni —
                          text plus a MailForm each, Commissioni with three options to
                          pick from — and Prodotti disponibili, a list of every artifact
                          as miniature cut-out + title (hover spreads the row's wash from its centre
                          outwards), linking to the same detail pages the "MY"
                          cards open. A centred pill link to Contacts closes the column
    Ladder.astro          The vector ladder SVG (shared by landing + showcase)
    LadderEntry.astro     Landing "Entra nel mood": ladder + hole + rim composition
    MailForm.astro        The mail form (contacts page, dark side's two panels): underline-only
                          fields with floating labels and a pill submit, coloured through
                          `--form-*`; text and options go in its slot (see Mail forms)
    Logo.astro            Wordmark rebuilt from per-glyph PNGs (starburst = labelled Contacts link)
    LogoMark.astro        The wordmark (or its starburst alone) as a small still image; shares
                          its glyph layout with Logo.astro through data/logo.ts
    SiteMenu.astro        The site menu: a fixed logo top left (starburst on phones, wordmark
                          from 768px) opening a modal <dialog> — Bio, Works, Dark Side,
                          Contacts, and the wordmark leading home; full screen on phones, a
                          corner panel wider up. Labels: `menu` in i18n. Rendered by every page
                          but the landing and the showcase (menu.ts opens/closes it)
    Slogan.astro          Uppercase Futura caption, coloured one hue per row (green,
                          orange, purple, yellow, then the whole items row red), justified to
                          just inside the wordmark's width (--logo-w * 0.96); the lead is
                          split into four rows, each scaled (cqw) to fill that width.
                          Sizes come from a fixed per-row character budget, not from the
                          words a row holds, and the rows are broken to fit those budgets
                          — so the block is the same height (and never wraps) in every
                          locale
    SprayFilter.astro     The spray-paint SVG filter (bio ruler ticks)
    HintTriangles.astro   The hint sign: three triangles in a row and their play. Used by
                          Logo (landing), ScrollHint and ClickHint
    ScrollHint.astro      The "scroll on" triangles at the bottom-right of the bio
                          and works runs (caption `scrollHint` in i18n), looping until
                          3/4 of a screen is scrolled (remembered in localStorage), then
                          a discreet pill caption; small and captionless on the first
                          detail page opened; pointing down (`showcase`, caption
                          `showcase.descend`) on the showcase, once per visit, retired the same way
    ClickHint.astro       The "click" triangles at a showcase panel (caption `showcase.hint`
                          in i18n, spot `hint` in panels.ts) or a works card (`works.hint`)
    LangToggle.astro      Fixed IT/EN pill (top right, light/dark tone)
    BackLink.astro        Fixed "back" pill (light/dark tone), used by every section
                          but not the detail pages (the menu leads back to the run);
                          sits right of the menu's logo where there is one
    showcase/
      Scene.astro         The 3D scene: scroll driver, sky, layer sandwich, fallback list
      Ladder3D.astro      The ladder as the spiral's central axis
      PanelCard.astro     One panel on the spiral (billboard transform + big side title
                          and its translated subtitle, `showcase.subtitles` in i18n):
                          a cut-out on transparency, floating with no frame or shadow
    works/
      ArtifactCard.astro  One card of the "MY" run (links to its detail page): the piece
                          as an ArtifactPiece, frameless on the 2:3 box's floor — or,
                          for the one flagged `tiger` in artifacts.ts, a TigerPiece
      StatusBadge.astro   The spinning starburst at the bottom-left of a piece still for sale
                          (yellow) or made to order (black, gone after a few seconds); labels
                          `works.available` / `works.commissioned` in i18n
      ArtifactPiece.astro A cut-out as a live SVG: its moving parts laid back over it
                          (tree in motion.ts) + the CSS that animates them while live.
                          Used by the card and by its detail hero
      MotionNode.astro    One node of that tree, recursive (image / crop / group / filter)
      Flames.astro        Drawn flames licking off a piece's outline (the `flames` node)
      TigerPiece.astro    The tiger chest as a live piece — artwork + the two mouth
                          strips, which open (and shake it) while live. Fills its
                          container's width; used by the card and by its detail hero
      NextWork.astro      Closes every detail page: the next artifact (wrapping round) as
                          cut-out + title; a click or scrolling on past the end goes there.
                          The cut-out is fitted into a square, out of the flow (in Safari a
                          tall one in the flow would stretch it)
      YearMade.astro      "Anno di realizzazione: <year>", the last line under a piece's texts
                          (`year` in artifacts.ts, label `artifact.year` in i18n; `--year-ink`
                          tints it to a page's accent)
      EndCard.astro       The card that closes the run, back up to the showcase. Same plate
                          as an ArtifactCard, filled by the `media` prop (its photo),
                          with a faint inner vignette
    stories/              One component per artifact told as a story — a sideways run of
                          full-height slices (after justinesoulie.fr's work pages; a
                          column of full-width ones on portrait screens), registered in the `stories` map in ArtifactPage.astro.
                          TigreStory: the artist's ink-drawn room with the live chest on
                          its desk, the shut and open chest edge to edge,
                          the teaser full-bleed, the demo video over the stripes in a
                          hairline rim, a full-height photo last
                          LloronaStory: the stone wall the desk was shot against (its
                          terrazzo floor only under the opening scene, its end hidden
                          under the first text panel; its wall's stones drawn smaller, softly shaded at its foot, a broad shadow under the piece), lit by a broad
                          lantern glow that trails the pointer — photos in clean-cut
                          (arched) openings — a few cut the wall's full height (full
                          width on portrait; the face-on roll-top film one of them,
                          flush against the second text panel), a full-bleed slice of
                          a red deeper than the desk's side panels with the desk cut out on it — and two plain
                          full-height text panels,
                          all on the
                          midline, drops trickling down
                          (LloronaDrip; past the hero only in the
                          bare-wall lanes beside the niches), a
                          full-height roll-top that rolls up
                          DragoStory (+ DragoEave): the street outside an Italian Chinese
                          restaurant at night, a deliberate kitsch of the Italian high
                          street — no mock-oriental type or made-up characters. Red-lit
                          boards, an eave of blue LED rope and swinging paper lanterns,
                          photos and a film full height, frameless, cutting through the
                          eave (`.shots`), neon title, details on a lazy
                          Susan, the brown cabinet wiped into the painted one, the
                          drawing in a gilt frame — and the piece's scaled body snaking
                          behind it all; last, the moodboard itself, full height. On
                          portrait: no boards, the rope down both edges,
                          lanterns on wall brackets, the shots full-width squares;
                          the Susan runs off both edges; dragged, it spins (desktop too)
                          GiunglaStory: a Mondrian in the boards' paints — black lines
                          (the grids' gaps over a black ground), cells in their primary
                          colours and cream; photos and words are cells
                          BeccoStory: the dresser and the words beside it (portrait: over
                          it) in a jungle clearing painted in greens, six plants before
                          it, each at its own depth; three photos and the film, full-bleed
                          and edge to edge, a heliconia and a second liana over two seams,
                          a drawn toucan perched before the last
                          AttacchiniStory: one photo and the ink drawing, so it zooms —
                          the piece and the words in two identical dots (the words' bigger on phones), then
                          the heads (ringed in chalk), the photo whole, then flowers,
                          leaves and a small frieze pill (ringed in sage); all on a
                          ground of the fowls' dotted plumage
                          InvernoStory: the artist's collage (black wall, a clock whose
                          hands are live SVG on Italian time (clock.ts), drawn
                          floor) with the live piece laid exactly over its table; the
                          floor runs on right of the photo in its own perspective, under
                          the skirting (the photo's top edge) until that sinks off the
                          page (on portrait: below it, an SVG seam + repeating tile); the
                          words on the white wall, the one photo framed; leaves blow
                          across it all (leaves.ts)
                          RicamiStory: a collection, so a gallery running downwards on
                          every screen: behind it all the artist's photo of
                          her leftover threads (`.ground`: fixed, travelling slowly by
                          `--pan`; a middle strip of it on portrait), shown just as
                          it is: to stand out on it the works' cream titles have a strong soft
                          shadow, the stitch and the quote a tight dark outline; the live spool beside the
                          title on a cream cloth with a red sewn hem
                          (`.intro__cloth`; words left, spool right on phones too),
                          then the embroideries
                          on both sides at four sizes (their importance), sliding in from
                          their side and drifting at their own depth; a red running stitch
                          sewn from the needle through them all as it is scrolled
                          (ricami.ts). Each work has rounded corners and a gentle
                          shadow, the backpack's (a cut-out, `cut`) off its outline;
                          titles from `chapters`, none under the untitled work (''), which
                          has a quote (its `body`) between it and the page's edge, in
                          drawn water letters (RicamiQuote, ricami-quote.json). On
                          portrait one column, the biggest off the screen's edge, the
                          small ones beside the one before where they fit
                          DivanoStory (+ DivanoBranch, divano-fruit.ts): the sofa in its own
                          room (sage wall, brick tiles), then the seat's raw linen, along
                          which its painted pomegranate branch carries on (still, no motion;
                          on portrait from the words' edge down); two photos hang from it in the painted fruit's shape
                          (a mask), then a slice of the backrest's carved lattice; twisted cord edges the slices. The branch's points are
                          hand-placed on the slices' fixed sizes, per orientation: resize a
                          slice and they must be moved too
                          SupportiamoStory: the artist's ink room, mirrored — the live
                          piece, the carpet and the sofa, cut-outs on a plain wall and
                          floor, set `GAP` wider apart than drawn; the words on the wall
                          over the carpet; now and then the TV throws a short beam. On
                          portrait the room is smaller, at the screen's foot, and the page
                          still runs sideways (`across` in ArtifactPage)
                          VestitiStory: a collection, so a black clothes line on white — one
                          twine the whole page, the waterfall jacket (the live cut-out)
                          on a drawn hook beside the words, then the other garments'
                          photos as white-bordered prints, each folded over the bar of its
                          own wire hanger (the jacket's hook, reused, and arms stretched
                          to the print), each with a
                          stitched label (one line, its title in `chapters`); those with a second photo swap
                          to it on hover/tap; all swing with the scroll, one running stitch
                          is sewn along the page's foot (vestiti.ts). On portrait the
                          jacket over the words, then the prints one to a line, by turns
                          left and right, each on its own tilted twine
                          JeuStory: flat yellow over two ranks of chequers, off the
                          piece's bottom corner: the piece, the words and the photo in a
                          row, and its snake slithering along the chequers; on portrait
                          the chequers close the first screen, words and photo below
    worlds/               One component per artifact aesthetic (Disco / Jungle / Desert);
                          pure scenery, the artifact page slots its hero + caption in
  scripts/                Client-side TS (see ANIMATIONS.md)
    lenis.ts  motion.ts  showcase.ts  transition.ts
    clock.ts              The Inverno wall clock's hands: the time in Italy, every second
    logo.ts               Hands the starburst label from its peek animation to CSS hover
    hscroll.ts            Shared sideways-scroll plumbing (+ the `PORTRAIT` query / axis)
    came-from.ts          Path the last SPA navigation left (loaded by BaseLayout)
    showcase-return.ts    Hidden start pose of the showcase's return glide (BaseLayout)
    bio.ts  works.ts  artifact.ts    One controller per horizontal section
    drago.ts              The Drago page's dragon body (canvas), lantern swing, Susan spin
    ricami.ts             The Ricami page's running stitch and the needle leading it
    vestiti.ts            The Vestiti page's swinging line, its sewn seams, photo swaps on tap
    pieces.ts             The pieces' `.is-live` switch (hover, or a touch cycle)
                          + scripted moves: eyes, drawn veins
    sized.ts              Points an SVG's pictures at the copy its drawn size needs
    menu.ts               Opens/closes the site menu dialog, locks the scroll behind it
    contacts.ts           Mail forms' submit (relay POST, or mailto: fallback) + single option
    accordion.ts          Dark side: keeps the clicked heading in place while panels glide
  data/
    panels.ts             The three showcase panels (title + spiral pose + target section)
    artifacts.ts          SINGLE SOURCE OF TRUTH for the artist's artifacts
    motion.ts             What moves on each artifact, and how (per-piece node trees)
    artifact-motion.json  Generated: where each motion layer sits on its cut-out
    becco-plants.json     Generated: each Becco plant's size and where it is rooted
    bio.ts                The "I AM" timeline events
    routes.ts             IT↔EN route map (language toggle + hreflang)
    images.ts             The pictures' smaller copies: srcset/sizes helpers (see below)
    random.ts             mulberry32 seeded RNG for build-time jitter
    i18n/                 UI copy: it.ts (defines the Dict type), en.ts, index.ts (t())
    logo.ts               The wordmark's glyph boxes, from logo-layout.json (Logo, LogoMark)
    logo-layout.json      Glyph positions manifest (generated by scripts/slice-logo.mjs)
  styles/
    tokens.css            Design tokens: palette, type scale, spacing, shared backgrounds
    global.css            Reset, base type, .world panel structure, .sky-cover, reduced motion
  layouts/
    BaseLayout.astro      <head> (SEO/hreflang/OG), self-hosted fonts (Fontsource imports), first-paint gate, LangToggle (`tone` prop), loads transition.ts
public/
  assets/logo/            Per-glyph PNGs (slicer bootstrap; replace with hand exports)
  assets/og-image.png     Link-preview card (generated by scripts/build-artifact-motion.py
                          One-off: cuts the moving parts out of the artifact cut-outs
                          (-> assets/artifacts/motion/ + data/artifact-motion.json)
scripts/build-og-image.mjs)
  assets/sky.webp         The shared sky (hole, showcase backdrop, transition covers)
  assets/showcase/        The three panel artworks (webp; `my`/`dark-side` have alpha),
                          plus `my-mouth` / `my-mouth-shut` — the two strips the
                          showcase panel and the first works card scale to open the
                          tiger's mouth (ANIMATIONS.md), and `dark-side-twitch` —
                          the DSOTM panel's 8-frame hover strip
  assets/works/           Artwork for the "MY" run's end card (webp)
  assets/artifacts/       One cut-out per artifact, `<id>.webp` (alpha) — card and hero
  assets/stories/<id>/    A story's photos, stills and mp4s (build-story-assets.py)
  assets/artifacts/motion/  The parts that move on them, and the patches behind those
                          parts (`<id>-<layer>.webp`, generated)
  assets/dark-side/       The DSOTM backdrop pair, ball + animal (webp, alpha), plus the
                          `-dim` pair the page uses (deeper magenta, lit from the right)
  assets/bio/             Timeline photos (one per event, the comic's pages, Portugal's works) and
                          1994's film, its poster beside it under the same name
scripts/slice-logo.mjs    One-off glyph slicer (see below); splits the starburst in two
scripts/build-image-assets.py
                          One-off: derives the site's webps from the raw shots in the
                          sibling `Decorosa Data/` folder (cut-outs + crops; `RETOUCH`
                          paints out what isn't the piece, e.g. Drago's roses)
scripts/build-story-assets.py
                          One-off: the story pages' assets (see Content model)
scripts/build-ricami-quote.py  The Ricami quote's liquid letters, traced to ricami-quote.json;
                          its words must match artifacts.ts
scripts/build-becco-plants.mjs
                          Draws the Becco page's plants, toucan and clearing, as
                          procedural SVG, -> assets/stories/becco-plants/ + their
                          smaller copies + data/becco-plants.json; `[name …]` redraws some
scripts/video.py          `encode`, the web copies of the videos; used by the two build-*-assets.py
scripts/image_sizes.py    Every picture's smaller copies (`<name>-500/-800/-1200.webp`);
                          run by the build-*.py scripts, or alone
scripts/postcss-svh-fallback.mjs
                          Build plugin: `vh` copies of `svh` rules for older browsers (see Styling)
scripts/build-og-image.mjs
                          Composes assets/og-image.png from the starburst layers
```

## i18n

- IT is the default locale (no URL prefix); EN lives under `/en/*` with localized slugs
  (`/contatti` ↔ `/en/contact`). Configured in `astro.config.mjs`.
- Each route file is a 5-line wrapper: `<LandingPage lang="it" />` etc. All markup and
  styles are in `src/components/pages/*` — edit those, never the twins in `src/pages/`.
- UI copy lives in `src/data/i18n/`; `it.ts` defines the `Dict` type both locales must
  satisfy, `t(locale)` returns the dictionary (falls back to IT).
- Per-artifact and per-bio-event copy lives inside each entry (`i18n: { it, en }`) in
  `artifacts.ts` / `bio.ts`. Panel titles are brand-fixed and locale-independent.
- `routes.ts` maps IT↔EN paths; used by `LangToggle` (swap language, keep the page) and
  by `BaseLayout` for `hreflang` alternate tags. **Add every new route pair there.**
- `routes.ts` also exports `withBase()` — the site deploys under a subpath
  (`base: '/Decorosa'` on GitHub Pages), so **every internal href/asset path must go
  through `withBase()`**; `normalize()` strips the base before route-pair matching.

## Detail pages — reference and rule

Every artifact detail page follows **justinesoulie.fr's work pages**
(`https://justinesoulie.fr/work/<name-of-the-work>`, e.g. `/work/typography`) — desktop
*and* mobile versions — but each one gets its **own, very different style and moodboard**,
drawn from that piece's material: the tiger is black-and-white ink with the tiger's
colours; the Llorona is the rough stone wall it was photographed against; the Drago is
the night street of its moodboard (`moodboard.jpg`, which closes the page as its last slice); *La giungla dei colori primari* is a Mondrian of its boards' paints;
*Metto il becco* is a clearing among the toucans' own plants, naively painted, on brushed greens; *Gli attacchini*
is the guinea fowls' dotted plumage, with details of its only photo zoomed in lenses;
*Si sta come d'inverno* is the artist's drawn room, its tile floor carried on, wind-blown leaves;
*Divano* is the pomegranate branch painted on its seat, let loose along the page on raw linen;
*Ricami* (a collection: its page runs downwards on every screen, to set the collections
apart from the single works) lies on the artist's own heap of leftover threads, a red running stitch going from work to work;
*Supportiamo* is the artist's white ink room, cabinet and sofa facing across the carpet;
*Vestiti* (a collection, but sideways on landscape) is a black clothes line on white, its garments' photos on hangers along it;
*Le jeu de vivre* is the drawer's bottom corner, flat: yellow, chequers and the snake along them.

## Content model

**`src/data/panels.ts`** — the three showcase panels. Exactly three, by design: their
`spiral` poses (`angleDeg` 120° apart, `dropY`) are coupled with the `turns` constant in
`showcase.ts` so each panel faces front exactly at viewport centre (ANIMATIONS.md
§ Spiral). Each entry carries its brand-fixed `title` (identical in both locales), the
`href` of the section it opens, per locale, and its artwork: `image` (path + intrinsic
size) plus `form` — `card` for a photo cropped into the card box, `object` for a cut-out
that floats frameless at its own `width`.

**`src/data/artifacts.ts`** — one entry per artwork: `id` (slug, also the cut-out's
name, `public/assets/artifacts/<id>.webp`), `image` (its intrinsic size), `world` (which `worlds/*` component renders
its detail scenery), an optional `available` flag (only flagged pieces make
`availableArtifacts`, the list the dark-side page shows, and wear the works run's yellow star), an optional `commissioned` one (its black star) and IT/EN `i18n`
title, optional subtitle and body, an optional `year` (shown by YearMade), plus optional `chapters` (the extra text blocks a story shows, in
order), and an optional `collection` flag (a set of works, not one: its page runs
downwards on every screen — `.artifact--down` in ArtifactPage, `data-down` for
artifact.ts, `down` on NextWork and ScrollHint). `title` is the one name used everywhere (works run, detail page, next-work link,
dark-side list) — Italian noun titles carry their article, e.g. "Gli attacchini". `artifactPath(id, lang)` is the
canonical URL builder — `routes.ts` derives its IT↔EN pairs from it. Adding an artifact =
append an entry + its cut-out + (only for a new aesthetic) create a `worlds/*` component
and register it in the `worlds` map in `ArtifactPage.astro` — until a `stories/*`
component is registered for its id in the `stories` map there, which then tells its page
instead (the world goes unused). A new artifact is a still
cut-out until it gets an entry in `motion.ts`.

**`src/data/motion.ts`** — per artifact id, the tree `ArtifactPiece` draws: the cut-out
(`base`, or `crop`s of it), `layer`s from `build-artifact-motion.py`, and groups that
`move` (a named CSS animation about an `origin`), follow the pointer (`eye`), `draw`,
`sway` or burn (`flames`). All numbers are pixels of the cut-out. To animate another part: cut its layer (and
the patch behind it) in the script, re-run it, add the nodes here, and — for a new kind
of move — a `m-<name>` rule + keyframes in `ArtifactPiece.astro`.

**`src/data/bio.ts`** — the "I AM" timeline: `id` (also the asset name), the `year` label,
`media` and IT/EN title + optional description, plus an
optional per-locale `year` override (the last slot reads OGGI / TODAY). One ruler tick +
year + card per entry; years may repeat (two 2016 slots, three 2018 ones) since order, not
the number, drives the layout. The 15 entries carry the artist's own copy. Every card
opens a full-screen panel on its whole set (the comic is five pages); an `.mp4` src plays as a
video there, with the `.webp` of the same name as its poster. The card's face is the first media
item, a picture. Its `w`/`h` give the card its proportions: photos are never cropped. `popOut`
makes what comes after the cover pop out on desktop hover (1994's film, the comic and Portugal,
see ANIMATIONS.md), and `room` adds empty ruler around such a card, on desktop only. The
photos come from `I AM/I AM/`: `build-image-assets.py bio` remakes just them, upright, in sRGB
and without metadata (the originals carry GPS positions), and crops the 2016 Sassuolo one; it
also compresses the film, without its black bars.

The showcase panels and all timeline events carry real artwork. Every artifact does too:
the first (`tigre-contro-tigre`) is the tiger chest, the rest a cut-out each — card and hero
both. Titles and text are still placeholders.

**Raw artwork** lives outside the repo, in the sibling `Decorosa Data/` folder (originals,
unprocessed). Only the derived files are committed under `public/assets/`.
`scripts/build-image-assets.py` (run by hand; needs Pillow + SciPy + OpenCV + rembg) regenerates
them from it: the shared sky (`cielo.jpeg`, Lanczos-upscaled 3x to `sky.webp`), a flood-fill cut-out for the tiger chest — from *two* shots, mouth shut and
mouth open, since the showcase panel and the works card animate between them
(ANIMATIONS.md). The shut chest is the
artwork; the open shot is registered onto it (SIFT + RANSAC homography — the camera moved
between the two frames) and both are then cut down the same hand-measured column to the
two strips the page scales, `my-mouth.webp` (open) and `my-mouth-shut.webp`. The script
prints where that column sits, for `mouth.box` in `panels.ts`. The timeline photos are the
plain end of it: the comic pages pass through at their scan size, the workshop sign is
cropped square on the sign. Then: an
ink-density alpha for the DSOTM shape (and its twitch strip: the 8 flips/rotations, each
warped so the convergence point `HUB` stays put),
hand-framed crops for the two photos ("I AM", and the works page's back-to-showcase
card) — each cropped to its card's aspect so CSS never has to squeeze a whole frame into
a small plate; the back-to-showcase one also has the whole room dissolved into plain
white, keeping only the hatch and ladder (hand-measured shapes) and her figure (matting
model), their pale tones lifted and the whole subject bathed in the light: the hatch's
warm glow blooms out over the frame and tints the white well beyond it, light wraps
round every edge and the subject haloes softly into it, so nothing reads as pasted on — and, for the DSOTM backdrop pair, an exact two-tone unmix: those drawings
are one pink on one navy, so a projection onto the navy→pink axis *is* the coverage, and
the navy enclosed by the lines stays transparent for the page gradient to show through.
The artifact cut-outs (`MY/2. …` to `MY/8. …`, folder number = run order) are the one
job no colour rule can do — real rooms behind real furniture — so they go through a
matting model (rembg's BiRefNet), with a hand-measured polygon patching back what it
misses (the coat rack's white pillar on a white wall). `11. Vestiti` is a collection: its
card is the waterfall jacket on the ladder. `12. Ricami`'s card is no shot but
the artist's drawing (`Entrata.png`): the white round it flooded away from the border, kept
as the ink's coverage; `build-image-assets.py <id>` remakes just one card (`SHOT` names the photo when it isn't the folder's first). Its numbers are tuned to *these* photos — re-tune, don't re-run blindly,
when the client sends replacements.

`scripts/build-story-assets.py` (by hand; Pillow + SciPy + OpenCV + an ffmpeg with
libx264 — `FFMPEG` env var, else `imageio_ffmpeg`, else PATH) builds the story pages'
assets into `public/assets/stories/<id>/`. For the tiger (`MY/1. Tigre/…`): the photos
to webp; the artist's staged ink drawing ("ambientazione") with the painted chest erased
(saturated paint + a hand-boxed drawer, hulled, painted white) — it prints the % box the
page sets the live chest back into; from the illustrated teaser (IMG_0015) the stripes
still; the teaser as a loop minus its
"coming soon" frames; the demo (IMG_2520, a phone recording, shown cropped 3:4 in a hairline rim) muted at 720px. Posters for both.
For the Llorona (`MY/6. llorona/llorona-detail/…`): the photos to webp; the face-on one (`front`) cut out of its wall by the matting model
(rembg BiRefNet, rim repainted to lose the wall's glow); the closed roll-top registered onto the
open one (SIFT + RANSAC on the desk's front only — the desk moved between the shots);
the wall above the desk in IMG_2690, flat-fielded and made seamless both ways
(`wall.webp`, the page's own background); the terrazzo in front of the desk in IMG_3007,
evened out across and repeating where its tile grid best meets itself (`floor.webp`, the
page's floor); the roll-top being pulled shut, from the side (IMG_2699) and face-on
(IMG_2698).
`scrittoio_OK copia.jpg` (the ink staging) is deliberately unused.
For the Drago (`MY/5. Drago/l_anno del drago di legno/…`): the photos, the moodboard and the ink drawing to webp; the painted one (`drago.jpeg`) with the cut-out's rose retouch laid back
on it (`drago_retouch.py`, shared with `build-image-assets.py`; `DRAGO_CUT` is where the
cut-out lies on the photo, so re-measure it if the cut-out is re-trimmed); the brown cabinet (IMG_9829) warped onto it from
hand-measured points; square detail crops for the plates (`DRAGO_PLATES`); the
turning piece (IMG_0535).
For Metto il becco (`MY/7. Metto il becco/metto il becco nelle vostre credenze/…`): only
the files the artist renamed for the page, `Img<n>` (to webp) and `Vid.mov` (the drawers
being opened, muted at 720px).
For the Giungla (`MY/4. Giungla dei colori/…`): four of its eleven photos, each cropped
to its picture cell (`GIUNGLA_CROPS`).
For the Attacchini (`MY/2. Attacchini/…`): the photo and the ink drawing to webp, plus
crops of the photo (`ATTACCHINI_CROPS`, enlarged 3x — the photo is small).
For Si sta come d'inverno (`MY/3. Si sta come d_inverno/…`): the collage
(`Opera_senza_titolo.png`) with its pasted photo's cream square greyed to white around the
table and the clock's painted hands removed (the cut-out, registered on it by SIFT, keeps its colour; the script prints where it
sits — the page's `.scene__piece` box), the photo, and the floor redrawn as one.
The photo's tile grid as a homography — its grout lines (Hough) give the rows' and joints'
vanishing points and spacings, refined by least squares — then, with all thin darks below
the walls cleared (grout and drawn lines; the shadow stays), save the artist's left
skirting: straight lines baked into `room` off the table, carried on in `floor-wide` past
its right edge until the right skirting sinks under the page (the script prints its box).
The left skirting is carried on to the corner at her spacing and lean; the right one is the
grid's top row, its joints at one lean; the floor's joints meet `JOINT_CALM` times further
off than the photo's, so they lean less. `floor-tall` (portrait): the same lines below the
collage, down to `TALL_BOTTOM`, tiles ever larger: its rows turn `ROW_CALM` times slower than the
photo's, its joints as square to them as the photo's last (eased back by `JOINT_EASE` lower down; just below it they keep the photo's fan, turning over `JOINT_TURN`). Run it per story:
`python scripts/build-story-assets.py tigre|llorona|drago|giungla|becco|attacchini|si-sta-come|ricami|supportiamo|divano|vestiti|jeu`.
For Ricami (`MY/12. Ricami/ricami/…`): 8 of the photos (no work twice) to webp, named for the page, a
few cropped to the piece (`RICAMI_CROPS`), and the backpack (`Backpack.jpeg`) cut out by the
matting model at twice its size, its rim repainted like the Llorona's (`lift`); and the page's
ground, `sfondo ricami.HEIC` (needs `pillow_heif`), to sRGB and only sized, its look untouched: `heap`, whole, for
landscape, and `heap-tall`, its middle strip, for portrait, each with a `-2x` for dense screens (none of the usual smaller copies: `STORY_SKIP`).
For Supportiamo (`MY/10. Supportiamo/…`): the two pictures of the drawn room, mirrored (so
the cabinet comes first, the sofa after it), joined and taken apart into cut-outs, the flat
wall and floor flooded away: carpet, sofa, and the cabinet with the TV and plant on it — the
card's cut-out, which this script writes, not `build-image-assets.py`. It prints where each
lies, for the page's CSS.
For Divano (`MY/8. Divano/…`): three of the six photos whole, and two crops of a fourth, enlarged 3x, for the fruit-shaped
windows (`DIVANO_FRUITS`, all photos are only 768x1024).
For Vestiti (`MY/11. Vestiti/vestiti/…`): the photos the page hangs, to webp (12 of the 18; the
green jacket's detail cropped, and the waistcoat's back laid across the front's grey, to the shape
of the photo they swap with, lettering whole), plus the woven collar's from Ricami's folder, cropped.
For Le jeu de vivre (`MY/9. Tipografo/…`): the photo to webp, and the card's
cut-out, taken face-on off the ink drawing (enlarged 2x, white flooded away) — written by this script,
not `build-image-assets.py`.

`scripts/build-artifact-motion.py` (by hand; Pillow + SciPy + OpenCV + scikit-image) runs
*after* it, on the published cut-outs, so every layer shares its cut-out's pixel grid:
parts by colour rule inside hand-measured boxes (heads, hat, tail, irises, beak), flat
patches of sampled colour for what they uncover, and for the leaf table the ink unmixed
from the green, the top inpainted clean, and a time map (distance along the veins from the
top's left tip); for Ricami, the thread
(cut off the held spool and eye) and the rest, plus the two PNG displacement maps that
bend it — per pixel, the bend of the nearest point of a hand-traced centreline. Re-cutting a cut-out means re-measuring this script's boxes.

**Every picture ships smaller copies — a rule for all new ones too.** The browser's own
shrink of a big file breaks fine lines into dashes (the Llorona's roll-top slats) and a
phone needn't load a desktop's pixels, so `scripts/image_sizes.py` (run at the end of
each build-*.py; alone after hand edits) writes `<name>-500/-800/-1200.webp` beside each
picture: the long side its *group's first picture* is brought down to, every picture of a
group scaled by that same factor — a cut-out and its motion layers, the tiger and its
mouth strips — so parts stay in step with their
artwork. Pictures under 500px (logos, the DSOTM panel and twitch strip), the sky, the
tiled walls/stripes and video posters are left as they are (drawn about full size, or a
background/poster that can't pick). On the page (`src/data/images.ts`): an `<img>` takes
`sized(src, w, h, ref?)` + a `sizes` — its drawn width, worked out from its layout for
landscape and portrait (measure it in the browser, at desktop and ~390px); parts of a
group take their artwork's sizes ×their width share (`sizesAttr(drawn, f)`), and pin
`ratio()` where others are laid over them. An SVG (the pieces) takes `sizedHref` on its
`<image>`s and `data-sized="<ref>"`, and `sized.ts` picks one copy for all of them from
the SVG's drawn size (before the page fades in; up only on resize). CSS backgrounds that
are pictures use `sizedImageSet()` (density-picked).

## Styling

- `tokens.css` — brand palette (from the wordmark), fluid type scale (`--step-*`),
  `--font-futura` (the big section/panel titles and the landing slogan; Jost is the loaded
  stand-in for real Futura), `--logo-w` (the wordmark's width, shared by `Logo.astro` and
  `Slogan.astro` so the caption justifies to the logo's lateral boundaries — also capped
  against `100svh` via `--landing-chrome` so the whole landing scene keeps fitting the
  viewport as the page is zoomed; its viewport share rises from 60vw towards ~92vw as the
  viewport narrows, so phone margins shrink in proportion), the landing scene's own
  `--landing-gap` (wordmark+slogan to ladder), `--landing-drop` (how far below the
  viewport's centre the scene sits, so the Contacts label peeking above the wordmark
  clears the top edge) and `--landing-pad-x` (its side padding — tracks `--space-m` when
  there is room, thins out faster below ~900px),
  `--font-emoji` for the placeholder artwork (Noto Color Emoji is loaded as a
  webfont by `BaseLayout` and listed *first*: the installed system emoji faces are
  versioned with the OS, so recent glyphs — mirror ball, beaver, potted plant — render
  as tofu on Windows 10), the shared `--disco-bg` backdrop,
  spacing (`--space-*`), the shared `--sky-bg` (its `--sky-url` image is injected on
  `<html>` by `BaseLayout` so it respects the deploy base) and per-world gradients, motion tokens,
  and the showcase-3D scene tokens (perspective, stage offset/tilt/scale, ladder
  incline/size) — shared by `Scene.astro`, `Ladder3D.astro`, `LadderEntry.astro` *and*
  the entry-transition replica in `transition.ts`.
- `global.css` — reset + base typography, `.world` (shared 300vw horizontal-parallax
  skeleton, themed by each world component), `.sky-cover` (transition overlay), the
  global `prefers-reduced-motion` kill-switch.
- Everything else is scoped inside its `.astro` component.

**`svh` in older browsers** (Safari < 15.4, Chrome < 108 lack it, and would lose every
height, so the pages couldn't scroll): write `svh` normally in CSS, and
`scripts/postcss-svh-fallback.mjs` (wired in `astro.config.mjs`) adds `vh` copies for them at
build. Inline styles in markup and scripts aren't covered: use `calc(N * var(--svh))` there.

## Logo pipeline

`npm run slice-logo` scans `public/assets/logo-original.png` for vertical white gaps,
crops one PNG per glyph into `public/assets/logo/`, and writes `logo-layout.json`
(positions in % of the original image). `Logo.astro` rebuilds the wordmark from that
manifest with absolutely-positioned glyphs so each one can be animated/linked
independently. The starburst-TM glyph is the Contacts link; because a lone glyph reads
as decoration, it is labelled and slowly spins (see ANIMATIONS.md).

The starburst is the one glyph the slicer does not emit as a plain crop: because it spins,
an opaque white background would sweep over its neighbours and the TM would turn with it.
`sliceStarburst()` writes it as two transparent layers — `starburst.png` (the black star,
its TM counters filled in) and `starburst-tm.png` (the white TM alone) — which
`Logo.astro` stacks, rotating only the first.

It is also cropped to its own **connected component** rather than to its column band: the
band cuts the outermost spike off, which both blunts the star and leaves the severed tip
baked into `r.png` as a speck that sits still while the star turns. For the same reason
every other crop is scrubbed of any starburst pixels that fall inside its rectangle.

The slicer is still a **bootstrap**: the intended flow is to replace the PNGs with
hand-exported transparent versions (same filenames). Re-running it is safe — it rebuilds
every glyph, starburst layers included, from `logo-original.png`.

## Link previews

`BaseLayout` emits Open Graph + Twitter card tags so chat apps and social sites unfurl a
preview. All URLs are absolute (built off `site` + `base`) and `og:image:width/height` are
declared — WhatsApp falls back to a tiny thumbnail without them. Title and description come
from the page's own props, falling back to the locale's `meta` strings.

`npm run build-og` writes `public/assets/og-image.png`: the 1200x630 card, which is just the
starburst-TM badge centred on white. It reuses the same two transparent layers as
`Logo.astro`, so replacing those and re-running keeps the card in sync with the mark.

## Mail forms

`MailForm.astro` is the one form, on the contacts page (name / email / message) and in the
dark side's Commissioni and Collaborazioni panels (email / message, with a `subject` naming
the panel); `src/scripts/contacts.ts` handles the submit. In Commissioni the ticked option,
if any, opens the text of the mail. The site is static, so delivery goes one of two ways:

- **`PUBLIC_CONTACT_ENDPOINT` set at build time** — the script POSTs
  `{ name, email, message }` (contacts) or `{ email, subject, message }` (dark side) as
  JSON to that URL and reports success/failure inline.
  Any mail relay taking a JSON POST works (Formspree, Web3Forms, Basin). Set it in
  `.env` locally and as a repository variable/secret in the deploy workflow.
- **unset (current default)** — submitting opens a `mailto:` link to
  `dict.contacts.email` in the visitor's mail client. From the contacts page it is blank
  and the typed fields are not carried over; from the dark side it comes filled in with
  subject, option, message and the typed address. Windows drops over-long links, so there
  the message field stops at 1000 characters.

An off-screen `_gotcha` honeypot field is dropped silently when filled. All form copy
and status messages live in `i18n` under `contacts.form`; the recipient address is
`contacts.email` in the same dictionaries. A link under the submit button leads to the
privacy notice (`/privacy`), which must stay reachable where the data is collected.

## Build & deploy

```bash
npm run dev / build / preview
```

Pushes to `main` deploy via GitHub Actions (`.github/workflows/deploy-website.yaml`,
withastro/action → GitHub Pages). The site is fully static; Cloudflare Pages/Netlify
work identically (build `npm run build`, publish `dist/`). Before launch: update `site`
in `astro.config.mjs`, drop/adjust `base` (currently `/Decorosa` for GitHub Pages), and
update the URL in `public/robots.txt`.

---
*Keep this file and ANIMATIONS.md up to date with every significant change.*
