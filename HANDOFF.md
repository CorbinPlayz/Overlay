# Handoff (saved 2026-12-25)

## For the next chat
Branch `boss-fight-refine` holds unfinished work. It is NOT on `main`, so it is not live.
Do not merge this file into `main`.

## How to talk to the user
Respectful, plain, short. Assume non-technical.

## Project
Stream overlay toolkit for streamer Caleb. Live: https://corbinplayz.github.io/Overlay/ (GitHub Pages + Firebase).
`board.html` = stream overlay, `control.html` = control panel, `remote.html`, `portal.html` (admin test page).

## Already live on main
- Both screens stay in step (stop/start of word game, cloud, poll, fight; shared clip queue).
- Boss fight v1: Chat fun > Boss fight. Chat votes 1-4, 7 rounds, about 5 min, 3456 paths, 4 endings.

## Current task: "refine each path to your best ability"
Done on this branch:
- 54 outcomes across the 23 choices (most have a good and a bad result), 2 narration lines and 2 dragon replies each.
- Dragon speech bubble each round; questions change with earlier choices; ending recap line.
- Lasting damage drawn on screen (wing holes, tail bandage, head bump, wet, soot, guard ally).
- Voting 23s, result 14s.
- Checked: all paths simulated with no errors (win about 34%, flee 30%, lose 22%, pet 14%). Page scripts parse.

Still to do:
1. Look at every outcome on screen. A screenshot run captured 32 of 54 and they were never reviewed.
   Look at speech bubble placement, damage art position, and whether scenes are clipped.
2. Run a full fight with fake chat, plus the two-screen test.
3. Remove HANDOFF.md, merge into main, push, tell the user to refresh both control panels and the overlay in OBS.

## Testing notes
Playwright, with firebase-app routed to a small stub that keeps data in memory
(`window.__SEED`, `window.__push(path, obj)`, fake `WebSocket`). The old test scripts were in
a temporary folder and may be gone.
`board.html` and `control.html` use CRLF line endings.

## Other open items
- Sounds: user wants real recordings, not synthesized. Optional files: `sounds/bf-roar.mp3`,
  `bf-hit.mp3`, `bf-hurt.mp3`, `bf-win.mp3`, `bf-lose.mp3`, `bf-vote.mp3`.
- Not yet tried on real OBS or Twitch.
- Clip chat bot accept/reject replies never confirmed on real Twitch.
- `portal.html` has no boss fight test button.
