# devwiki design brief

Read this whole file before designing any devwiki screen. It overrides your default layout habits. When something isn't covered here, pick the option that makes the system map clearer and the cards more worth collecting, not the one that looks like a typical web app.

The choices here come from the owner reacting to side-by-side options (`design/taste-picker.html`, `design/taste-picker-round2.html`). The words in **bold** are the shared vocabulary (see the glossary at the end).

### Decided vs proposed

Only these are the owner's decisions:

| Area | Decision | Owner's words |
|---|---|---|
| Display font | **T3, Bricolage Grotesque** (devwiki only) | "slightly irregular … editorial"; rounded/bubbly fonts rejected |
| Reading (body) font | **B5, Manrope** (shared GemsForge body font) | picked from `design/font-picker-body-code.html` |
| Code font | **K1, IBM Plex Mono** (shared GemsForge code font) | picked from `design/font-picker-body-code.html` |
| Colors | **P1, forest at night** (P3 second); light theme page is **`#FAFCFB`** (option C: near-white with P1's cool green-gray), not linen or beige | "fresh and soft. Coding is already difficult." |
| Cards | **C3, collectible trading cards** | "cards worth collecting, knowledge worth obtaining" |
| Map | **M2, circuit schematic** | "several ways to implement a concept" |
| Layout | **Map, decks and check**, with checks answered on the map (`design/prototype.html`) | 1 Jan 2027, [Dev Wiki project thread](https://claude.ai/code/project/chan_01TVU4kYLQeY8LKZXJmbsZKE?thread=cmsg_01TVU4kYLQeY8LKZXJmbsZKETLrAoMJDUjgBuVjopdNcNV): "I like it", then "Yes, record it and plan the build" |
| Look | **The prototype's look**: this brief's colors and fonts, not the Studio themes | 1 Jan 2027, [Dev Wiki project thread](https://claude.ai/code/project/chan_01TVU4kYLQeY8LKZXJmbsZKE?thread=cmsg_01TVU4kYLQeY8LKZXJmbsZKETLrAoMJDUjgBuVjopdNcNV): "The look in the mockup" |
| Interview answers | Mood: map leads, then playful study, then dev-tool sharp. Density: focus + side rail. Motion: lively feedback. Never: hero + 3 cards, same-size grids, dashboard chrome, marketing pages, emoji/stock icons, code-first screens, fake metrics | (multiple choice) |

Everything else in this brief is **proposed** and marked as such: colors P1 doesn't define (epic violet, common frame, dark-mode variants), spacing, radius and the type scale. Treat proposals as defaults that the owner may still change. Never describe them as the owner's choice.

## 1. What devwiki is

A study tool that teaches **how software systems fit together**, concept first. Stack syntax is a lookup, never the lesson.

- Every API has an entry point, routing, logic, data and a response. Security, modularity and testing cut across all of them.
- The learner picks a stack at onboarding, sees "here's your system" as a map, studies each part as a deck of collectible cards, then proves it with checks (match files across stacks, "where does it belong?").
- Audience: newer developers, and experienced developers crossing into an unfamiliar stack. Coding is already hard; the interface should feel **fresh and soft**, never loud or stressful.

## 2. The two signature elements

### The system schematic (the map)

The map is drawn as a **schematic**, like a circuit board: parts are chip-like boxes joined by right-angle wiring, labels in monospace. It is not a straight line, because real systems aren't. Branches show that a concept can be wired several ways (for example, validation in a filter or in a service).

- Stops: Request → Entry point → Routing → Logic → Data → Response.
- Security, Modularity and Testing run beneath as three colored traces that touch every part.
- The learner's progress lights the wiring in trail yellow.
- Every other screen points back to it: a deck belongs to a part, and checks use the same parts and trace colors.

### Collectible cards

Each card is knowledge worth obtaining, styled with **trading-card framing**: a colored frame, a title band with the part's name and a card number, the question or idea in the middle, and a small row showing the stacks it covers.

- The frame color shows **rarity**, meaning how much understanding it took to earn (see the tokens).
- Mastering a card adds it to the learner's collection. Completing a set (every card for one part) earns a badge.
- Collections and badges are real achievements tied to what the learner proved. They are not points, streaks or rankings.

If a design leaves out either the schematic or the collectible card, it is the wrong design.

## 3. Mood, in priority order

1. **Map of a system** (leads): you find your way around a real system. "You are here", parts, connections.
2. **Collect and play**: cards you flip and keep, tiles you tap, satisfying feedback. Grown-up game feel, in the spirit of Elevate, Peak and Brilliant.
3. **Dev-tool precise**: file names and identifiers in monospace, exact labels, no filler copy.

When these conflict, the map wins, then collecting, then precision. Underneath all three: calm. Fresh and soft beats loud and bright.

## 4. Brand

- Logo: dark forest circle containing a bold lowercase **"d."**, beside the wordmark **devwiki** in lowercase, **dev** bold and **wiki** light. Keep it exactly. Never recolor it to a gradient, uppercase it, or add a tagline lockup.
- devwiki is planned as one theme of the shared GemsForge system (Prism Garden, from Aura Logbook). It uses P1's cool neutrals, not Prism Garden's warm linen. Heading fonts differ per app (owner's decision): devwiki uses Bricolage Grotesque, while Aura Logbook uses Cormorant Garamond. Bricolage is **not** a GemsForge-wide heading font. Manrope (body) and IBM Plex Mono (code) are the shared GemsForge body/code fonts, used by every app, Aura included.

## 5. Tokens

### Color: forest at night and trail yellow (P1)

Light mode uses P1's cool mist neutrals, not warm linen or beige. The map is always the dark "night" surface. The accents are P1's: coral, blue and green for the layers. **Proposed** (not in P1): the epic violet, the common frame color, and every dark-mode variant. Every color has one job.

| Token | Light | Dark | Job |
|---|---|---|---|
| `forest` | `#1F4D3A` | `#2E6B52` | Brand, primary actions, common card fill |
| `night` | `#102A20` | `#102A20` | The schematic surface (dark in both themes) |
| `night-raised` | `#18392C` | `#18392C` | Part boxes on the schematic |
| `night-line` | `#2F5446` | `#2F5446` | Unlit wiring, part borders |
| `ink` | `#16201C` | `#E9F1EC` | Main text |
| `sub` | `#4A5852` | `#A9C2B6` | Secondary text |
| `page` | `#FAFCFB` | `#0E1A15` | App background (near-white mist / deep forest) |
| `surface` | `#FFFFFF` | `#14261E` | Panels and tiles |
| `surface-soft` | `#E4ECE7` | `#1A2E25` | Quiet grouping, side rail |
| `line` | `#D3DDD8` | `#2A4136` | Hairlines and dividers |
| `mist-strong` | `#DCE8E1` | `#1F3A2E` | Selected rows, card backs |
| `trail` | `#F2E15B` | `#F2E15B` | Progress only: lit wiring, current card, "got it", legendary frame |
| `layer-security` | `#E0735F` | `#E8836F` | Security trace only (coral) |
| `layer-modularity` | `#4F86C6` | `#6A9BD6` | Modularity trace only (blue) |
| `layer-testing` | `#7BA33A` | `#8DB84A` | Testing trace, and correct answers |
| `rarity-common` | `#A9C2B6` | `#A9C2B6` | Common card frame (pale green-gray) |
| `rarity-rare` | `#4F86C6` | `#6A9BD6` | Rare card frame (blue) |
| `rarity-epic` | `#8B6FC6` | `#A58DD8` | Epic card frame (violet) |
| `rarity-legendary` | `#F2E15B` | `#F2E15B` | Legendary card frame (trail yellow) |

Rules:

- On the near-white light page, white panels and tiles keep their 1px `line` border so they still stand out (proposed). `#EEF3F0` stays available as a tint for quiet groupings (proposed).
- Light and dark are equal citizens; the user toggles. In dark mode the page is darker than the schematic, and the schematic gets a 1px `night-line` border.
- Yellow means progress or the highest achievement. Never decoration, warnings or headings. Text on yellow is always `#16201C`.
- Accent colors (coral, blue, green, violet) are small: traces, frames, tags. Never large filled panels.
- Never encode meaning by color alone: rarity also has a text label, and traces have names.
- Check WCAG AA contrast for every text/background pair in both themes.

### Type

| Role | Font | Why |
|---|---|---|
| Display: headings, card titles, wordmark | **Bricolage Grotesque** 600–800 (decided, devwiki only) | An **expressive grotesque**: slightly irregular, editorial, with character. devwiki's own voice; other GemsForge apps use their own heading fonts (Aura Logbook: Cormorant Garamond). |
| Body and UI | **Manrope** 400/700 (decided, B5; shared GemsForge body font) | A **semi-geometric sans** with squarish curves: crisp, a little technical. It has **no italics**, so use weight (700), not italic, for emphasis. |
| Code, file names, schematic labels, card numbers | **IBM Plex Mono** 400/600 (decided, K1; shared GemsForge code font) | An **engineered mono** with slight serifs on i, l and r. Precise. |


Rules:

- Only these three families: Bricolage Grotesque, Manrope, IBM Plex Mono.
- Display tracking about -0.015em. Body never tracked.
- Type scale (proposed; rem at 16px): 0.78 · 0.875 · 1 · 1.25 · 1.56 · 1.95 · 2.44 · 3.05. Use `clamp()` for the top two.
- Body line length 50–65ch, line height 1.5. Headings 1.05–1.2.
- Display fallback: `"Bricolage Grotesque", system-ui, sans-serif`. Body: `"Manrope", system-ui, -apple-system, "Segoe UI", sans-serif` (proposed). Code: `"IBM Plex Mono", ui-monospace, "SF Mono", Menlo, monospace` (proposed).
- Bricolage isn't confirmed in Canva's free library. Manrope and IBM Plex Mono are confirmed in Canva's free library. Proposed: use Manrope ExtraBold as the heading stand-in in Canva.

### Shape and space

- Spacing (proposed) on a 4px grid: 4, 8, 12, 16, 24, 32, 48, 72. Separate sections with space, not boxes.
- Radius (proposed): 6px tags · 10px buttons and inputs (Prism Garden) · 12px cards and tiles · 16px panels · 22px the schematic.
- Schematic wiring uses right angles and 2–3px strokes. Part boxes have small corner radii (3–4px at map scale), like chips.
- Cards: a 4–5px rarity frame with a solid title band. No blurred drop shadows, no glass, no gradients (the only gradient is the conic progress ring).

### Motion

Lively but meaningful, and never frantic.

- Card flip: about 550ms, `cubic-bezier(.2,.8,.2,1)`.
- Progress: the yellow current travels along the wiring to the next part when a deck is finished.
- Earning a card: it lifts, its frame fills in, and it slides into the collection. A badge appears when a set is complete. One moment, no full-screen confetti.
- Correct: the tile settles to the testing green with a small pop. Wrong: a short horizontal shake.
- Honour `prefers-reduced-motion`: replace movement with instant state changes.

## 6. Layout principles

- **Open on the work, not a pitch.** After onboarding, the first screen is the schematic with "you are here" and the next deck.
- **Focus + side rail.** One main object per screen (the schematic, the card, the check) plus a slim rail (terms in this deck, collection progress, other ways to study).
- **Unequal weight on purpose.** One thing leads. If every block is the same size, redo it. A collection grid is the one exception, and even there the newest or rarest card leads.
- **Idea before syntax.** A card front never shows code. File names appear on the back under "where you'll find it", grouped by stack.
- **Stack is a lens, not a page.** Switching stack relabels the same schematic and cards. It never creates a separate layout.
- **Diagrams are drawn, not decorated.** Explanations use small schematics (boxes, wires, arrows), never icon illustrations.
- Responsive: the schematic scrolls or pans on small screens instead of collapsing into a list. The side rail moves below.
- Accessible: visible 3px focus ring, Space to flip, every part on the schematic is a real button with a pressed state.

### The approved layout (owner, 1 Jan 2027)

**Decided:** `design/prototype.html` is the approved layout. Open it in a browser; `#map`, `#deck` and `#check` open each screen.

| Screen | Leads | Side rail |
|---|---|---|
| **Map** | The schematic, labeled in the learner's stack, with learned wiring lit | The selected part's next card, its set count, and a button to the deck |
| **Decks** | One large collectible card to flip and rate, under a small strip of the schematic | The cards in this set, and buttons to the map and the check |
| **Check** | The same schematic, now the answer sheet: the learner picks the part | The question or the files to match, and the explanation |

- **Header:** Map, Decks and Check, then the stack and light or dark. There is no sidebar.
- **During a check:** progress colors and file labels are hidden, so the map can't give the answer away.
- **More than one right box:** where a part has several valid routes, each of its boxes counts as correct.
- **Example:** for a request with an empty name, both `filter` and `service` are right, and the explanation names the other one.
- **Samples only:** the cards, file names, progress and filter/service branch show the layout. Real content comes from the API, and the rule for collecting a card stays the one in #53 (across spaced reviews, not on the first "Got it").
- **Look, decided (owner, 1 Jan 2027, [same thread](https://claude.ai/code/project/chan_01TVU4kYLQeY8LKZXJmbsZKE?thread=cmsg_01TVU4kYLQeY8LKZXJmbsZKETLrAoMJDUjgBuVjopdNcNV)):** these screens use this brief's colors and fonts, as in the prototype, and Dev Wiki stops following the theme picked in GemsForge Studio. This replaces the palette, heading font and Studio picker choices in #99. Built in #167: the app's colors come from the `devwiki` theme in `@gemsforge/tokens`, copied to `design/tokens.css`.
- **Fits the window, decided (owner, 1 Jan 2027, [same thread](https://claude.ai/code/project/chan_01TVU4kYLQeY8LKZXJmbsZKE?thread=cmsg_01TVU4kYLQeY8LKZXJmbsZKETLrAoMJDUjgBuVjopdNcNV)):** "I shouldn't have to scroll the page." On a laptop or desktop the page never scrolls.
- **How it fits (implementation, #170):** compact sizes (14px body, 24–30px page titles, 36px controls with a mouse, 44px on touch). Content longer than the window scrolls in its own pane, with the header and rail in view. Phones scroll as a normal page. New screens follow this. The sizes are the GemsForge/ui defaults (#173): use `--fs-*`, `--space-*` and `--control`, not fixed pixels.
- **Map as built (implementation, #49):** `apps/web/src/features/map/` draws the parts, routes and layers the API returns. Three things differ from the prototype's samples:
  - **Routes:** the API has no filter and service boxes. Its other routes (a controller, or answering without storage) are dashed wires with a label.
  - **Layers:** the API's layer notes are full sentences, so each trace has a pad per part and the notes for the selected part sit below the map.
  - **Progress:** a part lights once every card in its deck is rated "Got it" (#50), and stays lit between visits (#52).
- **Decks as built (implementation, #50):** `apps/web/src/features/decks/` shows one card at a time. Three things differ from the prototype's samples:
  - **Card names:** the API's cards have a question but no short name, so the set lists the questions.
  - **Ratings, not collecting:** the set says how each card was rated. Collecting a card is #53.
  - **Guides:** "Read the guide" or "Read the overview" in the rail keeps the written lessons one step from their deck.
- **Check as built (implementation, #51):** `apps/web/src/features/check/` asks the API's checks on the map. Five things differ from the prototype's samples:
  - **Order:** questions skip along the map instead of following it, because a part's questions are usually answered with that part.
  - **Wrong answers:** the explanation is the check's own, or what the chosen part does. It never names the right part.
  - **Match files:** the files already matched are listed under their part. A check whose jobs name no part shows a plain list of jobs instead of the map. Files from other stacks always show, also with "Only show my stack" on.
  - **Phone:** the question sits above the map and the explanation below it. Keyboard and screen reader order is the same everywhere.
  - **Guide questions:** a guide's own quiz stays inside the guide, under Decks.
- **Review as built (implementation, #52):** `apps/web/src/features/progress/` keeps the ratings and decides when a card comes back.
  - **Count:** "3 due for review" sits after Check in the header, and only shows when something is due. It opens one queue across all decks, longest due first.
  - **Ring:** each part on the map has a small ring for its share of cards rated "Got it". It is hidden during a check.
  - **No loss:** a card that is due again keeps its "Got it" and its part stays lit until the learner rates it lower.
- **Peek as built (implementation, #48):** on a concept's page, Peek opens another stack beside the learner's own and never changes their stack.
  - **With code (#187):** every concept has examples, and all of one concept's examples show the same scenario, so two stacks can be compared. Long lines scroll inside the code box, as in the guides, so the code keeps its indentation.
  - **Code colors (#194):** every code block colors keywords, strings, types, functions, numbers and comments with the theme's `--code-*` tokens, as Gem Life's page editor does (owner request, 2 Jan 2027, [project thread](https://claude.ai/code/project/chan_01TVU4kYLQeY8LKZXJmbsZKE?thread=cmsg_01TVU4kYLQeY8LKZXJmbsZKE4BpbuntB2zBgf6Bx2CV5jb)). Use `apps/web/src/features/code/CodeBlock.tsx` for any new block. Text that isn't code stays plain.
  - **Without code:** where a concept has no example for a stack, such as DTOs in Redux, Peek shows the API's note on what changes there, if it has one, and says "No Redux example yet".
  - **"Only show my stack":** it sits with the stack choices on the setup screen. It hides Peek, other stacks on card backs and lessons for other stacks.
- **Build stories:** #167 (frame), #170 (fit), #173 (shared sizes), #49 (map), #50 (decks), #51 (check).

## 7. Do / Never

### Do

- Make the schematic the first thing you see, and the collectible card the thing you remember.
- Show progress through the schematic (lit wiring, part rings) and the collection (cards earned, sets complete).
- Use the three trace colors consistently everywhere a layer appears.
- Write short, plain labels in sentence case ("Send each URL to the right code").
- Keep it fresh and soft: mist, white, forest, one yellow.
- Never use warm beige, linen or kraft as the page color (that reads as P2 "field notebook").

### Never (owner's decisions)

From the interview:

- **Hero + three cards**: a centered headline, subtitle and CTA, then three equal feature cards.
- **Same-size card grid** where nothing leads (outside the collection view).
- **Dashboard chrome**: an admin sidebar with stat tiles and charts.
- **Marketing landing page** inside the app.
- **Emoji or stock icon sets** standing in for meaning or diagrams.
- **Code-first screens**: syntax before the idea is clear.
- **Fake metrics**: streak flames, XP, leaderboards, vanity stats. Collections and badges are fine because they record real mastery.
- **Changing the logo or wordmark.**

From the pickers:

- **Bubbly display fonts** (T6 Unbounded, T8 soft Fraunces): "too bubbly and appear like AI's first selection for a bubbly page".
- **Flat, generic palettes** (P2 kraft paper, P4 museum black and white): "fall flat and appear generic".
- **A warm beige or linen page** (the P5 page color): it read like P2's field notebook.
- **Flat hairline cards** (C1): a white box with a thin gray border.
- **Hand-drawn styles** (C4 index card, M3 sketchy trail).

Not picked, but not banned: P6, P7, M1, M4. P3 was the second color choice.

### Never (proposed)

These are suggestions, not the owner's decisions:

- Purple/blue gradients, glassmorphism, blurred shadows, neon glows.
- Yellow or accent colors used as decoration, or as large fills.
- Title Case Headings, exclamation marks, "Unlock your potential" copy.

## 8. References

| Reference | Take this | Not this |
|---|---|---|
| Circuit schematics | Right-angle wiring, chip-like parts, monospace labels, several valid paths | Literal PCB green, solder textures |
| Trading cards | Frame, title band, card number, rarity, sets worth completing | Holographic foil, aggressive art |
| Elevate, Peak | Polished, satisfying micro-feedback; each activity feels crafted | Brain scores, leaderboards |
| Brilliant.org | Concept first, diagrams you can interact with, short steps | Heavy illustration style |
| Codecademy, Mimo | Bite-size lessons that meet real code at the right moment | A code editor as the main surface |

### Existing work in this repo

- `design/prototype.html`: the **approved layout** (section 6). Where it differs from the older files below, it wins.
- `design/devwiki-concept-map-redesign.html`: superseded as a layout by `design/prototype.html`. The earlier direction the owner liked: the dark map, flip card and check games. Keep its interactions (walk the map, flip and rate, match file → idea, "reject here" with an explanation). Its straight-line map is superseded by the schematic, its hard-shadow card by the collectible card, Its mist background stays.
- `design/taste-picker.html` and `design/taste-picker-round2.html`: the options the owner chose from. Picked: T3, P1 (P3 second), C3, M2. Round 2 showed body and code fonts as "shared", which was a proposal; the owner later picked B5 Manrope and K1 IBM Plex Mono in `design/font-picker-body-code.html`.
- `design/devwiki-redesign-concepts.html`: older exploration (Flashdeck, Trail, Lens).
- `design/tokens.css`: this brief's colors as the app uses them, copied from the `devwiki` theme in GemsForge/ui by `Scripts/sync-design-tokens.mjs`. Never edit it by hand.
- `apps/web/src/styles.css`: the app's styles. They use those tokens and the three fonts (#167).
- `apps/web/src/schematic.css`: this brief's trail, layer, rarity and wire colors, which the shared theme has no name for (#49).
- A "minimal concept atlas" direction from Codex was rejected as a generic minimal website.

## 9. Glossary

- **Grotesque**: a sans-serif style with slightly irregular, characterful shapes (Bricolage). It contrasts with **geometric** fonts, built from circles and straight lines (Avenir, Albert Sans, Figtree), and **rounded** fonts, whose letter ends are softened (Nunito, Comfortaa).
- **Display font**: the font used for big headings and titles. **Body font**: the one for reading text.
- **Palette**: the small set of colors an app is allowed to use. **Accent**: the one color that pops (trail yellow). **Saturation**: how intense a color is. **Jewel tones**: deep, rich accents like turquoise and orchid (used by the other GemsForge apps, not devwiki).
- **Contrast**: how different two colors are in lightness. High contrast is easier to read.
- **Schematic**: a diagram that shows how parts connect, not where they physically sit.
- **Trading-card framing**: a colored border, title band, number and rarity that make a card feel collectible.
- **Rarity**: a label (common, rare, epic, legendary) for how hard a card was to earn.
- **Skeuomorphic**: imitating a real-world object, like ruled paper or handwriting.
- **Neo-brutalist**: thick black outlines and hard, unblurred shadows.
