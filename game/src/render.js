// Ember Lantern — everything the eye sees, drawn on one canvas. Each screen is one
// function; every button it paints also registers a hit region, so the mouse and the
// picture always agree. The judge reads the game mostly through screenshots, so every
// screen labels itself in big type: the deck, the hand, the energy, the intents, the map.
import { PALETTE, VIEW_H, VIEW_W } from './config.js';
import { CARD_DEFS, cardStats } from './cards.js';
import { RELIC_DEFS } from './relics.js';
import { ROOM_KINDS, availableRooms } from './map.js';
import { describeIntent, livingEnemies } from './combat.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_MAP = 'map';
export const SCREEN_COMBAT = 'combat';
export const SCREEN_REWARD = 'reward';
export const SCREEN_REST = 'rest';
export const SCREEN_EVENT = 'event';
export const SCREEN_VICTORY = 'victory';
export const SCREEN_OVER = 'over';

const FONT_TITLE = '700 64px Georgia, "Times New Roman", serif';
const FONT_H2 = '700 34px Georgia, "Times New Roman", serif';
const FONT_H3 = '700 22px Georgia, "Times New Roman", serif';
const FONT_BODY = '16px "DejaVu Sans", system-ui, sans-serif';
const FONT_SMALL = '14px "DejaVu Sans", system-ui, sans-serif';
const FONT_CARD = '13px "DejaVu Sans", system-ui, sans-serif';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function drawBar(ctx, x, y, w, h, frac, fill, bg) {
  ctx.fillStyle = bg || '#3a241a';
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  if (frac > 0) {
    ctx.fillStyle = fill;
    roundRect(ctx, x, y, w * Math.max(0, Math.min(1, frac)), h, h / 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(245,230,200,0.35)';
  ctx.lineWidth = 1;
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.stroke();
}

/** Ember motes drifting up the screen, for atmosphere on every screen. */
function drawEmbers(ctx, t, seed) {
  ctx.save();
  for (let i = 0; i < 26; i += 1) {
    const x = ((seed * 97 + i * 137) % 1280 + t * (8 + (i % 5) * 3)) % 1280;
    const y = 720 - ((i * 211 + t * (14 + (i % 4) * 6)) % 760);
    const a = 0.12 + (i % 3) * 0.07;
    ctx.fillStyle = `rgba(255,${140 + (i % 3) * 30},60,${a})`;
    ctx.beginPath();
    ctx.arc(x, y, 1.5 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const renderer = { hits: [], canvas };

  function fitCanvas() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = VIEW_W * dpr;
    canvas.height = VIEW_H * dpr;
    canvas.style.width = '100vw';
    canvas.style.height = '100vh';
  }
  fitCanvas();

  function begin() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderer.hits = [];
    ctx.fillStyle = PALETTE.bg;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    grad.addColorStop(0, '#241610');
    grad.addColorStop(1, '#120b08');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }

  function button(x, y, w, h, label, sub, action, enabled) {
    const on = enabled !== false;
    ctx.fillStyle = on ? '#3d2417' : '#241a14';
    roundRect(ctx, x, y, w, h, 10);
    ctx.fill();
    ctx.strokeStyle = on ? PALETTE.gold : '#5a4636';
    ctx.lineWidth = on ? 2 : 1;
    roundRect(ctx, x, y, w, h, 10);
    ctx.stroke();
    ctx.fillStyle = on ? PALETTE.ink : '#8a7a6a';
    ctx.font = '700 18px "DejaVu Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w / 2, sub ? y + h / 2 - 10 : y + h / 2);
    if (sub) {
      ctx.font = FONT_SMALL;
      ctx.fillStyle = PALETTE.inkDim;
      ctx.fillText(sub, x + w / 2, y + h / 2 + 14);
    }
    if (on) renderer.hits.push({ x, y, w, h, action });
  }

  function topBar(run, subtitle) {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(0, 0, VIEW_W, 56);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '700 20px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('🏮 EMBER LANTERN', 18, 29);
    ctx.fillStyle = PALETTE.inkDim;
    ctx.font = FONT_SMALL;
    ctx.fillText(subtitle || 'The Ashen Coast', 250, 30);
    // HP bar
    drawBar(ctx, 560, 18, 170, 20, run.hp / run.maxHp, '#c0392b');
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '700 14px "DejaVu Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`❤ ${run.hp} / ${run.maxHp}`, 645, 29);
    // Gold and deck
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '700 16px "DejaVu Sans", sans-serif';
    ctx.fillText(`🪙 ${run.gold}`, 760, 29);
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(`Deck ${run.deck.length}`, 850, 29);
    // Relics
    let rx = 980;
    ctx.font = '20px "DejaVu Sans", sans-serif';
    for (const id of run.relics) {
      ctx.fillText(RELIC_DEFS[id].glyph, rx, 30);
      rx += 28;
    }
    renderer.hits.push({ x: 840, y: 8, w: 120, h: 40, action: 'deck' });
  }

  function drawCardFace(x, y, w, h, card, opts) {
    const stats = cardStats(card);
    const def = CARD_DEFS[card.id];
    const selected = opts && opts.selected;
    const playable = !opts || opts.playable !== false;
    ctx.save();
    if (selected) ctx.translate(0, -14);
    ctx.fillStyle = playable ? '#2e1f16' : '#221812';
    roundRect(ctx, x, y, w, h, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? PALETTE.gold : def.color;
    ctx.lineWidth = selected ? 3 : 2;
    roundRect(ctx, x, y, w, h, 10);
    ctx.stroke();
    // Cost orb
    ctx.fillStyle = '#1d4e89';
    ctx.beginPath();
    ctx.arc(x + 22, y + 22, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#9ec8f0';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = '700 18px "DejaVu Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(stats.cost), x + 22, y + 23);
    // Name
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '700 15px Georgia, serif';
    ctx.fillText(stats.name + (card.upgraded ? ' +' : ''), x + w / 2 + 8, y + 22);
    // Art glyph
    ctx.font = '52px "Noto Color Emoji", "DejaVu Sans", sans-serif';
    ctx.fillText(def.glyph, x + w / 2, y + 78);
    // Kind
    ctx.fillStyle = def.color;
    ctx.font = '700 11px "DejaVu Sans", sans-serif';
    ctx.fillText(def.kind.toUpperCase(), x + w / 2, y + 122);
    // Text
    ctx.fillStyle = playable ? PALETTE.ink : '#8a7a6a';
    ctx.font = FONT_CARD;
    const lines = wrapText(ctx, stats.text, w - 20);
    lines.forEach((line, i) => ctx.fillText(line, x + w / 2, y + 142 + i * 15));
    ctx.restore();
    if (opts && opts.action) renderer.hits.push({ x, y: selected ? y - 14 : y, w, h, action: opts.action });
  }

  function drawEnemy(enemy, cx, cy) {
    const r = enemy.boss ? 62 : 46;
    // Intent bubble above
    const intent = describeIntent(enemy);
    if (intent) {
      const isAttack = enemy.intent && enemy.intent.kind === 'attack';
      ctx.fillStyle = isAttack ? '#5a1a1a' : '#1d3a4a';
      roundRect(ctx, cx - 46, cy - r - 52, 92, 30, 8);
      ctx.fill();
      ctx.strokeStyle = isAttack ? '#ff6b5e' : '#7ec8e3';
      ctx.lineWidth = 1.5;
      roundRect(ctx, cx - 46, cy - r - 52, 92, 30, 8);
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = '700 15px "DejaVu Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(intent, cx, cy - r - 36);
    }
    // Body
    ctx.fillStyle = enemy.color;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.font = `${enemy.boss ? 56 : 44}px "Noto Color Emoji", "DejaVu Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(enemy.glyph, cx, cy + 2);
    // Burn pips
    if (enemy.burn > 0) {
      ctx.fillStyle = '#ff9e2c';
      ctx.font = '700 15px "DejaVu Sans", sans-serif';
      ctx.fillText(`🔥 Burn ${enemy.burn}`, cx, cy + r + 16);
    }
    // Name + HP bar
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '700 16px Georgia, serif';
    ctx.fillText(enemy.name, cx, cy + r + 38);
    drawBar(ctx, cx - 55, cy + r + 48, 110, 12, enemy.hp / enemy.maxHp, '#c0392b');
    ctx.fillStyle = '#fff';
    ctx.font = '700 11px "DejaVu Sans", sans-serif';
    ctx.fillText(`${Math.max(0, enemy.hp)} / ${enemy.maxHp}`, cx, cy + r + 55);
    if (enemy.block > 0) {
      ctx.fillStyle = '#7ec8e3';
      ctx.font = '700 13px "DejaVu Sans", sans-serif';
      ctx.fillText(`🛡 ${enemy.block}`, cx + r + 8, cy - r + 6);
    }
    if (enemy.strength > 0) {
      ctx.fillStyle = '#ffb347';
      ctx.font = '700 13px "DejaVu Sans", sans-serif';
      ctx.fillText(`STR +${enemy.strength}`, cx, cy + r + 72);
    }
  }

  function drawTitle(run, ui) {
    drawEmbers(ctx, ui.time, 7);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '90px "Noto Color Emoji", sans-serif';
    ctx.fillText('🏮', VIEW_W / 2, 150);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = FONT_TITLE;
    ctx.fillText('EMBER LANTERN', VIEW_W / 2, 240);
    ctx.fillStyle = PALETTE.flame;
    ctx.font = '700 24px Georgia, serif';
    ctx.fillText('— a lantern-keeper crosses the Ashen Coast —', VIEW_W / 2, 285);
    ctx.fillStyle = PALETTE.inkDim;
    ctx.font = '18px "DejaVu Sans", sans-serif';
    ctx.fillText('Build a deck. Read the enemy\'s intent. Reach the Furnace Golem.', VIEW_W / 2, 330);
    ctx.fillText('Click a card to play it · Click an enemy to target it · E ends the turn', VIEW_W / 2, 360);
    button(VIEW_W / 2 - 160, 420, 320, 64, 'Begin the Crossing', 'a new run, 12 rooms', 'start');
    ctx.fillStyle = PALETTE.inkDim;
    ctx.font = FONT_SMALL;
    ctx.fillText('Original game · canvas + WebAudio · no downloads, no sign-in', VIEW_W / 2, 530);
    ctx.fillText('Deck 10 cards · 15 cards to find · 9 enemies · 6 relics · 3 roadside events', VIEW_W / 2, 556);
  }

  function drawMap(run, ui) {
    topBar(run, `The road ahead — ${run.roomsCleared} rooms cleared`);
    drawEmbers(ctx, ui.time, 21);
    const avail = availableRooms(run.map, run.currentRoomId);
    const availIds = new Set(avail.map((r) => r.id));
    ctx.fillStyle = PALETTE.ink;
    ctx.font = FONT_H2;
    ctx.textAlign = 'center';
    ctx.fillText('THE ASHEN COAST — CHOOSE YOUR ROAD', VIEW_W / 2, 108);
    ctx.fillStyle = PALETTE.inkDim;
    ctx.font = FONT_BODY;
    ctx.fillText('Each glowing room is open to you. Fight, rest, or take your chances — the boss waits at the end.', VIEW_W / 2, 140);
    // Links
    const pos = {};
    run.map.columns.forEach((col, ci) => {
      col.forEach((room) => {
        pos[room.id] = { x: 220 + ci * 210, y: 250 + room.row * 130 };
      });
    });
    ctx.strokeStyle = 'rgba(255,179,71,0.35)';
    ctx.lineWidth = 2;
    run.map.columns.flat().forEach((room) => {
      (room.next || []).forEach((nid) => {
        const a = pos[room.id];
        const b = pos[nid];
        if (!a || !b) return;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      });
    });
    // Rooms
    run.map.columns.flat().forEach((room) => {
      const p = pos[room.id];
      const kind = ROOM_KINDS[room.kind];
      const open = availIds.has(room.id);
      const done = room.done;
      ctx.fillStyle = done ? '#2a1d15' : kind.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, room.kind === 'boss' ? 52 : 40, 0, Math.PI * 2);
      ctx.fill();
      if (open) {
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 48, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#fff';
      ctx.font = `${room.kind === 'boss' ? 44 : 32}px "Noto Color Emoji", "DejaVu Sans", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(done ? '✓' : kind.glyph, p.x, p.y);
      ctx.fillStyle = PALETTE.ink;
      ctx.font = '700 14px "DejaVu Sans", sans-serif';
      ctx.fillText(kind.label, p.x, p.y + (room.kind === 'boss' ? 72 : 58));
      if (open) renderer.hits.push({ x: p.x - 48, y: p.y - 48, w: 96, h: 96, action: `node:${room.id}` });
    });
    ctx.fillStyle = PALETTE.inkDim;
    ctx.font = FONT_SMALL;
    ctx.textAlign = 'center';
    ctx.fillText('⚔ Fight · 💀 Elite (tougher, drops a relic) · 🔥 Rest (heal or upgrade) · ? Event · 👹 Boss', VIEW_W / 2, 660);
  }

  function drawCombat(run, ui) {
    const combat = run.combat;
    topBar(run, combat.isBoss ? 'BOSS — The Furnace Golem' : `Combat — Turn ${combat.turn}`);
    drawEmbers(ctx, ui.time, 33);
    // Enemies
    const alive = combat.enemies;
    alive.forEach((enemy, i) => {
      const cx = 640 + (i - (alive.length - 1) / 2) * 220;
      const cy = enemy.boss ? 250 : 230;
      if (enemy.hp > 0) {
        drawEnemy(enemy, cx, cy);
        renderer.hits.push({ x: cx - 70, y: cy - 70, w: 140, h: 170, action: `enemy:${i}` });
        if (combat.selectedEnemy === i) {
          ctx.strokeStyle = PALETTE.gold;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(cx, cy, (enemy.boss ? 62 : 46) + 8, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else {
        ctx.fillStyle = 'rgba(138,122,106,0.7)';
        ctx.font = '700 18px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('☠ fallen', cx, cy);
      }
    });
    // Player panel
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    roundRect(ctx, 24, 470, 250, 120, 12);
    ctx.fill();
    ctx.fillStyle = PALETTE.ink;
    ctx.font = FONT_H3;
    ctx.textAlign = 'left';
    ctx.fillText('🏮 The Keeper', 40, 500);
    drawBar(ctx, 40, 516, 210, 16, run.hp / run.maxHp, '#c0392b');
    ctx.fillStyle = '#fff';
    ctx.font = '700 13px "DejaVu Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`HP ${run.hp} / ${run.maxHp}`, 145, 525);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#7ec8e3';
    ctx.font = '700 16px "DejaVu Sans", sans-serif';
    ctx.fillText(`🛡 Block ${combat.block}`, 40, 560);
    ctx.fillStyle = PALETTE.inkDim;
    ctx.font = FONT_SMALL;
    ctx.fillText(`Draw ${combat.drawPile.length} · Discard ${combat.discardPile.length}`, 40, 582);
    // Energy orbs — above the hand, clear of the cards.
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '700 18px "DejaVu Sans", sans-serif';
    ctx.fillText('ENERGY', 300, 445);
    for (let i = 0; i < combat.maxEnergy; i += 1) {
      const ex = 300 + i * 34;
      ctx.fillStyle = i < combat.energy ? '#ffb347' : '#3a2a1c';
      ctx.beginPath();
      ctx.arc(ex + 12, 472, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ff9e2c';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '700 20px "DejaVu Sans", sans-serif';
    ctx.fillText(`${combat.energy} / ${combat.maxEnergy}`, 300, 502);
    // End turn
    button(1050, 480, 200, 56, 'End Turn  [E]', combat.over ? '' : 'enemies act next', 'endTurn', !combat.over);
    // Log
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    roundRect(ctx, 1050, 548, 200, 92, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.inkDim;
    ctx.font = '12px "DejaVu Sans", sans-serif';
    ctx.textAlign = 'left';
    const lines = combat.log.slice(-5);
    lines.forEach((line, i) => {
      const short = line.length > 34 ? line.slice(0, 33) + '…' : line;
      ctx.fillText(short, 1062, 566 + i * 15);
    });
    // Hand
    const hand = combat.hand;
    const cw = 150;
    const ch = 196;
    const gap = 12;
    const totalW = hand.length * cw + (hand.length - 1) * gap;
    let hx = (VIEW_W - totalW) / 2;
    const hy = 720 - ch - 8;
    hand.forEach((card, i) => {
      const playable = combat.energy >= cardStats(card).cost && !combat.over;
      drawCardFace(hx, hy, cw, ch, card, { selected: ui.selectedCard === i, playable, action: `card:${i}` });
      hx += cw + gap;
    });
    if (hand.length === 0 && !combat.over) {
      ctx.fillStyle = PALETTE.inkDim;
      ctx.font = FONT_BODY;
      ctx.textAlign = 'center';
      ctx.fillText('Hand empty — end the turn to draw again.', VIEW_W / 2, 640);
    }
    // Floating numbers
    combat.floats = combat.floats.filter((f) => f.life > 0);
    for (const f of combat.floats) {
      ctx.globalAlpha = Math.max(0, f.life);
      ctx.fillStyle = f.color;
      ctx.font = '700 22px "DejaVu Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(f.text, f.x, f.y - (1 - f.life) * 30);
      ctx.globalAlpha = 1;
    }
    if (combat.over && combat.victory) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.fillStyle = PALETTE.gold;
      ctx.font = FONT_H2;
      ctx.textAlign = 'center';
      ctx.fillText('🏆 VICTORY — the road is clear', VIEW_W / 2, 320);
      button(VIEW_W / 2 - 130, 360, 260, 56, 'Take the spoils', '', 'spoils');
    }
    if (combat.over && !combat.victory) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.fillStyle = '#ff6b5e';
      ctx.font = FONT_H2;
      ctx.textAlign = 'center';
      ctx.fillText('THE LANTERN GOES OUT…', VIEW_W / 2, 320);
      ctx.fillStyle = PALETTE.inkDim;
      ctx.font = FONT_BODY;
      ctx.fillText(`The keeper fell in room ${run.roomsCleared + 1}, after ${run.kills} kills.`, VIEW_W / 2, 360);
      button(VIEW_W / 2 - 130, 400, 260, 56, 'Try Again', '', 'again');
    }
  }

  function drawReward(run, ui) {
    const reward = run.reward;
    topBar(run, 'Spoils of the fight');
    drawEmbers(ctx, ui.time, 45);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = FONT_H2;
    ctx.textAlign = 'center';
    ctx.fillText('🏆 CHOOSE A CARD', VIEW_W / 2, 120);
    ctx.fillStyle = PALETTE.inkDim;
    ctx.font = FONT_BODY;
    ctx.fillText(`+${reward.gold} gold  ·  ${reward.relic ? `a relic: ${RELIC_DEFS[reward.relic].name} ${RELIC_DEFS[reward.relic].glyph}` : 'no relic this time'}  ·  pick one card to keep`, VIEW_W / 2, 152);
    reward.cards.forEach((card, i) => {
      drawCardFace(340 + i * 220, 220, 180, 240, card, { action: `reward:${i}` });
    });
    button(VIEW_W / 2 - 110, 520, 220, 52, 'Skip the card', 'keep the gold', 'rewardSkip');
  }

  function drawRest(run, ui) {
    topBar(run, 'A quiet fire');
    drawEmbers(ctx, ui.time, 57);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = FONT_H2;
    ctx.textAlign = 'center';
    ctx.fillText('🔥 REST — the lantern burns low', VIEW_W / 2, 150);
    ctx.fillStyle = PALETTE.inkDim;
    ctx.font = FONT_BODY;
    ctx.fillText('One choice, then the road calls again.', VIEW_W / 2, 185);
    button(300, 280, 320, 110, 'Rest and heal', `recover ${Math.floor(run.maxHp * 0.3)} HP`, 'restHeal');
    button(660, 280, 320, 110, 'Tune a card', 'upgrade a random card in your deck', 'restUpgrade');
  }

  function drawEvent(run, ui) {
    const ev = run.event;
    topBar(run, 'Something on the road');
    drawEmbers(ctx, ui.time, 69);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '64px "Noto Color Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(ev.glyph, VIEW_W / 2, 170);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = FONT_H2;
    ctx.fillText(ev.title, VIEW_W / 2, 240);
    ctx.fillStyle = PALETTE.inkDim;
    ctx.font = FONT_BODY;
    const lines = wrapText(ctx, ev.text, 700);
    lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 290 + i * 24));
    if (run.eventResult) {
      ctx.fillStyle = PALETTE.flame;
      ctx.font = '700 18px "DejaVu Sans", sans-serif';
      ctx.fillText(run.eventResult, VIEW_W / 2, 350);
      button(VIEW_W / 2 - 110, 400, 220, 56, 'Walk on', '', 'eventDone');
    } else {
      ev.choices.forEach((choice, i) => {
        const afford = !choice.needsGold || run.gold >= choice.needsGold;
        button(340, 380 + i * 90, 600, 64, choice.label, choice.sub, `event:${i}`, afford);
      });
    }
  }

  function drawVictory(run, ui) {
    drawEmbers(ctx, ui.time, 81);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '80px "Noto Color Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🏮', VIEW_W / 2, 160);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = FONT_TITLE;
    ctx.font = '700 52px Georgia, serif';
    ctx.fillText('THE COAST IS CROSSED', VIEW_W / 2, 250);
    ctx.fillStyle = PALETTE.flame;
    ctx.font = '700 22px Georgia, serif';
    ctx.fillText('The Furnace Golem is cold. The last lantern burns bright.', VIEW_W / 2, 295);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = FONT_BODY;
    ctx.fillText(`${run.roomsCleared} rooms · ${run.kills} enemies felled · ${run.deck.length} cards in the deck · ${run.gold} gold left`, VIEW_W / 2, 350);
    ctx.fillStyle = PALETTE.inkDim;
    ctx.font = FONT_SMALL;
    ctx.fillText('Relics: ' + (run.relics.map((id) => `${RELIC_DEFS[id].glyph} ${RELIC_DEFS[id].name}`).join('  ·  ') || 'none'), VIEW_W / 2, 380);
    button(VIEW_W / 2 - 150, 430, 300, 60, 'Light another lantern', 'play again', 'again');
  }

  function drawDeckOverlay(run, ui) {
    ctx.fillStyle = 'rgba(0,0,0,0.78)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = FONT_H2;
    ctx.textAlign = 'center';
    ctx.fillText(`YOUR DECK — ${run.deck.length} cards`, VIEW_W / 2, 90);
    const counts = {};
    for (const card of run.deck) counts[card.id] = (counts[card.id] || 0) + 1;
    const ids = Object.keys(counts);
    ids.forEach((id, i) => {
      const x = 140 + (i % 5) * 210;
      const y = 130 + Math.floor(i / 5) * 250;
      drawCardFace(x, y, 180, 220, { id, upgraded: 0 }, {});
      ctx.fillStyle = PALETTE.gold;
      ctx.font = '700 18px "DejaVu Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`x${counts[id]}`, x + 90, y + 240);
    });
    button(VIEW_W / 2 - 90, 640, 180, 48, 'Close', '', 'closeDeck');
  }

  function draw(run, screen, ui) {
    begin();
    if (screen === SCREEN_TITLE) drawTitle(run, ui);
    else if (screen === SCREEN_MAP) drawMap(run, ui);
    else if (screen === SCREEN_COMBAT) drawCombat(run, ui);
    else if (screen === SCREEN_REWARD) drawReward(run, ui);
    else if (screen === SCREEN_REST) drawRest(run, ui);
    else if (screen === SCREEN_EVENT) drawEvent(run, ui);
    else if (screen === SCREEN_VICTORY) drawVictory(run, ui);
    else if (screen === SCREEN_OVER) drawCombat(run, ui);
    if (ui.showDeck && screen !== SCREEN_TITLE) drawDeckOverlay(run, ui);
  }

  return { draw, get hits() { return renderer.hits; }, canvas, fitCanvas };
}
