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
