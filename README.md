# Overlay

Stream overlay with a web control panel.

| File | What it is |
|---|---|
| `control.html` | Control panel (sign in with Google) |
| `board.html?id=NAME` | Overlay: OBS Browser source, 1920x1080 |
| `player.html?id=NAME` | Clip player window: opened from the Clips tab, captured in OBS |

## Control panel menu
- **Stream:** Live, Scoreboard, Screens
- **Alerts:** Goal, Raid
- **Chat:** Clips, Word game
- **Customize:** Style, Sound
- **Help:** Setup guide, Requests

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
