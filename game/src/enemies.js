// Ember Lantern — every enemy in the game. An enemy is data: its health, its palette
// and glyph, and the moves it can pick. combat.js rolls one move per turn and shows it
// as the intent above the enemy before it lands, so the player plans around it.
// Moves: { kind: 'attack'|'block'|'buff'|'debuff'|'sleep', value, times }.
export const ENEMY_DEFS = {
  cinderImp: {
    name: 'Cinder Imp', glyph: '😈', color: '#ff7a3c', hp: [24, 30],
    moves: [
      { kind: 'attack', value: 5, weight: 3 },
      { kind: 'attack', value: 8, weight: 1 },
      { kind: 'buff', value: 2, weight: 1 },
    ],
    flavor: 'A small ember with teeth.',
  },
  ashWisp: {
    name: 'Ash Wisp', glyph: '👻', color: '#b8c4d8', hp: [18, 24],
    moves: [
      { kind: 'attack', value: 4, weight: 2 },
      { kind: 'debuff', value: 2, weight: 2 },
      { kind: 'block', value: 8, weight: 1 },
    ],
    flavor: 'It hums a cold, grey song.',
  },
  emberHound: {
    name: 'Ember Hound', glyph: '🐺', color: '#e5484d', hp: [30, 38],
    moves: [
      { kind: 'attack', value: 7, weight: 3 },
      { kind: 'attack', value: 5, times: 2, weight: 2 },
    ],
    flavor: 'Its bark is a shower of sparks.',
  },
  sootSprite: {
    name: 'Soot Sprite', glyph: '✨', color: '#8a7a6a', hp: [14, 18],
    moves: [
      { kind: 'attack', value: 3, weight: 2 },
      { kind: 'buff', value: 3, weight: 2 },
      { kind: 'block', value: 6, weight: 1 },
    ],
    flavor: 'It dusts the lanterns black.',
  },
  coalGolem: {
    name: 'Coal Golem', glyph: '🗿', color: '#5a4a3a', hp: [42, 50],
    moves: [
      { kind: 'block', value: 12, weight: 2 },
      { kind: 'attack', value: 9, weight: 3 },
      { kind: 'attack', value: 6, times: 2, weight: 1 },
    ],
    flavor: 'A walking seam of coal.',
  },
  ashWraith: {
    name: 'Ash Wraith', glyph: '💀', color: '#9db3c8', hp: [36, 44],
    moves: [
      { kind: 'attack', value: 8, weight: 2 },
      { kind: 'buff', value: 3, weight: 2 },
      { kind: 'attack', value: 11, weight: 1 },
    ],
    flavor: 'The coast remembers its dead.',
  },
  furnaceHound: {
    name: 'Furnace Hound', glyph: '🔥', color: '#ff3d00', hp: [38, 46],
    moves: [
      { kind: 'attack', value: 9, weight: 2 },
      { kind: 'attack', value: 4, times: 3, weight: 2 },
      { kind: 'debuff', value: 3, weight: 1 },
    ],
    flavor: 'Its heart is a stoked firebox.',
  },
  magmaElemental: {
    name: 'Magma Elemental', glyph: '🌋', color: '#ff6b35', hp: [48, 56],
    moves: [
      { kind: 'attack', value: 12, weight: 2 },
      { kind: 'block', value: 14, weight: 1 },
      { kind: 'buff', value: 4, weight: 1 },
    ],
    flavor: 'The mountain, awake and annoyed.',
  },
  furnaceGolem: {
    name: 'FURNACE GOLEM', glyph: '👹', color: '#ff9e2c', hp: [86, 86],
    boss: true,
    moves: [
      { kind: 'attack', value: 14, weight: 3 },
      { kind: 'attack', value: 7, times: 2, weight: 2 },
      { kind: 'block', value: 18, weight: 1 },
      { kind: 'buff', value: 5, weight: 1 },
    ],
    flavor: 'The keeper of the last flame.',
  },
};

/** A live enemy: its definition, current health, block, burn and strength. */
export function makeEnemy(id, random) {
  const def = ENEMY_DEFS[id];
  return {
    id,
    name: def.name,
    glyph: def.glyph,
    color: def.color,
    boss: !!def.boss,
    maxHp: random.int(def.hp[0], def.hp[1]),
    hp: 0,
    block: 0,
    burn: 0,
    strength: 0,
    weak: 0,
    intent: null,
  };
}

/** Fill a fresh enemy's health after creation (kept apart so shots can set it). */
export function spawnEnemy(enemy) {
  enemy.hp = enemy.maxHp;
  return enemy;
}

/** Pick this enemy's next intent, weighted, never the same move twice in a row. */
export function rollIntent(enemy, random) {
  const def = ENEMY_DEFS[enemy.id];
  let pool = def.moves;
  if (enemy.intent) {
    const again = pool.filter((m) => m.kind !== enemy.intent.kind || m.value !== enemy.intent.value);
    if (again.length > 0) pool = again;
  }
  let total = 0;
  for (const move of pool) total += move.weight;
  let roll = random.next() * total;
  for (const move of pool) {
    roll -= move.weight;
    if (roll <= 0) {
      enemy.intent = { kind: move.kind, value: move.value, times: move.times || 1 };
      return enemy.intent;
    }
  }
  enemy.intent = { kind: pool[0].kind, value: pool[0].value, times: pool[0].times || 1 };
  return enemy.intent;
}

/** The words an intent shows: "ATK 8", "BLK 12", "STR +3", "WEAK 2". */
export function intentLabel(intent) {
  if (!intent) return '';
  if (intent.kind === 'attack') return intent.times > 1 ? `ATK ${intent.value}x${intent.times}` : `ATK ${intent.value}`;
  if (intent.kind === 'block') return `BLK ${intent.value}`;
  if (intent.kind === 'buff') return `STR +${intent.value}`;
  if (intent.kind === 'debuff') return `WEAK ${intent.value}`;
  return '';
}
