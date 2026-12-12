// Ember Lantern — the run itself: one keeper, one lantern, one road. Holds the health,
// gold, deck, relics and map position, plus the combat that is running right now.
// Nothing here draws or listens; it is the state the other files act on.
import { ENERGY_PER_TURN, PLAYER_MAX_HP, START_GOLD } from './config.js';
import { makeCard, startingDeck } from './cards.js';
import { makeEnemy, spawnEnemy } from './enemies.js';
import { createMap } from './map.js';

/** A brand-new run: full health, the starting deck, no relics, road not yet walked. */
export function createRun(random) {
  return {
    seed: 0,
    hp: PLAYER_MAX_HP,
    maxHp: PLAYER_MAX_HP,
    gold: START_GOLD,
    deck: startingDeck().map((id) => makeCard(id)),
    relics: [],
    map: createMap(random),
    currentRoomId: null,
    roomsCleared: 0,
    kills: 0,
    eventsSeen: [],
    won: false,
    dead: false,
    combat: null,
    reward: null,
    rest: null,
    event: null,
  };
}

/** A fresh combat inside the run: draw pile shuffled, hand dealt, energy full. */
export function startCombat(run, enemyIds, random, isBoss) {
  const drawPile = random.shuffle(run.deck.map((c) => ({ ...c })));
  const combat = {
    enemies: enemyIds.map((id) => spawnEnemy(makeEnemy(id, random))),
    drawPile,
    discardPile: [],
    hand: [],
    energy: ENERGY_PER_TURN,
    maxEnergy: ENERGY_PER_TURN,
    block: 0,
    turn: 1,
    isBoss: !!isBoss,
    selectedEnemy: 0,
    over: false,
    victory: false,
    log: [],
    floats: [],
  };
  run.combat = combat;
  return combat;
}

/** Gold, clamped at zero; returns what was actually taken. */
export function spendGold(run, amount) {
  const taken = Math.min(run.gold, amount);
  run.gold -= taken;
  return taken;
}

/** Heal, never past max health; returns what was actually healed. */
export function healRun(run, amount) {
  const healed = Math.min(run.maxHp - run.hp, amount);
  run.hp += healed;
  return healed;
}
