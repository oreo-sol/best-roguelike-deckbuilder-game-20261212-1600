// Ember Lantern — every card in the game. A card is data: its cost, what it does, and
// the words the hand shows. combat.js reads the numbers; nothing here moves the game.
// Burn is the deck's spine: several cards light enemies up and others hit harder while
// they burn, so a run's plan is which half of that pair it draws.
export const CARD_DEFS = {
  strike: {
    name: 'Strike', cost: 1, kind: 'Attack', glyph: '⚔', color: '#e8b04b',
    text: 'Deal 6 damage.', damage: 6,
  },
  guard: {
    name: 'Guard', cost: 1, kind: 'Skill', glyph: '🛡', color: '#7ec8e3',
    text: 'Gain 5 Block.', block: 5,
  },
  emberBolt: {
    name: 'Ember Bolt', cost: 1, kind: 'Attack', glyph: '🔥', color: '#ff6b35',
    text: 'Deal 4 damage. Apply 3 Burn.', damage: 4, burn: 3,
  },
  lanternFlare: {
    name: 'Lantern Flare', cost: 2, kind: 'Attack', glyph: '🏮', color: '#ffb347',
    text: 'Deal 9 damage to ALL enemies.', damage: 9, all: true,
  },
  cinderSwipe: {
    name: 'Cinder Swipe', cost: 1, kind: 'Attack', glyph: '🌪', color: '#d97b4f',
    text: 'Deal 4 damage to ALL enemies.', damage: 4, all: true,
  },
  stoke: {
    name: 'Stoke', cost: 0, kind: 'Skill', glyph: '💨', color: '#f5e6c8',
    text: 'Gain 1 Energy. Draw 1 card.', energy: 1, draw: 1,
  },
  wardOfAsh: {
    name: 'Ward of Ash', cost: 1, kind: 'Skill', glyph: '🧱', color: '#9db3c8',
    text: 'Gain 8 Block.', block: 8,
  },
  sear: {
    name: 'Sear', cost: 1, kind: 'Attack', glyph: '☄', color: '#ff8c42',
    text: 'Deal 7 damage. Apply 2 Burn.', damage: 7, burn: 2,
  },
  feedTheFlame: {
    name: 'Feed the Flame', cost: 1, kind: 'Attack', glyph: '🍖', color: '#ff5a3c',
    text: 'Deal 5 damage. +4 if the enemy is Burning.', damage: 5, bonusIfBurning: 4,
  },
  hunker: {
    name: 'Hunker', cost: 0, kind: 'Skill', glyph: '🐢', color: '#8fce6e',
    text: 'Gain 3 Block. Draw 1 card.', block: 3, draw: 1,
  },
  wildfire: {
    name: 'Wildfire', cost: 2, kind: 'Attack', glyph: '🌋', color: '#ff3d00',
    text: 'Deal 12 damage to ALL enemies. Apply 2 Burn.', damage: 12, all: true, burn: 2,
  },
  emberShield: {
    name: 'Ember Shield', cost: 2, kind: 'Skill', glyph: '🔶', color: '#e8a13c',
    text: 'Gain 12 Block.', block: 12,
  },
  reignite: {
    name: 'Reignite', cost: 1, kind: 'Skill', glyph: '♻', color: '#ffb347',
    text: 'Draw 2 cards.', draw: 2,
  },
  kindle: {
    name: 'Kindle', cost: 0, kind: 'Skill', glyph: '🕯', color: '#ffd27a',
    text: 'Apply 3 Burn to an enemy.', burn: 3,
  },
  ashfall: {
    name: 'Ashfall', cost: 1, kind: 'Attack', glyph: '❄', color: '#b8a89a',
    text: 'Deal 3 damage twice. Apply 1 Burn.', damage: 3, hits: 2, burn: 1,
  },
};

/** The ten cards a fresh run starts with. */
export function startingDeck() {
  return ['strike', 'strike', 'strike', 'strike', 'strike', 'guard', 'guard', 'guard', 'guard', 'emberBolt'];
}

/** Three different cards offered as a combat reward, drawn from the whole pool. */
export function rollRewardCards(random) {
  const ids = Object.keys(CARD_DEFS);
  return random.shuffle(ids).slice(0, 3);
}

/** A fresh card instance: an id plus its upgrade level (0 = plain). */
export function makeCard(id) {
  return { id, upgraded: 0 };
}

/** The numbers a card really has right now, upgraded cards hit a little harder. */
export function cardStats(card) {
  const def = CARD_DEFS[card.id];
  const up = card.upgraded > 0;
  return {
    ...def,
    damage: def.damage ? def.damage + (up ? 3 : 0) : 0,
    block: def.block ? def.block + (up ? 3 : 0) : 0,
    burn: def.burn ? def.burn + (up ? 1 : 0) : 0,
  };
}
