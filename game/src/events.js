// Ember Lantern — the roadside events: a choice, a consequence, and a story beat.
// Each event offers two buttons; picking one applies its effect and says what happened.
export const EVENTS = [
  {
    id: 'shrine',
    title: 'Shrine of Embers',
    glyph: '⛩',
    text: 'A small shrine glows in the ash. An offering bowl waits, warm to the touch.',
    choices: [
      { label: 'Offer 12 gold', sub: 'The flame flares. Gain a relic.', needsGold: 12, effect: 'relic' },
      { label: 'Warm your hands', sub: 'Heal 10 HP and move on.', effect: 'heal' },
    ],
  },
  {
    id: 'wreck',
    title: 'Wreck of the Lantern Ship',
    glyph: '🚢',
    text: 'A beached hull, its lanterns still lit. Something stirs in the hold.',
    choices: [
      { label: 'Search the hold', sub: 'Gain 40 gold. Something bites: lose 6 HP.', effect: 'goldHurt' },
      { label: 'Leave it be', sub: 'Gain 6 Block next combat? No — just walk on, safe.', effect: 'nothing' },
    ],
  },
  {
    id: 'wanderer',
    title: 'The Wandering Keeper',
    glyph: '🧙',
    text: 'An old keeper offers to tune your lantern — for a price, or a story.',
    choices: [
      { label: 'Pay 15 gold', sub: 'Your lantern burns brighter: upgrade a random card.', needsGold: 15, effect: 'upgrade' },
      { label: 'Trade a tale', sub: 'Heal 8 HP. The keeper nods and fades into the ash.', effect: 'healSmall' },
    ],
  },
];

/** Pick an event the run has not seen yet, falling back to the first one. */
export function pickEvent(random, seenIds) {
  const fresh = EVENTS.filter((e) => !seenIds.includes(e.id));
  return random.pick(fresh.length > 0 ? fresh : EVENTS);
}
