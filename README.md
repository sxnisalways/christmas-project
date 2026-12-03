# Christmas Wonderland

0.13 (Phase 4, Community, Visitors & Shared World): offline-first Supabase
backend layer (`001_phase4_schema.sql`, `BACKEND_SETUP.md`, zero-dependency REST
client, Anonymous Auth, RLS, `?mock=1` local preview), player bio on Character
Card, Visitors System (online roster panel, choose 4–6 visitors to walk in the
village with floating name tags & Read-Only Visitor Profile Card), Community
Memory Board (1 shared JPEG photo per player + village gallery), and
copyright-free Web Audio API Christmas music-box medley (*We Wish You a Merry
Christmas* + *Jingle Bells*), winter ambience, and activity/event SFX. Christmas
Tree Decoration and Build Your Snowman remain personal per player.
0.12 (Phase 3, Activities, Events & World Experience): interactive Christmas
Tree Decorator (5 categories, live preview, persisted in `cw.v1.tree`), Build
Your Snowman (7 part categories + custom name & message, persisted in
`cw.v1.snowman`), periodic Special Events (Aurora, Meteor Shower, Santa Arrives
with flying sleigh & reindeer, Snowstorm) every 40–65 seconds with villager and
Pip reactions, updated Pip tips/expressions, and clean Memory Moment capture
across all activities and events.
0.11 (Phase 2, Personal Memories): player profile (nickname, outfit, join date)
saved in `localStorage`; first-time onboarding (Pip greeting -> nickname ->
bedroom wardrobe -> village tips) and returning-player welcome; photo mode with
Memory Card preview (JPEG 90), 6-photo gallery, PNG save-to-device with Memory
Card frame, and photo-only Memory Board ("My Photos", 1 photo per player).
0.10: tap the player's character to open its character card (sample name, tag and
date; nothing is saved).
0.9: the player's character can walk across the bridge to the far bank and back,
and makes a crossing trip every few minutes. To open the way, three fence posts
by the bridge head (one of them with a lamp) are left out, the lamp on the
near-side top post of the bridge is gone, and the villager at the bridge stands closer to
the bakery. Both bridge rails are complete.
0.8 (Phase 1, Pip and activity points): Pip the elf says hello and gives short
tips; four activity points marked with a sparkle badge; the Christmas tree and
snowman open a close-up window; the player's character stops to look at the
tree, snowman and Memory Board on its own. There are fewer villagers (six), and
the player's character has a gold ring on the ground.
0.7 (Phase 1, Autonomous Character Movement): the player wanders the plaza on
its own.
0.6 (Phase 1, Bedroom & Outfit): the player has a bedroom and a wardrobe.
0.5: one player character stands in front of the tree plaza (no walking).
Milestone 2: tap or click the Memory Board to open its window. Built on 1.2, the
village scene redesigned to follow the art-direction reference
image. Pixel art, Canvas 2D, vanilla ES modules. No runtime dependencies, no
required build step, no image files.

## Preview

ES modules do not load from `file://`, so serve the folder:

    cd christmas-wonderland
    python3 -m http.server 8000

- Same computer: open http://localhost:8000
- iPad or phone on the same Wi-Fi: open http://COMPUTER-IP:8000
- Local community preview (mock visitors & board): open http://localhost:8000/?mock=1
- Live Supabase backend: see `BACKEND_SETUP.md`
- No computer: upload the folder to any static host (for example GitHub Pages).

Add `?debug` to the address to see frame rate, draw time and canvas size.

## Controls

| Action     | Touch      | Mouse / keyboard        |
|------------|------------|-------------------------|
| Look around| drag       | drag, arrow keys        |
| Zoom       | pinch, + - | wheel, `+` `-`          |
| Re-center  | star button| star button, `0`        |
| Visitors Panel | top-left `ผู้มาเยือน` button | click; `Esc` closes |
| Music & Volume | top-left `♫` button | click; `Esc` closes |
| Photo mode | camera button | click; `Esc` exits   |
| Memory Board (Personal + Community) | tap it or its badge | click; `Esc` closes |
| Christmas Tree Decorator | tap the tree or its badge | click; `Esc` closes |
| Build Your Snowman | tap the snowman or its badge | click; `Esc` closes |
| Pip's tips   | tap Pip; tap the bubble to go on | click |
| Character card & gallery | tap your own character | click; `Esc` closes |
| Visitor Profile Card | tap a visitor or their name tag | click; `Esc` closes |
| Bedroom      | tap the house button, the `My Home` sign, its badge or that cottage | click; `Esc` goes back |
| Wardrobe     | tap the button or the wardrobe in the room | click |

## Structure

    index.html            page shell, HUD pills, camera buttons, event banner and dialogs
    styles/main.css       full-screen canvas, HUD, buttons and dialogs
    BACKEND_SETUP.md      Supabase setup, RLS security & backup guide
    supabase/migrations/  001_phase4_schema.sql (players, memory_board_posts, RLS, bucket)
    src/main.js           wires everything and runs the loop
    src/config.js         tuning values and the reference-to-world conversion
    src/net/              config.js  supabase-client.js  community.js
    src/audio/            sound.js (Web Audio Christmas BGM, ambience & SFX)
    src/engine/           camera.js  input.js  loop.js  renderer.js  hit.js
    src/ui/               memory-board.js (personal + community photo board)
                          visitor-panel.js (online roster, HUD pill & name tags)
                          bedroom.js (bedroom and wardrobe window)
                          modal.js (shared window behaviour)
                          closeup.js (generic object close-up window)
                          tree-decorator.js (Christmas tree decoration studio)
                          snowman-builder.js (Build Your Snowman studio)
                          pip-bubble.js (Pip's speech bubble)
                          profile-card.js (player & visitor profile card)
                          name-modal.js (nickname, bio & storage notice)
                          photo-mode.js (photo HUD, preview and full notice)
                          gallery.js (6-slot gallery, viewer & community photo viewer)
    src/art/              palette.js  painter.js  font.js  characters.js
                          buildings.js  trees.js (giant tree + custom ornaments)
                          snowman.js (modular custom snowman renderer)
                          sleigh.js (Santa sleigh & reindeer frames)
                          props.js  ground.js  room.js (bedroom)  home-sign.js
                          pip.js (Pip frames incl. happy & lookUp)
                          ring.js (player gold & visitor frost rings)
                          badge.js (activity badge)  visit-mark.js
                          card-art.js (card icons and pictures)
                          memory-card.js (PNG Memory Card export)
    src/world/            layout.js (village data)  scene.js (assembly)
                          actors.js (villagers + event reactions)
                          visitors.js (displayed online visitors + display limits)
                          player.js (player)  outfit.js (wardrobe choices)
                          walker.js (autonomous walking)  walkmap.js
                          activities.js  visits.js  pip.js  guide.js
                          bridge.js  clearings.js  profile.js
                          storage.js (profile + bio localStorage)
                          photos.js (gallery and board localStorage)
                          decorations.js (personal tree & snowman localStorage)
                          events.js (Special Events scheduler)
    src/effects/          sky.js  lights.js  particles.js  snow.js
                          events-fx.js (Aurora, Meteor, Santa, Snowstorm overlays)
    tools/check-layout.mjs  optional layout check (needs Node)
    tools/build.py          single-file HTML bundler (needs Python + esbuild)

## How it renders

Three stacked canvases, all at art resolution:

1. `sky`: gradient, stars and green aurora. Only as tall as the visible sky,
   redrawn about three or four times a second.
2. `game`: baked ground (mountains, forest, snow, plaza, streams, ice),
   depth-sorted sprites and steady glows. Redrawn only when the camera moves.
3. `fx`: bulbs, star gleam, villagers, motes, smoke and snow. Redrawn every
   frame. Each villager is re-composed only when it moves or changes pose;
   pixels covered by a nearer sprite are erased.

CSS enlarges them so one art pixel covers a whole number of device pixels.
The loop is capped at 30 fps and pauses when the tab is hidden. Views above
2.5 million art pixels (fully zoomed out) animate effects at half rate. If
drawing is slow, the snow thins out. "Reduce Motion" calms the effects.

## Camera

The default zoom is the largest whole-number scale that shows about
`CONFIG.frame` (a screen up to `frame.slack` too small still gets it). The view
centres on the composed village (`CONFIG.core`, the reference image at half
size). On tall phones `CONFIG.narrow` keeps scale 2 so people stay readable;
the sides are cropped and you drag to see them. You can zoom 1 step out and
3 steps in. Screens whose default scale is 1 cannot zoom out further.

## Tap targets

`input.js` reports a tap (one pointer, moved 10 CSS px or less). `main.js` first
asks whether it landed on Pip's bubble or on Pip, then on the middle of an
activity badge, then on the player's character, and last `hit.js` tests the
scene. Pip and the player have tap areas of at least 44 CSS px each way. Where a
tap is in both, the one whose middle is nearer to the finger takes it (Pip on a
tie); the bubble still comes first.
Within 12 CSS px of an activity badge (or on the drawn badge) the badge wins.
Out to 22 CSS px it still counts, unless another target is drawn right under the
finger. Otherwise the real pixels of the object are tested, with 8 CSS px of
tolerance. A tap never tells the character where to walk. Windows and the bubble
are HTML outside `#stage`; windows block the camera, and the bubble lets drags,
pinches and the wheel pass through.

## Activity points, Pip and visits

- **Activity points** are listed in `activities.js`: which scene objects can be
  tapped, where the badge goes (measured from the object's pixels), `view` for
  the close-up window and `visit` for places the character walks to.
- **Pip** stands at `PIP.at` in `layout.js` and is not one of `PEOPLE`. All of
  Pip's lines are in `guide.js`: three greetings, then one tip per tap. A line
  stays 5 seconds; the clock waits while the bubble cannot be seen. A line can
  make badges (`mark`) and the corner house button (`homeButton`) blink.
- **The bubble** never covers the player's character, Pip or the camera
  buttons, and avoids the badges when there is room. It may cover scenery.
  Nothing is saved, so Pip says hello every time the page is opened.
- **Visits:** every third trip goes to the tree, snowman or Memory Board, never
  the same one twice running, and looks for 4 seconds. It opens and changes
  nothing. `visits.js` picks each standing spot from the sprites and walk map.
  The house is not visited because the walk area does not reach it.
- **Known limit:** there is no open ground in front of the Memory Board, so the
  character stands in front of the snowman (covering part of it) and turns to
  the board.

## Character card

Only the player's own character opens it; villagers cannot be tapped. The
character stands still and the camera does not move while it is open. The
portrait is the in-game sprite in the current outfit, enlarged. "Memory Moment"
is composed from the real scene; it is not a photo the player took. Name, tag and
join date come from `SAMPLE_PROFILE` in `profile.js`, and the card says it is a
sample. In portrait on narrow screens it is one column, and in short landscape
three; if the screen is still too short, the card scrolls inside. Beside the
photo the words must fit: `profile-card.js` makes the photo smaller (down to 84
CSS px) or, failing that, puts the words under it.

## Extending


- **Positions** in `src/world/layout.js` are `[x, y]` pixels on the 1672 x 941
  reference image, at the spot where the object touches the ground. Run
  `node tools/check-layout.mjs` afterwards.
- **Buildings:** add an entry to `BUILDINGS`; generators are in
  `src/art/buildings.js`.
- **New prop:** return `{ image, ax, ay, lights, bulbs, smoke }` from a
  generator and `place()` it in `src/world/scene.js`.
- **Villagers:** `PEOPLE` sets position, outfit (`hair`, `coat`, `style`,
  `hat`, `scarf`, `back`) and mode (`idle`, `stroll`, `skate`). Behaviour lives
  in `src/world/actors.js`. There is no pathfinding or collision yet.
- **Player:** `PLAYER` in `layout.js` sets position and outfit. State is
  `scene.player` (`src/world/player.js`), kept out of `scene.actors.list`.
  Add controls in its `update(dt)`. The renderer depth-sorts it with the
  villagers. It is not called when "Reduce Motion" is on, so movement added
  later must be updated outside that check in `main.js`.
- **Walking:** `walker.js` holds speed, trip length, rest times and crossing
  times at the top.
  It moves only `scene.player`; there is no tap-to-move. It stands still while
  the Memory Board is open, is not run while the bedroom is open, and does not
  run with "Reduce Motion". `walkmap.js` builds the open ground once from the
  real sprites: inside `PLAZA`, `LANDINGS` or the bridge deck, feet clear of
  every object (light strings excepted; on the deck the rail pixels too), outside the tree ring, clear of standing villagers and stroll
  lines and Pip. Only ground connected to `PLAYER.at` is used, so moving
  `PLAYER`, `PIP` or a villager can change the area and the visit spots.
- **Bridge:** `BRIDGE` in `layout.js` shapes it and `RAIL_SPANS` in `bridge.js`
  divides its rails. `walkmap.js` never lets a step pass through a rail line.
  The walkable deck runs a little past the rail ends (`DECK.end`); without that
  the rail pixels close the way onto the bridge. The `gate` posts of a fence run
  in `layout.js` are not placed. Their art is still generated, so the rest of
  the village is drawn the same.
- **Crossing trips:** every 2 to 3 minutes (`CROSS_EVERY`), on its next trip
  that starts away from the bridge, the character walks to the far bank, rests
  3 to 5 seconds and comes back. The clock stops while the walk is paused. The
  passage is narrow: after changing the bridge, fences, `LANDINGS` or the
  villagers near them, check that it can still be walked.
- **Outfits:** add a choice to `WARDROBE` in `src/world/outfit.js`. A new hat
  shape also needs drawing in `paintChibi` (`src/art/characters.js`).
  `player.setLook(patch)` is the only way the outfit changes; to save outfits
  later, store `player.look` there and pass it back to `createPlayer`.
  Nothing is stored now, so a reload brings back the first outfit.
- **Bedroom:** art in `src/art/room.js`; `WARDROBE_BOX` must stay over the
  drawn wardrobe. The village loop is paused while the room is open. `HOME` in
  `layout.js` picks the cottage that leads there.
- **Glow occlusion:** `effects/lights.js` hides covered lights once at start.
  Villagers do not block glows.

Player character: on screen, not covered, standing still, blinking and separate
from the villager list, checked on iPad, phone and desktop viewport sizes.

Bedroom and wardrobe: entrances, all 38 choices, the outfit showing in the
village, blocked camera input, list swiping and rotation, on iPad, phone,
320 px phone and desktop viewport sizes in headless Chromium.

Walking (version 0.7): two simulated hours with every frame checked (on open
ground, feet on no object, distance to villagers, speed), live checks with the
bedroom, Memory Board, camera buttons and "Reduce Motion". On a 320 px wide
phone part of the area starts off screen.

Version 0.8, in headless Chromium: activity points, close-ups, Pip's bubble and
visits on iPad, phone, 320 px phone and desktop viewport sizes; bedroom, wardrobe,
Memory Board, camera and walking checked again; three simulated 40-minute walks
with no step off open ground, onto an object or a jump. On phones some badges
start off screen (on a 320 px wide phone only the tree's shows), and badges look
small, about 10 CSS px.

Version 0.9, in headless Chromium: the earlier activity, board, bedroom,
walking, Pip and camera checks run again; three simulated 40-minute walks, in
which every crossing trip that started also finished (14 or 15 per walk, 33 to
56 seconds each), with no step off open ground, through a rail or onto anything
but the rails at the foot of the bridge, and no jumps; windows opened in the
middle of a crossing on four viewport sizes.

Known limits of the crossing: at the foot of the bridge the near rail hides the
character's legs. Because of the crossing trips there are fewer visits (about
38 in 40 minutes). The first crossing trip starts two minutes or more after the
page opens, although an ordinary walk may cross earlier.

Version 0.10, in headless Chromium: the character card on nine viewport sizes and
with "Reduce Motion"; taps with Pip and the player close together on eight sizes;
the earlier checks run again.

## Not in this milestone

The reference image's title, menus and bottom bar. User-controlled walking,
camera follow, decorating the tree or snowman, shared decorations and shared
memories across players (Phase 4), tapping on other objects, sound, database,
accounts, multiplayer, offline install (PWA).

## Testing status

Checked in headless Chromium: default framing on iPad 9, iPad 10/Air, mini,
Pro 11 and Pro 12.9 viewport sizes (both orientations; on iPad 9 landscape about
18 CSS px of the left market hut falls outside the screen); phone and desktop
screenshots; drag, pinch, wheel, buttons, keys, recenter, rotation, world edges,
animation and villager movement on an iPad-sized view.
**Not yet tested on real Safari, a real iPad or an older physical device.**

Memory Board: opening, closing, blocked camera input and touch scrolling checked
with mouse and emulated touch on desktop, iPad and iPhone viewport sizes. On a
tall phone the board starts mostly off screen; drag to reach it.
