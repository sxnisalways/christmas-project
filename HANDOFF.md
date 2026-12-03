# Christmas Wonderland — Handoff (v0.13.0 / Phase 4 Complete)

## 1. Current State
- **Version**: `0.13.0` (GitHub: `sxnisalways/christmas-project`, branch `main`)
- **Stack**: HTML + CSS + Vanilla ES Modules + Canvas 2D + Web Audio API (zero runtime npm dependencies, zero external image/audio files, mobile/iPad-first).
- **Phase Status**:
  - **Phase 1 (v0.8–0.10)**: Village scene, autonomous walking & bridge crossing, bedroom/wardrobe, Pip guide, 4 ✦ activity points, character card.
  - **Phase 2 (v0.11.0)**: Player profile persistence (`cw.v1.profile`), onboarding & returning welcome, Photo Mode & 6-slot Gallery (`cw.v1.photos`), PNG Memory Card export, photo-only Memory Board (1 photo per player).
  - **Phase 3 (v0.12.0)**: Personal Christmas Tree Decoration (`cw.v1.tree`), Personal Build Your Snowman (`cw.v1.snowman`), Special Events (Aurora, Meteor Shower, Santa Arrives, Snowstorm every 40–65s), Villager & Pip reactions, Memory Moments integration.
  - **Phase 4 (v0.13.0)**: Offline-first Supabase Backend (`players`, `memory_board_posts`, RLS, `board-photos` Storage bucket), Player Bio, Visitors System (online roster panel, show 4–6 visitors in world, floating name tags, Read-Only Visitor Profile Card), Community Memory Board (1 shared photo per player + village gallery), and copyright-free Web Audio API Christmas music-box BGM + ambience + SFX.

## 2. Persistence & Backend Schema
### LocalStorage Keys (All backward-compatible `v: 1`)
- `cw.v1.profile`: `{ v: 1, name, bio, joined, onboarded, look }`
- `cw.v1.photos` + `cw.v1.photo.<id>`: 6-slot gallery + 1 pinned board photo
- `cw.v1.tree` & `cw.v1.snowman`: **Personal/local only** (intentionally not shared per user decision)
- `cw.v1.auth`: Supabase Anonymous Auth session (only used when Supabase is configured)
- `cw.v1.visitors`: IDs of visitors selected to display in the village
- `cw.v1.audio`: `{ v: 1, muted, volume }`

### Supabase Schema (`supabase/migrations/001_phase4_schema.sql`)
- `public.players`: `user_id (PK)`, `nickname`, `bio`, `look (jsonb)`, `joined_date`, `featured_photo_url`, `is_online`, `last_seen_at`, `updated_at`
- `public.memory_board_posts`: `user_id (PK)`, `nickname`, `photo_path`, `photo_url`, `width`, `height`, `taken_date`, `updated_at`
- Storage bucket: `board-photos` (public read, JPEG `<= 150 KB`, owner-only write `{auth.uid()}/board.jpg`)
- Security: RLS enabled on both tables (`SELECT` public; `INSERT/UPDATE/DELETE` strictly `auth.uid() = user_id`). Only Publishable/Anon Key is allowed in client code (`src/net/config.js` or `window.CW_BACKEND`).
- Setup & backup instructions: see `BACKEND_SETUP.md`.

## 3. Visitors, Audio & Performance Invariants
- **WalkMap & Footprint Integrity**: Giant tree (`164x196`) and custom snowman (`66x90`) remain unchanged; `walkMap` stays at **1,164 cells** (`node tools/check-layout.mjs`).
- **Visitors Display Limit**: `4` on mobile (`< 768px`), `6` on iPad/Desktop (`>= 768px`), dynamically capped to `3` if the frame performance guard triggers (`average > 18ms` over 90 frames).
- **Online/Offline Presence**: 45s heartbeat while tab is visible, `keepalive` offline beacon on `pagehide`/`visibilitychange`, 2-minute staleness cutoff, 30s outfit/status sync for displayed visitors, 20s poll while Visitor Panel is open.
- **Audio (`src/audio/sound.js`)**: Web Audio API bar-accurate Christmas music-box medley (*We Wish You a Merry Christmas* 3/4 + *Jingle Bells* 4/4) + winter wind/bedroom fireplace ambience + activity/event SFX. Includes iOS Safari `navigator.audioSession.type = 'playback'` + silent WAV unlock so sound plays reliably on iPhone/iPad, pauses when tab is hidden, and respects user mute/volume preferences.

## 4. Free Tier Limits & Cost Notes (Supabase)
- **Database (500 MB free)**: 10,000 players + board metadata ≈ 10–15 MB.
- **Storage (1 GB free)**: 1 compressed JPEG (`<= 120 KB`, typically 40–65 KB) per player ≈ 15,000–20,000 photos; replacing a photo overwrites `{uid}/board.jpg` with zero orphan growth.
- **Auth (50,000 MAU free)**: Anonymous JWT is persisted per browser in `cw.v1.auth`.
- **Inactivity Pause**: Free Supabase projects pause after 7 days with zero requests (see `BACKEND_SETUP.md` for keep-alive tip).

## 5. Build & Verification
- Layout integrity check: `node tools/check-layout.mjs`
- Local preview server: `python3 -m http.server 8000` (add `?mock=1` to preview mock Visitors & Community Board without live Supabase keys)
- Single-file HTML build: `python3 tools/build.py` (outputs `christmas-wonderland-0.13.0.html`).
