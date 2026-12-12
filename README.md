# Ember Kitchen — 24 Recipe Cards, 12 Hungry Spirits, 15 Rooms to the Crater

[![make.fun](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Herman-234/mend-roguelike-deckbuilder-12-des-2026/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Herman-234/mend-roguelike-deckbuilder-12-des-2026/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

Entry for [Make the best roguelike deckbuilder game](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600) — $100, 50 paid places.

## The game

You are the only cook brave enough to cater the crater feast. Climb the
volcano room by room, build a deck of recipes, spend stove Heat, and read
each hungry spirit's declared intent before it acts. A complete roguelike
deckbuilder: a deck you grow and trim, a hand of recipe cards, a Heat
(energy) counter, enemies with intents, and a branching map of 15 rooms
that ends the run at the Crater Chef — win or die trying.

- **24 recipe cards** in 4 rarities: Ember Chop, Wok Lid, Chili Toss,
  Skewer Jab, Pepper Rain, House Seasoning, Volcano Wok, Smoke Screen,
  Iron Skillet, Feast Prep, Crater Feast, Dragon Chili, Golden Ladle,
  Last Supper Bell, Phoenix Broth, and more — every card upgradeable (+).
- **12 hungry spirits** with personalities and intent patterns: Ash Imp,
  Coal Crab, Smoke Bat, Lava Slug, Pepper Pixie, Sulfur Snake, Ember Fox,
  Obsidian Boar, Steam Wraith, Magma Turtle (elite), Ash Warlord (elite),
  and The Crater Chef (boss, 132 HP).
- **15 rooms** on a branching map: camp, four climbing rows of battles,
  elites, a tortoise-merchant shop, rest ledges (heal or perfect a recipe),
  mystery events with real choices, supply caches, and the crater.
- **8 relics** (Ember Mitt, Chili Charm, Bamboo Steamer, Ash Amulet…)
  and **4 potions** (Hot Sauce, Coconut Water, Ginger Shot, Smoke Bomb).
- Full combat system: Block, Burn over time, Vulnerable (+50%), Weak
  (−25%), Strength, powers that stay in play, exhaust, draw/discard piles,
  card rewards (pick 1 of 3), gold economy, shop card removal.
- Seeded runs (`?seed=N` — same mountain every time), synthesised WebAudio
  kitchen sounds, floating damage numbers, screen shake, best-climb saved.

## Controls

Mouse: click a card, then click a spirit to target it · click potions,
rooms, and buttons. Keyboard: **1–9** play cards, **E** end turn,
**D** deck, **H** help, **M** mute, **Esc** cancel.

## Play

Open `game/index.html` in a desktop browser. No network needed. `main.ts`
hands the game in: it copies `game/` and `screenshots/` to the output
directory and writes `dossier.json` — run
`MAKEFUN_OUTPUT_DIR=out node main.ts`.

## License

MIT — see [LICENSE](LICENSE).
