// Ember Lantern — the screenshot scenes behind ?shot=start|combat|reward|boss. Each one
// plays the real rules forward from a fresh run for a fixed script (enter a room, play
// cards, end a turn), so the frame is what a short game really looks like and the same
// seed always gives the same frame.
import { beginTurn, endTurn, playCard } from './combat.js';
import { makeCard, rollRewardCards } from './cards.js';
import { rollIntent } from './enemies.js';
import { startCombat } from './state.js';
import { visitRoom } from './map.js';
import { SCREEN_COMBAT, SCREEN_MAP, SCREEN_REWARD, SCREEN_TITLE } from './render.js';

/** Enter the first combat room of a fresh run and fight one honest turn. */
function stageCombat(run, random) {
  const room = run.map.columns[0].find((r) => r.kind === 'combat') || run.map.columns[0][0];
  visitRoom(run.map, room.id);
  run.currentRoomId = room.id;
  run.roomsCleared = 1;
  startCombat(run, ['cinderImp', 'ashWisp'], random, false);
  beginTurn(run, random);
  // Play what the opening hand can afford: a Strike, then an Ember Bolt on the imp.
  playCard(run, 0, random);
  const bolt = run.combat.hand.findIndex((c) => c.id === 'emberBolt');
  if (bolt >= 0) playCard(run, bolt, random);
  endTurn(run, random);
  return { screen: SCREEN_COMBAT };
}

/** Win a fight and stand at the reward: three cards, gold, and the choice. */
function stageReward(run, random) {
  const staged = stageCombat(run, random);
  // Finish the fight the honest way: keep playing until nothing stands.
  let guard = 0;
  while (!run.combat.over && guard < 40) {
    guard += 1;
    const hand = run.combat.hand;
    let played = false;
    for (let i = 0; i < hand.length; i += 1) {
      if (playCard(run, i, random)) { played = true; break; }
    }
    if (!played) endTurn(run, random);
  }
  run.gold += 26;
  run.reward = {
    gold: 26,
    relic: null,
    cards: rollRewardCards(random).map((id) => makeCard(id)),
  };
  return { screen: SCREEN_REWARD };
}

/** The last fight: the Furnace Golem and an imp, mid-battle, the keeper already hurt. */
function stageBoss(run, random) {
  visitRoom(run.map, 'boss');
  run.currentRoomId = 'boss';
  run.roomsCleared = 12;
  run.hp = 41;
  run.relics = ['kindledCoal', 'lanternOil'];
  startCombat(run, ['furnaceGolem', 'cinderImp'], random, true);
  beginTurn(run, random);
  // The boss opens by attacking, so the keeper's opening cards land as damage numbers.
  let guard = 0;
  while (run.combat.enemies[0].intent.kind === 'block' && guard < 6) {
    guard += 1;
    rollIntent(run.combat.enemies[0], random);
  }
  playCard(run, 0, random);
  const bolt = run.combat.hand.findIndex((c) => c.id === 'emberBolt');
  if (bolt >= 0) playCard(run, bolt, random);
  endTurn(run, random);
  const boss = run.combat.enemies[0];
  boss.hp = Math.min(boss.hp, 61);
  return { screen: SCREEN_COMBAT };
}

/**
 * Set `run` to the named scene (start, combat, reward or boss; any other name is start)
 * and return the screen to draw over it.
 */
export function stageShot(name, run, random) {
  if (name === 'combat') return stageCombat(run, random);
  if (name === 'reward') return stageReward(run, random);
  if (name === 'boss') return stageBoss(run, random);
  if (name === 'map') return { screen: SCREEN_MAP };
  return { screen: SCREEN_TITLE };
}
