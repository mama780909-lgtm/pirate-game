# Plunderwind

A pirate trading & broadside game for make.fun's "Make the best pirate game"
bounty. Plain static files under `game/` — open `game/index.html` in a desktop
browser (or run `node serve.ts` and visit http://localhost:8080) and play
offline. No build step, no libraries, no network requests.

## The game

You captain a brig on a charted sea of twelve named islands and six ports.

- **Sailing is wind work.** The wind veers and gusts; a wind rose and the
  point-of-sail readout (in irons, close hauled, beam reach, running) decide
  your speed. A/D or ←/→ steer, W/S or ↑/↓ work the sails.
- **Trade the ports.** Every port exports one good cheaply and craves another:
  rum, sugar, silk, spices and coffee all price differently in each harbour.
  Buy low, sell high, and mind the hold — a laden ship sails slower.
- **Crew and cannons.** Hire hands (faster sailing, quicker guns) and mount
  more cannon at any port; repair your hull before the frigates find you.
- **Broadsides.** Aim with the mouse: the dotted arc drawn on the water is the
  exact path your shot will fly. Click or press Space to fire. King's frigates
  patrol, chase, and try to hold a firing position abeam of you — sink them
  and sail over the wreck to loot it.
- **Win or sink.** First captain to 1,200 gold is a Pirate Legend. A hull at
  zero is a one-way trip to Davy Jones. Score is gold earned plus 75 per
  frigate sunk.

Floating chests and barrels are worth fishing up, and the reefs are charted
for a reason: scraping the bottom costs hull.

## Handing it in

`node main.ts` copies `game/` and `screenshots/` to the output directory
(`MAKEFUN_OUTPUT_DIR` outside the grader) and writes `dossier.json` with the
vendored `vendor/makefun-game.ts`, exactly as the kit requires.

MIT licensed — see `LICENSE`.
