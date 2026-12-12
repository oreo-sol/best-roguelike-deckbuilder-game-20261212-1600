// Ember Lantern — the map: a branching road across the Ashen Coast. Four columns of
// three rooms, each room joined to one or two rooms in the next column, and the Furnace
// Golem waiting past the last column. A run ends when the boss falls or the keeper does.
import { MAP_COLUMNS, MAP_ROWS } from './config.js';

export const ROOM_KINDS = {
  combat: { label: 'Fight', glyph: '⚔', color: '#e5484d' },
  elite: { label: 'Elite', glyph: '💀', color: '#b04fe0' },
  rest: { label: 'Rest', glyph: '🔥', color: '#ffb347' },
  event: { label: 'Event', glyph: '?', color: '#7ec8e3' },
  boss: { label: 'BOSS', glyph: '👹', color: '#ff3d00' },
};

const COLUMN_POOLS = [
  ['combat', 'combat', 'event'],
  ['combat', 'elite', 'rest'],
  ['combat', 'event', 'rest'],
  ['combat', 'elite', 'combat'],
];

/** Build a fresh map: columns of rooms with links forward to the next column. */
export function createMap(random) {
  const columns = [];
  for (let c = 0; c < MAP_COLUMNS; c += 1) {
    const kinds = random.shuffle(COLUMN_POOLS[c]);
    const rooms = [];
    for (let r = 0; r < MAP_ROWS; r += 1) {
      rooms.push({ col: c, row: r, kind: kinds[r], done: false, id: `c${c}r${r}` });
    }
    columns.push(rooms);
  }
  const boss = { col: MAP_COLUMNS, row: 1, kind: 'boss', done: false, id: 'boss' };
  columns.push([boss]);
  // Link each room to one or two rooms in the next column, always reachable.
  for (let c = 0; c < MAP_COLUMNS; c += 1) {
    for (const room of columns[c]) {
      const next = columns[c + 1];
      const near = next.filter((n) => Math.abs(n.row - room.row) <= 1);
      const picks = random.shuffle(near).slice(0, random.int(1, 2));
      room.next = picks.map((n) => n.id);
    }
  }
  return { columns, boss };
}

/** The rooms the player may enter right now: column 0 at the start, then the links. */
export function availableRooms(map, currentRoomId) {
  if (!currentRoomId) return map.columns[0];
  const flat = map.columns.flat();
  const current = flat.find((r) => r.id === currentRoomId);
  if (!current || !current.next) return [];
  return current.next.map((id) => flat.find((r) => r.id === id)).filter(Boolean);
}

/** Mark a room visited so the map shows the road already walked. */
export function visitRoom(map, roomId) {
  const room = map.columns.flat().find((r) => r.id === roomId);
  if (room) room.done = true;
  return room;
}
