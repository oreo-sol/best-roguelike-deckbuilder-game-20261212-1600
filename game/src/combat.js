// Ember Lantern — the fight: drawing, playing cards, ending the turn, and the enemies
// answering with the intents they showed. Every number that lands also drops a floating
// damage number the renderer paints, so a hit is seen as well as counted.
import { ENERGY_PER_TURN, HAND_SIZE } from './config.js';
import { cardStats } from './cards.js';
import { intentLabel, rollIntent } from './enemies.js';
import { hasRelic } from './relics.js';

/** Deal a fresh hand for a new turn: energy refills, block falls away, 5 cards drawn. */
export function beginTurn(run, random) {
  const combat = run.combat;
  combat.block = 0;
  combat.energy = combat.maxEnergy + (combat.turn === 1 && hasRelic(run, 'kindledCoal') ? 1 : 0);
  if (combat.turn === 1 && hasRelic(run, 'sootCloak')) combat.block = 6;
  for (let i = 0; i < HAND_SIZE; i += 1) drawCard(run, random);
  for (const enemy of combat.enemies) rollIntent(enemy, random);
  combat.log.push(`Turn ${combat.turn} — ${combat.energy} energy.`);
}

/** Draw one card; an empty draw pile reshuffles the discard into it. */
export function drawCard(run, random) {
  const combat = run.combat;
  if (combat.drawPile.length === 0) {
    if (combat.discardPile.length === 0) return null;
    combat.drawPile = random.shuffle(combat.discardPile);
    combat.discardPile = [];
    combat.log.push('The discard is shuffled back into the draw pile.');
  }
  const card = combat.drawPile.pop();
  combat.hand.push(card);
  return card;
}

/** A floating number over a target: damage in red, block in blue, burn in orange. */
export function addFloat(combat, x, y, text, color) {
  // A number landing on a number already there steps down, so none hides another.
  let yy = y;
  while (combat.floats.some((f) => Math.abs(f.x - x) < 30 && Math.abs(f.y - yy) < 22)) yy += 24;
  combat.floats.push({ x, y: yy, text, color, life: 1 });
}

/** Hurt an enemy, block first, then health; returns the health damage dealt. */
export function damageEnemy(combat, enemy, amount, x, y) {
  let left = amount;
  if (enemy.block > 0) {
    const soaked = Math.min(enemy.block, left);
    enemy.block -= soaked;
    left -= soaked;
  }
  enemy.hp -= left;
  if (left > 0) addFloat(combat, x, y, `-${left}`, '#ff6b5e');
  else addFloat(combat, x, y, 'Blocked', '#7ec8e3');
  return left;
}

/** Hurt the keeper, block first; returns the health damage dealt. */
export function damagePlayer(run, amount, x, y) {
  const combat = run.combat;
  let left = amount;
  if (combat.block > 0) {
    const soaked = Math.min(combat.block, left);
    combat.block -= soaked;
    left -= soaked;
  }
  run.hp -= left;
  if (left > 0) addFloat(combat, x, y, `-${left}`, '#ff6b5e');
  else addFloat(combat, x, y, 'Blocked', '#7ec8e3');
  if (run.hp <= 0) {
    run.hp = 0;
    run.dead = true;
    combat.over = true;
  }
  return left;
}

/** Can this card be played right now? Enough energy, and a living target when it needs one. */
export function canPlayCard(run, handIndex) {
  const combat = run.combat;
  const card = combat.hand[handIndex];
  if (!card) return false;
  const stats = cardStats(card);
  if (stats.cost > combat.energy) return false;
  if ((stats.damage > 0 || stats.burn > 0) && !stats.all && !livingEnemies(combat).length) return false;
  return true;
}

/** The enemies still standing, in the order they stand. */
export function livingEnemies(combat) {
  return combat.enemies.filter((e) => e.hp > 0);
}

/**
 * Play the card at `handIndex` on the selected enemy (or all enemies / the keeper when
 * the card says so). Returns a short line for the log, or null when it cannot be played.
 */
export function playCard(run, handIndex, random) {
  const combat = run.combat;
  if (!canPlayCard(run, handIndex)) return null;
  const card = combat.hand[handIndex];
  const stats = cardStats(card);
  combat.energy -= stats.cost;
  combat.hand.splice(handIndex, 1);
  combat.discardPile.push(card);

  const burnBonus = hasRelic(run, 'lanternOil') ? 1 : 0;
  const strikeBonus = card.id === 'strike' && hasRelic(run, 'whetstone') ? 2 : 0;
  const targets = stats.all ? livingEnemies(combat) : [combat.enemies[combat.selectedEnemy]].filter((e) => e && e.hp > 0);
  let line = `${stats.name}`;
  if (stats.block > 0) {
    combat.block += stats.block;
    line += ` — +${stats.block} Block`;
  }
  if (stats.energy > 0) {
    combat.energy += stats.energy;
    line += ` — +${stats.energy} Energy`;
  }
  if (stats.draw > 0) {
    for (let i = 0; i < stats.draw; i += 1) drawCard(run, random);
    line += ` — draw ${stats.draw}`;
  }
  for (const enemy of targets) {
    const ex = enemySlotX(combat, enemy);
    if (stats.damage > 0) {
      const bonus = stats.bonusIfBurning && enemy.burn > 0 ? stats.bonusIfBurning : 0;
      const hits = stats.hits || 1;
      for (let h = 0; h < hits; h += 1) damageEnemy(combat, enemy, stats.damage + strikeBonus + bonus, ex, enemyFloatY(combat, enemy) + h * 16);
    }
    if (stats.burn > 0) {
      enemy.burn += stats.burn + burnBonus;
      addFloat(combat, ex, enemyFloatY(combat, enemy) + 34, `Burn ${enemy.burn}`, '#ff9e2c');
    }
  }
  if (stats.damage > 0) line += ` — hits ${targets.map((e) => e.name).join(', ')}`;
  combat.log.push(line);
  checkCombatEnd(run);
  return line;
}

/** Where an enemy stands on screen, for floating numbers (the renderer owns the layout). */
export function enemySlotX(combat, enemy) {
  const index = combat.enemies.indexOf(enemy);
  const count = combat.enemies.length;
  return 640 + (index - (count - 1) / 2) * 220;
}

/** The row under an enemy's health bar where floating numbers land, clear of its face. */
export function enemyFloatY(combat, enemy) {
  const cy = enemy.boss ? 250 : 230;
  const r = enemy.boss ? 62 : 46;
  return cy + r + 95;
}

/** End the turn: burn ticks, every living enemy acts on its intent, then a new turn. */
export function endTurn(run, random) {
  const combat = run.combat;
  combat.log.push('You end the turn. The ash stirs…');
  // Burn ticks down at the start of the enemy phase.
  for (const enemy of livingEnemies(combat)) {
    if (enemy.burn > 0) {
      const tick = enemy.burn;
      enemy.hp -= tick;
      addFloat(combat, enemySlotX(combat, enemy), enemyFloatY(combat, enemy), `Burn -${tick}`, '#ff9e2c');
      enemy.burn -= 1;
    }
  }
  checkCombatEnd(run);
  if (combat.over) return;
  // Each enemy does what its intent promised.
  for (const enemy of livingEnemies(combat)) {
    const intent = enemy.intent;
    if (!intent) continue;
    if (intent.kind === 'attack') {
      const power = intent.value + enemy.strength;
      for (let t = 0; t < intent.times; t += 1) damagePlayer(run, power, 145, 450);
      combat.log.push(`${enemy.name} strikes for ${power}${intent.times > 1 ? ` x${intent.times}` : ''}.`);
    } else if (intent.kind === 'block') {
      enemy.block += intent.value;
      combat.log.push(`${enemy.name} raises ${intent.value} Block.`);
    } else if (intent.kind === 'buff') {
      enemy.strength += intent.value;
      combat.log.push(`${enemy.name} grows stronger (+${intent.value}).`);
    } else if (intent.kind === 'debuff') {
      combat.log.push(`${enemy.name} saps your lantern (-${intent.value} energy next turn).`);
      combat.energyDebt = intent.value;
    }
    if (run.dead) break;
  }
  if (combat.over) return;
  // Discard the hand, then deal the next turn.
  combat.discardPile.push(...combat.hand);
  combat.hand = [];
  combat.turn += 1;
  if (combat.energyDebt) {
    combat.maxEnergy = Math.max(1, ENERGY_PER_TURN - combat.energyDebt);
    combat.energyDebt = 0;
  } else {
    combat.maxEnergy = ENERGY_PER_TURN;
  }
  beginTurn(run, random);
}

/** Victory when every enemy is down; defeat when the keeper is. Sets combat.over. */
export function checkCombatEnd(run) {
  const combat = run.combat;
  if (livingEnemies(combat).length === 0) {
    combat.over = true;
    combat.victory = true;
    run.kills += combat.enemies.length;
    combat.log.push('Victory! The road is clear.');
  } else if (run.hp <= 0) {
    combat.over = true;
    combat.victory = false;
  }
}

/** The intent line the renderer shows above an enemy. */
export function describeIntent(enemy) {
  return intentLabel(enemy.intent);
}
