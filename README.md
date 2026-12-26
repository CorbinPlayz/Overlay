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

## Ban hammer and jail films
`cinema.js` draws both in real 3D (three.js, a small copy in `vendor/`). The stream overlay loads it a few seconds after it opens. On a computer without a working graphics chip, or if OBS has browser hardware acceleration turned off, the older flat versions play instead.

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
`sounds/` holds the control panel sounds (see `sounds/LICENSE.txt`). Stream sounds are generated in code.

## Windows app

`desktop/` is an Electron wrapper that opens the live control panel in its own window (no browser). The Remote's **Release** button pops out a small always-on-top window. Updates to the website show up in the app automatically; the app itself only needs rebuilding if `desktop/` changes.

The GitHub Action **Build Windows app** builds it on GitHub's servers and publishes the installer under **Releases, windows-app**. Run it from the Actions tab (**Run workflow**), or it runs by itself when `desktop/` changes.

`portal.html` is the admin test portal: the control panel, the stream overlay and the clip player on one page, with pretend chat (messages, timeouts, raids) for trying things without real viewers. It only opens up for the admin account. Link: Admin > Overview > Test portal.
