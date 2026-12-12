// Ember Lantern — the one loop and the screen machine: title, map, combat, reward, rest,
// event, victory. Input arrives as action strings; each one moves the run one step and
// the renderer paints what is there. ?shot=start|combat|reward|boss stages a scene from
// the real rules instead of running the loop, and sets window.__shotReady for a screenshot.
import { createRandom } from './random.js';
import { createRun, healRun, spendGold, startCombat } from './state.js';
import { beginTurn, endTurn, livingEnemies, playCard } from './combat.js';
import { CARD_DEFS, makeCard, rollRewardCards } from './cards.js';
import { createRenderer, SCREEN_COMBAT, SCREEN_EVENT, SCREEN_MAP, SCREEN_OVER, SCREEN_REST, SCREEN_REWARD, SCREEN_TITLE, SCREEN_VICTORY } from './render.js';
import { createInput } from './input.js';
import { rollRelic } from './relics.js';
import { pickEvent, EVENTS } from './events.js';
import { visitRoom } from './map.js';
import { SOUNDS, unlockAudio } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
const renderer = createRenderer(canvas);

let run = createRun(random);
run.seed = seed;
let screen = SCREEN_TITLE;
const ui = { time: 0, selectedCard: -1, showDeck: false };

function announce(message) {
  status.textContent = message;
}

/** The enemies a room of this column holds: deeper rooms, meaner company. */
function roomEnemies(room) {
  const col = room.col;
  const pools = [
    [['cinderImp'], ['sootSprite', 'cinderImp'], ['ashWisp', 'cinderImp']],
    [['emberHound'], ['ashWisp', 'emberHound'], ['cinderImp', 'cinderImp', 'sootSprite']],
    [['coalGolem'], ['ashWraith', 'emberHound'], ['sootSprite', 'coalGolem']],
    [['magmaElemental'], ['furnaceHound', 'ashWraith'], ['coalGolem', 'emberHound', 'ashWisp']],
  ];
  if (room.kind === 'elite') {
    return random.pick([
      ['coalGolem', 'emberHound'],
      ['ashWraith', 'magmaElemental'],
      ['furnaceHound', 'coalGolem'],
    ]);
  }
  return random.pick(pools[Math.min(col, pools.length - 1)]);
}

/** Open a room: mark it walked and start whatever waits inside. */
function enterRoom(room) {
  visitRoom(run.map, room.id);
  run.currentRoomId = room.id;
  run.roomsCleared += 1;
  ui.selectedCard = -1;
  if (room.kind === 'combat' || room.kind === 'elite') {
    const ids = roomEnemies(room);
    startCombat(run, ids, random, false);
    beginTurn(run, random);
    screen = SCREEN_COMBAT;
    announce(`Combat. ${livingEnemies(run.combat).map((e) => e.name).join(' and ')} stand before you.`);
  } else if (room.kind === 'boss') {
    startCombat(run, ['furnaceGolem', 'cinderImp'], random, true);
    beginTurn(run, random);
    screen = SCREEN_COMBAT;
    SOUNDS.boss();
    announce('The Furnace Golem wakes. This is the last fight.');
  } else if (room.kind === 'rest') {
    run.rest = true;
    if (run.relics.includes('emberPouch')) run.gold += 25;
    screen = SCREEN_REST;
    announce('A rest site. Heal, or tune a card.');
  } else if (room.kind === 'event') {
    run.event = pickEvent(random, run.eventsSeen);
    run.eventsSeen.push(run.event.id);
    run.eventResult = null;
    screen = SCREEN_EVENT;
    announce(`${run.event.title}. Choose.`);
  }
}

/** Build the spoils after a won fight: gold, three cards, and a relic for elites. */
function buildReward(wasElite) {
  const gold = random.int(18, 32) + (wasElite ? 15 : 0);
  run.gold += gold;
  const relic = wasElite ? rollRelic(random, run.relics) : null;
  if (relic) run.relics.push(relic);
  run.reward = {
    gold,
    relic,
    cards: rollRewardCards(random).map((id) => makeCard(id)),
  };
  SOUNDS.victory();
}

/** After a card or an end-turn, check whether the fight is over and route onward. */
function afterCombatAction() {
  const combat = run.combat;
  if (!combat || !combat.over) return;
  if (combat.victory) {
    if (combat.isBoss) {
      run.won = true;
      screen = SCREEN_VICTORY;
      announce('Victory! The coast is crossed.');
    } else {
      buildReward(run.lastRoomKind === 'elite');
    }
  } else {
    screen = SCREEN_OVER;
    SOUNDS.defeat();
    announce('The lantern goes out. The run is over.');
  }
}

/** Apply one event choice; returns the line the event screen shows. */
function applyEventChoice(choice) {
  const runRef = run;
  switch (choice.effect) {
    case 'relic': {
      const relic = rollRelic(random, runRef.relics);
      if (relic) {
        runRef.relics.push(relic);
        spendGold(runRef, 12);
        return `The flame accepts your gold. You gain a relic.`;
      }
      spendGold(runRef, 12);
      return 'The flame flickers, but you own every relic already.';
    }
    case 'heal': return `You warm your hands. Heal ${healRun(runRef, 10)} HP.`;
    case 'healSmall': return `The keeper nods. Heal ${healRun(runRef, 8)} HP.`;
    case 'goldHurt': {
      runRef.gold += 40;
      runRef.hp = Math.max(1, runRef.hp - 6);
      return 'You find 40 gold — and something bites. Lose 6 HP.';
    }
    case 'upgrade': {
      spendGold(runRef, 15);
      const card = random.pick(runRef.deck);
      card.upgraded = 1;
      return `The keeper tunes your ${CARD_DEFS[card.id].name}. It is upgraded.`;
    }
    default: return 'You walk on, safe and a little wiser.';
  }
}

function handleAction(action) {
  if (action === 'deck') { ui.showDeck = true; return; }
  if (action === 'closeDeck') { ui.showDeck = false; return; }
  if (ui.showDeck) return;
  if (action === 'start' || (action === 'confirm' && screen === SCREEN_TITLE)) {
    run = createRun(random);
    run.seed = seed;
    screen = SCREEN_MAP;
    SOUNDS.click();
    announce('The road lies ahead. Choose a room.');
    return;
  }
  if (action === 'again' || (action === 'confirm' && (screen === SCREEN_OVER || screen === SCREEN_VICTORY))) {
    run = createRun(random);
    run.seed = seed;
    screen = SCREEN_TITLE;
    return;
  }
  if (action.startsWith('node:')) {
    const id = action.slice(5);
    const room = run.map.columns.flat().find((r) => r.id === id);
    if (!room) return;
    run.lastRoomKind = room.kind;
    enterRoom(room);
    SOUNDS.click();
    return;
  }
  if (action.startsWith('enemy:')) {
    const i = Number(action.slice(6));
    if (run.combat && run.combat.enemies[i] && run.combat.enemies[i].hp > 0) {
      run.combat.selectedEnemy = i;
      SOUNDS.click();
    }
    return;
  }
  if (action.startsWith('card:')) {
    const i = Number(action.slice(5));
    if (!run.combat || run.combat.over) return;
    if (ui.selectedCard === i) ui.selectedCard = -1;
    else {
      const line = playCard(run, i, random);
      if (line) {
        SOUNDS.playCard();
        ui.selectedCard = -1;
        afterCombatAction();
      } else {
        ui.selectedCard = i;
      }
    }
    return;
  }
  if (action === 'endTurn' || (action === 'confirm' && screen === SCREEN_COMBAT)) {
    if (!run.combat || run.combat.over) return;
    endTurn(run, random);
    SOUNDS.hit();
    afterCombatAction();
    return;
  }
  if (action === 'spoils') {
    screen = SCREEN_REWARD;
    return;
  }
  if (action.startsWith('reward:')) {
    const i = Number(action.slice(7));
    const card = run.reward.cards[i];
    if (card) run.deck.push(card);
    run.reward = null;
    screen = SCREEN_MAP;
    SOUNDS.gold();
    announce('The card joins your deck. Choose the next room.');
    return;
  }
  if (action === 'rewardSkip') {
    run.reward = null;
    screen = SCREEN_MAP;
    return;
  }
  if (action === 'restHeal') {
    const healed = healRun(run, Math.floor(run.maxHp * 0.3));
    announce(`You rest by the fire. Heal ${healed} HP.`);
    screen = SCREEN_MAP;
    return;
  }
  if (action === 'restUpgrade') {
    const card = random.pick(run.deck);
    card.upgraded = 1;
    announce(`You tune your ${CARD_DEFS[card.id].name}. It is upgraded.`);
    screen = SCREEN_MAP;
    return;
  }
  if (action.startsWith('event:')) {
    const i = Number(action.slice(6));
    const choice = run.event.choices[i];
    if (!choice) return;
    if (choice.needsGold && run.gold < choice.needsGold) return;
    run.eventResult = applyEventChoice(choice);
    SOUNDS.gold();
    return;
  }
  if (action === 'eventDone') {
    run.event = null;
    run.eventResult = null;
    screen = SCREEN_MAP;
    return;
  }
}

function runShot(name) {
  const staged = stageShot(name, run, random);
  screen = staged.screen;
  let painted = 0;
  function paint() {
    ui.time += 0.5;
    renderer.draw(run, screen, ui);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  createInput(canvas, () => renderer.hits, handleAction);
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    ui.time += dt;
    if (run.combat) {
      for (const f of run.combat.floats) f.life -= dt * 1.1;
    }
    renderer.draw(run, screen, ui);
  }
  announce('Ember Lantern. Press Enter or click Begin the Crossing to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
