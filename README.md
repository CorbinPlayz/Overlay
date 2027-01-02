# Overlay

Stream overlay with a web control panel.

| File | What it is |
|---|---|
| `index.html` | Front page: what Overlay does, with a rack you can play with |
| `control.html` | Control panel (sign in with Google) |
| `board.html?id=NAME` | Overlay: OBS Browser source, 1920x1080 |
| `player.html?id=NAME` | Clip player window: opened from the Clips tab, captured in OBS |

## The design: clear sheets
Overlay is clear sheets laid over the game, so every page is built from them. The **Live** page has a 3D rack: a sheet pushed down is on stream, a sheet pulled up is off.

- `sheets.css` font, colors and the rack. `panel.css` the control panel. `stack.js` the rack itself.
- `season.js` turns the Christmas look on from December 1 to January 15 on the website. The stream overlay never changes with the season. Add `?xmas=1` or `?xmas=0` to preview.
- `fonts/` holds Archivo (see `fonts/LICENSE.txt`), so nothing loads from Google Fonts.

## The big moments
`show.js` draws goal reached, raid, poll winner, W and L, and the hop when a follower comes in. They are plain page elements in 3D, built when they play and removed after, with the confetti always behind the words. Goal reached, raids and polls wait for each other instead of overlapping. The classic goal look and the counter at the top have their own versions made of plain words. W and L are a small badge that can be moved in the Viewer fun page.

## Opening a tab
`tabs.js` gives every tab and sub tab of the control panel its own entrance (curtains for Screens, cell bars for Moderation, and so on). They take about half a second and never block a click.

## The mouse pointer
`cursor.js` gives the control panel its animated pointer. It swaps the picture of the real system cursor. Switch: Look & sound, Make this panel yours, Colors and look.

## Ban hammer and jail films
`cinema.js` draws both in real 3D (three.js, a small copy in `vendor/`). The stream overlay loads only the ones that are switched on, a few seconds after it opens, and lets them go when they are switched off. **Light mode** (Moderation) always uses the flat versions. On a computer without a working graphics chip, or if OBS has browser hardware acceleration turned off, the older flat versions play instead.

- Preview: `board.html?id=NAME&cine=1` forces 3D, `&cine=0` forces the flat versions.
- `fonts/letters3d.json` holds the letter shapes for the stone names, made from Archivo.

## Control panel menu
Live, Scoreboard, Alerts, Chat fun, Moderation, Look & sound, Help (and Admin for the admin account).

Setup steps are in the panel under **Setup guide**.

## Clips
- Accepts YouTube, TikTok and Instagram links from Twitch chat. Nothing plays until Play is pressed.
- The control panel and clip player must be open in the same browser.
- Instagram needs a click in the player to start, and does not close on its own.
- To catch up on missed chat, the panel asks recent-messages.robotty.de (a third-party service).

## Sounds
`sounds/` holds the control panel sounds (see `sounds/LICENSE.txt`). 

`sfx.js` holds every stream sound, for the overlay and for the panel's previews. The volumes in `TRIM` even them out. The recorded choices use these files, and until a file is there a sound made in code plays instead: `goal-rise`, `goal-hit`, `goal-fanfare`, `goal-crowd`, `confetti` (goal reached), `raid-horn`, `raid-hit` (raid), `follow` (new follower), `timer-bell` (timer ends), all `.mp3` in `sounds/`. Trim the silence from the start so they land on time. The overlay picks up replaced sound files within 5 minutes.

## Windows app

`desktop/` is an Electron wrapper that opens the live control panel in its own window (no browser). The Remote's **Release** button pops out a small always-on-top window. Updates to the website show up in the app automatically; the app itself only needs rebuilding if `desktop/` changes.

The GitHub Action **Build Windows app** builds it on GitHub's servers and publishes the installer under **Releases, windows-app**. Run it from the Actions tab (**Run workflow**), or it runs by itself when `desktop/` changes.

`portal.html` is the admin test portal: the control panel, the stream overlay and the clip player on one page, with pretend chat (messages, timeouts, raids) for trying things without real viewers. It only opens up for the admin account. Link: Admin > Overview > Test portal.

## Overnight
`night.js` holds the bit sound list and runs bit sounds, the countdown to a clock time, and the blackout. The stream overlay, control panel and Remote share it. `night-panel.js` is the page in the panel (Chat fun, Overnight).

- **Bit sounds:** files are `sounds/bits/NAME.mp3`, with the names in `NIGHT_TIERS`. Missing files are skipped. Every file is brought to its level's loudness when it plays, with a hard limit on top, so no editing is needed.
- **Blackout:** covers the picture by itself. To also cut the camera and mic it switches OBS to a scene called `Blackout`, which needs the overlay's Page permissions set to Full access and the mic added inside the normal scenes. It stays black until someone ends it.

## Move things
`arrange.js` is the page where every piece is placed in one picture (Look & sound, Move things). It uses the same `MVK` list, saving and corner handles as the small "Move the ..." boxes. To make a new piece movable, add it to `MVK`, to the position list in `board.html`, and to `KEYS` and `LIVE` in `arrange.js`.

## New Year ball drop
`newyear.js` draws it all on one canvas (`#nyBox`) from one number: seconds since midnight, on the clock of the computer running OBS, corrected with the server time. It starts at 11:59:00 PM on December 31 and is gone 23 seconds after midnight. Board keys: `nyOff`, `nyTest`, `nySide`. It covers the whole 1920 by 1080 picture but is see-through, and the middle stays clear for the camera.

## Photos and added sounds
`media.js` (shared) stores and loads the files, `media-ui.js` and `media.css` are the Photos and My sounds boxes. They are on the control panel (Look & sound) and on `upload.html`, which opens in any browser for approved accounts.

- Files: `media/BOARD/FILE` = `{ t, d }` (type, base64). They are not part of the board record, because every page loads that whole. Each device keeps a copy, so a file is downloaded once. Photos are shrunk to 1600 px, sounds can be 2 MB.
- Board keys: `pics/ID/...`, `snds/ID/...`, `sndPlay`, `sndStop`. Always save single values (`pics/ID/x`), never the whole photo, so two people can edit at once.
- A sound picked for an event is saved as `s_EVENT = 'u:ID'`. If it gets deleted, the event uses its normal sound.
- The database needs the rule in `media-rules.json` (the page shows it to the admin when an upload is refused).

## Colors and looks
`looks.js` lists every piece on stream with the colors it has in the normal look and in the classic look (plain bold words, black shadow, no cards). The overlay and the panel share it. `looks-panel.js` is the box on the Style page, with a preview made from the real overlay (`?measure=1` and `lookShow`).

- Saved on the board as `kc_PIECE_COLOR` (a hex color), `lk_PIECE` (`classic` or `normal`) and `lkAll` (`classic`). The goal keeps using `gStyle`. The goal, goal reached and raid keep the color names they always had. Nothing saved means the piece follows the shared colors.
- To add a piece: add it to `items` and `demo` in `looks.js`, and give it `.cls` styles in `board.html`.
- In the classic look the ban hammer and the jail are words only (the 3D scenes are not loaded), and the boss fight keeps its picture without the frame.
