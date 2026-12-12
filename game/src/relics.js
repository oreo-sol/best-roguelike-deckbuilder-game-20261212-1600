// Ember Lantern — relics: run-long powers the player collects from elites, events and
// the boss's hoard. Each one changes a rule somewhere else, so a run's shape follows
// which relics it found.
export const RELIC_DEFS = {
  kindledCoal: {
    name: 'Kindled Coal', glyph: '🪨', color: '#ff6b35',
    text: 'Gain +1 Energy on the first turn of each combat.',
  },
  ashenCharm: {
    name: 'Ashen Charm', glyph: '🧿', color: '#7ec8e3',
    text: 'Raise your max HP by 8 and heal 8.',
  },
  lanternOil: {
    name: 'Lantern Oil', glyph: '🛢', color: '#ffb347',
    text: 'Your Burn applies +1.',
  },
  whetstone: {
    name: 'Whetstone', glyph: '🗡', color: '#c9c9c9',
    text: 'Your Strikes deal +2 damage.',
  },
  emberPouch: {
    name: 'Ember Pouch', glyph: '👛', color: '#ffd27a',
    text: 'Gain 25 gold whenever you enter a rest site.',
  },
  sootCloak: {
    name: 'Soot Cloak', glyph: '🧥', color: '#8a7a6a',
    text: 'Start each combat with 6 Block.',
  },
};

/** All relic ids, for rolling rewards. */
export function allRelicIds() {
  return Object.keys(RELIC_DEFS);
}

/** One relic the player does not own yet, or null when they own them all. */
export function rollRelic(random, owned) {
  const left = allRelicIds().filter((id) => !owned.includes(id));
  if (left.length === 0) return null;
  return random.pick(left);
}

/** Does the run own this relic? */
export function hasRelic(run, id) {
  return run.relics.includes(id);
}
