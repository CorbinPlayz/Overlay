# Handoff: put the ElevenLabs sounds in (branch better-motion, pull request #3)

Delete this whole `handoff/` folder before merging. Everything else for this round is done and tested.

## Status 2026-12-26 (evening)
The ElevenLabs sounds are in (`mk.py` made the files, `tune.py` set the volume, `vid3.py` made the preview). All tests pass. Waiting for the user to hear the preview and say yes before merging. Swapping a version: change its source in `mk.py`, run it, then `tune.py`. Steps 2 to 8 below are done.

The user liked the sounds, then said the tab animations were bad: `tabs.js` was rebuilt as one system (old page fades, new one slides in, gliding highlight, one small touch per tab). `vtab.py` films it. Waiting for a yes to merge.

## Why a new chat
Allowed websites only apply to chats started after the setting changed. `elevenlabsusercontent.com` was added on 2026-12-26.

## What the user wants
- ElevenLabs sounds in place of the ones made in code ("those sound effects suck").
- They must be easy to hear. Do not put anything live until they have heard the new sounds and said yes.
- Keep the jail and ban hammer looks and sounds as they are.

## Steps
1. Work on branch `better-motion`.
2. Call the ElevenLabs tool creative_get_flow_run_status with flow_id `Wx64FCjXX81W8iQJkhud` and the session ids below (at most 20 a call), saved to a file. The download links in the answer are fresh. Do not generate again: it costs credits.
3. `get.py` downloads them (it reads the saved answers), `an.py` prints the length, loudest moment and shape of each version.
4. Pick one version of each, trim silence from the start (keep a few ms), fade the end, save as mono or stereo mp3 in `sounds/` under the name below.
5. `loud.py` then `trim2.py` (twice) evens out the volume in `sfx.js`. `lvl.py` shows what the stream really puts out. Aim near what is there now: about -13 for everyday sounds, -8 for goal and raid.
6. Check the timing: goal reached lands 1.1s in, raid .35s, new follower .6s, W and L .45s, poll winner .35s. `goal-rise` must peak at 1.1s. Offsets are in `sfx.js` (search for `mix(`).
7. Run `t_board.py`, `t_rest.py`, `t_tabs.py`, `t_rack.py`. Paths in the scripts point at /home/claude/overlay, and at an untouched copy of main in /home/claude/corbinplayz/overlay.
8. Add the sounds to `sounds/LICENSE.txt` (made by the user with ElevenLabs). Record a preview with sound (`vid2.py`), send it, and ask before merging.

## Sounds
| File in sounds/ | Used for | Session ids (one version each) |
|---|---|---|
| goal-hit | goal reached, raid | gEH0Dd4lTmuicwn2uVAn DMVNhfL3ofyioDfZrtkK Jd6WVn9jfJnfVGGxQ9km 47DKSbfgF6Ot12bdbMEd |
| goal-rise | goal reached | 4ZzXhWy2uOF95bEjIuD6 vZ1XcKdoGcM3I7epco8K kBtxV3zhGz2nysh2RRbw aVOwhNZTGLwTMuOx9rZf |
| goal-fanfare | goal reached | DKu5VaOBB5QO1DLE2zRY 83Ab72IhpZbCAqPAebch LH0erHEpTwTaTEmgyc2E EV5T06SLvTRNbVo7K4iu |
| goal-crowd | goal reached | MU2rOo9TbvyJml6AdYUK znLJ9oXyuVqY4IEQetFw 9dTDLFn1CHEBcMLD8Hf6 rD41rQNmc5tGjRshiMHY |
| confetti | goal reached | 2m4og8Cwa63MY5NPsEtc z4YMNnYyU2DEosjCfQ9K cNLgk7VjUkwmt6Lcq6NP Jy6kScztIXhrPsNzOOjj |
| follow | new follower | gJKwnEZfdru0mWjbdA9m oQnW55h0lrfPCnVgOzIv VdDKAnNp8V8OCMVAZI6X iatb2Dmgo1pKGhlusqWO |
| raid-horn | raid | apX1Ba9o4yhSvIh1pGzc qCVcoqhBaHlZH4e7YKJU U9c9mWVM5ry3ToX9yT9R QJgLMZJSChbhJknVqKjr |
| raid-hit | raid drums | 7q9Z1yYry5V9WZLXC0Lq m8fy1H3Yxx2z4iiF9U9p |
| timer-bell | timer ends | pOOBW8saOlbNkZG0iKSJ AZD4fiLBwPTmXjwc2ToO aQLr6JKsk1TL2EE8k1AB Ggjvw4NajSnSVNUaPnsr |
| win | W | FHpDoVnXfQd7P47BSB2G EjnXybqjh6YeEcmQ5ua0 |
| lose | L | 5VSEL9rzuHpoKMEsosHd MwnpYaTMx5objg2UMAiS |
| score-up | score up | qU7NO0FCB2hFrV7UGjWz SW6TPs9WXOih9V8YFBjN |
| score-down | score down, follower lost | fQcUkCcjpDfOq8GyUJT1 vo3iIXetbILRXqHbUpW8 |
| whoosh | screen switch, lower third | KOSAkLeDYZdCy0jqtWHi otIqmOEIpuPvhpOLOCay |
| game-win | word game, poll winner | HFEA0ByXdjVI27jm7hdr mLKfPpirrYNcmnO9FZBL |

`sfx.js` already plays these names by default, and falls back to a sound made in code while a file is missing.

## After that: round 2
Right-click menus, undo, scroll to change numbers, hold to confirm, flipping score digits, hover previews of themes, jail and ban hammer.
