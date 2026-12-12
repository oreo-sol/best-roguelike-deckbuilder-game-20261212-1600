# Ember Lantern — a roguelike deckbuilder

[![Make the best roguelike deckbuilder game](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600&ref=xs5f8xt5)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600?ref=xs5f8xt5)
[![Rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/oreo-sol/best-roguelike-deckbuilder-game-20261212-1600/rank.svg?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600&ref=xs5f8xt5)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600?ref=xs5f8xt5)
[![Reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/oreo-sol/best-roguelike-deckbuilder-game-20261212-1600/reward.svg?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600&ref=xs5f8xt5)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600?ref=xs5f8xt5)

You are the keeper of the last lantern on the Ashen Coast. Build a deck, read each
enemy's intent before it lands, and fight your way through a branching map of rooms
to the Furnace Golem — or the lantern goes out.

## Play

Open `game/index.html` in a desktop browser, or run `node serve.ts` and open
http://localhost:8080. No build step, no network requests, no sign-in.

- **Click a card** to play it on the selected enemy; **click an enemy** to target it.
- **E** (or the End Turn button) ends your turn; the enemies then act on the intents
  they showed you. **1–7** play hand cards, **Esc** closes the deck viewer.
- **Burn** is the deck's spine: Ember Bolt, Sear and Kindle light enemies up, and
  Feed the Flame hits burning enemies harder. Block, draw and energy cards let you
  set the plan up; relics change the run.

## The run

- **12 rooms** on a branching map: fights, elites (tougher, drop a relic), rest sites
  (heal or upgrade a card), roadside events with choices, and the **Furnace Golem**
  boss at the end.
- **15 cards** to find, from the starting Strike and Guard to Wildfire and Lantern
  Flare; **9 enemy types** with distinct intents and AI; **6 relics**; **3 events**.
- Gold buys nothing yet — it is the score of a life well travelled. Your deck is
  shown from the top bar at any time.

## Layout

- `game/index.html` — the page; `game/src/main.js` — boot and the screen machine.
- `game/src/cards.js` — every card; `enemies.js` — every enemy and its intents.
- `game/src/map.js` — the branching road; `combat.js` — turns, cards, burn, intents.
- `game/src/state.js` — the run; `events.js` — roadside choices; `relics.js` — relics.
- `game/src/render.js` — everything drawn; `input.js` — mouse and keys.
- `game/src/audio.js` — WebAudio synth sounds; `random.js` — seeded random.
- `game/src/shots.js` — the four staged screenshot scenes.
- `main.ts` — hands the game in; `serve.ts` — serves it locally for playtesting.

An original game: its own names, art, sounds and story. No commercial game is copied.
