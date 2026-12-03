# Christmas Wonderland — Handoff (v0.12.0 / Phase 3 Complete)

## 1. Current State
- **Version**: `0.12.0` (GitHub: `sxnisalways/christmas-project`, branch `main`)
- **Stack**: HTML + CSS + Vanilla ES Modules + Canvas 2D (zero runtime dependencies, no image assets, mobile/iPad-first).
- **Phase Status**:
  - **Phase 1 (v0.8–0.10)**: Village scene, autonomous walking & bridge crossing, bedroom/wardrobe, Pip guide, 4 ✦ activity points, character card.
  - **Phase 2 (v0.11.0)**: Player profile persistence (`cw.v1.profile`), onboarding & returning welcome, Photo Mode & 6-slot Gallery (`cw.v1.photos`), PNG Memory Card export, photo-only Memory Board (1 photo per player).
  - **Phase 3 (v0.12.0)**: Christmas Tree Decoration, Build Your Snowman, Special Events (Aurora, Meteor Shower, Santa Arrives, Snowstorm), Villager & Pip reactions, Memory Moments integration, mobile performance guard.

## 2. Persistence Schema (`localStorage`, Phase 4-Ready)
All keys are versioned JSON payloads designed to serialize cleanly to a future backend (e.g., Supabase) without changing client structures:
- `cw.v1.profile`: `{ v: 1, name, joined, onboarded, look }`
- `cw.v1.photos` + `cw.v1.photo.<id>`: gallery index (max 6 JPEG 90 data URLs) + `boardIds` (max 1 photo pinned per player)
- `cw.v1.tree`: `{ v: 1, updatedAt, config: { topper, lights, baubles, bows, ornaments } }`
- `cw.v1.snowman`: `{ v: 1, updatedAt, customized, name, message, parts: { body, hat, scarf, nose, face, arms, prop } }`

## 3. Key Architecture Invariants
- **Sprite Bounds & WalkMap Isolation**:
  - Giant Christmas tree stays strictly within `164x196` (`ax=82, ay=174`).
  - Custom snowman stays strictly within `66x90` (`ax=31, ay=83`, base `rx <= 22`).
  - Both use isolated seeded RNGs (`createRng(771225)` and `createRng(991225)`) so `scene.walkMap` (1,164 cells) and `visitSpots` (3 spots) remain unchanged regardless of customization.
- **Special Events (`src/world/events.js`)**:
  - Enabled events: `['aurora', 'meteor', 'santa', 'snowstorm']`.
  - Cooldown: `40–65` seconds for both initial wait and between events (`FIRST_WAIT` and `NEXT_WAIT`).
  - Pauses automatically when a modal/bedroom is open; event banner, Pip bubble, ✦ badges, and reaction icons hide automatically in Photo Mode (`clean: true`).
  - Debug/test helpers on `window.wonderland.events`: `.trigger(id)`, `.stop()`, `.activeId`, `.state`.
- **Mobile & Reduced-Motion Support**:
  - Modals size via flex `height: 100%; min-height: 0` inside fixed `.modal` (never `100vh`) to prevent iOS Safari bottom-bar clipping.
  - Frame loop capped at 30 fps; if average frame draw exceeds 18ms over 90 frames, both `effects.snow.reduce()` and `effects.eventsFx.reduce()` trim particle density.
  - `prefers-reduced-motion: reduce` switches all animations and event overlays to calm mode.

## 4. Build & Verification
- Layout integrity check: `node tools/check-layout.mjs`
- Local preview server: `python3 -m http.server 8000`
- Single-file HTML build: `python3 tools/build.py` (outputs `christmas-wonderland-0.12.0.html` next to repo or `--out <path>`).

## 5. Known Notes for Phase 4
- Persistence is currently client-only (`localStorage`); sharing trees, snowmen, and Memory Board photos across players is planned for Phase 4.
- Memory Board is already capped at 1 photo per player (`MAX_BOARD_PHOTOS = 1`) and photo-only so it maps directly to a shared multi-player board in Phase 4.
- No Tap-to-Move, no camera follow, no chat, and no friend requests by design.
