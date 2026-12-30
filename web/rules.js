// The only door to the game rules, which are written in Blood (see ../src/wasm.blood).
import { markOf } from './online.js';
const HEADER = 32, UNIT = 12, SIZE = 3199, PAIR = 3077, FIELD = 3103, ROADS = 3152, EVENTS = 16384;
export const KIND = { WORKER: 0, SWORD: 1, ZOMBIE: 2, ARCHER: 3, KNIGHT: 4, HEALER: 5, RUNNER: 6, BRUTE: 7, SPITTER: 8, WALL: 9, TOWER: 10, BARRACKS: 11, HOUSE: 12, TORCH: 13, JOAN: 14, GLASDALE: 15, PHALANX: 16, COMPANION: 17, ALEXANDER: 18, ELEPHANT: 19, DARIUS: 20, LEGIONARY: 21, BALLISTA: 22, CAESAR: 23, VERCINGETORIX: 24, RIDER: 25, LANCER: 26, GENGHIS: 27, JIUJIN: 28, WARRIOR: 29, CHARIOT: 30, BOUDICA: 31, FACILIS: 32 };
export const isLeader = (kind) => kind === KIND.JOAN || kind === KIND.ALEXANDER || kind === KIND.CAESAR || kind === KIND.GENGHIS || kind === KIND.BOUDICA;
export const isBoss = (kind) => kind === KIND.GLASDALE || kind === KIND.DARIUS || kind === KIND.VERCINGETORIX || kind === KIND.JIUJIN || kind === KIND.FACILIS;
export const SIDE = { PEOPLE: 0, BUILDING: 1, UNDEAD: 2 };
export const NONE = 65535;
export const CHOICE = { NOTHING: 0, MOVE: 1, ATTACK: 2, MINE: 3, DELIVER: 4, HEAL: 5 };
const EVENT = [null, 'step', 'strike', 'hall', 'die', 'mine', 'deliver', 'spawn', 'heal', 'turn', 'cast', 'promote', 'pass', 'take', 'drop', 'scorch', 'rescue', 'lost'];
export const MODE = { SOLO: 0, COOP: 1, DUEL: 2 };
/// The cells of the Gate of the Dead, as in map.blood.
export const GATE = [186, 187];

export async function loadRules() {
  const reply = await fetch('game.wasm', { cache: 'no-store' });
  if (!reply.ok) throw new Error('game.wasm não foi encontrado');
  const code = await reply.arrayBuffer(), { instance } = await WebAssembly.instantiate(code, {});
  const e = instance.exports;
  e.__wasm_call_ctors?.();
  const info = e.ua_info() >>> 0;
  const cols = info & 255, rows = (info >> 8) & 255, base = info >>> 16, n = cols * rows;
  const state = e.blood_alloc(SIZE, 16) >>> 0, out = e.blood_alloc(EVENTS, 16) >>> 0;
  if (!state || !out) throw new Error('sem memória para a partida');
  // A new match starts on clean memory, so that it is the same bytes in every browser.
  const clear = () => new Uint8Array(e.memory.buffer, state, SIZE).fill(0);
  const read = (at, len) => new Uint8Array(e.memory.buffer, at, len).slice();
  const events = (count) => {
    if (count < 0) return null;
    const v = new DataView(read(out, 8 * count).buffer);
    return Array.from({ length: count }, (_, i) => ({ type: EVENT[v.getUint8(8 * i)], amount: v.getUint8(8 * i + 1), unit: v.getUint16(8 * i + 2, true), other: v.getUint16(8 * i + 4, true) }));
  };
  const stats = Array.from({ length: 33 }, (_, k) => { e.ua_stats(k, out, 8); const [cost, wood, hp, damage, move, range, barracks, side] = read(out, 8); return { cost, wood, hp, damage, move, range, barracks: !!barracks, side }; }), kindSide = stats.map((s) => s.side);
  const self = {
    /// Tells one edition of the rules from another.
    edition: markOf(new Uint8Array(code)),
    /// An order as a list, [name, numbers...], the way it travels to the other player.
    run: ([name, ...numbers]) => self[name](...numbers),
    cols, rows, base, count: n, stats,
    horde: (turn, easy) => e.ua_horde(turn, easy ? 1 : 0),
    start(seed, easy, battle = 0) { clear(); e.ua_start(seed, easy ? 1 : 0, battle, state, SIZE); },
    /// A match for two: `mode` from MODE, then the battle each player's leader comes from.
    startPair(seed, easy, battle, mode, first, second) { clear(); e.ua_start_pair(seed, easy ? 1 : 0, battle, mode, first, second, state, SIZE); },
    lesson() { clear(); e.ua_lesson(state, SIZE); },
    bytes: () => read(state, SIZE),
    restore(bytes) {
      // Matches saved before two could play lack the last part.
      if (bytes.length === PAIR) { const old = bytes; bytes = new Uint8Array(SIZE); bytes.set(old); bytes.set([0, 0, 2, old[23], base & 255, base >> 8, 0, 1, base & 255, base >> 8], PAIR); }
      // The ones from before the events lack the stranded and the fires: there were none.
      if (bytes.length === FIELD) { const old = bytes; bytes = new Uint8Array(SIZE); bytes.set(old); }
      // And the ones from before the roads.
      if (bytes.length === ROADS) { const old = bytes; bytes = new Uint8Array(SIZE); bytes.set(old); }
      if (bytes.length !== SIZE) throw new Error('partida salva inválida'); new Uint8Array(e.memory.buffer, state, SIZE).set(bytes);
    },
    /// The match as `viewer` knows it: gold, wood, army and hall are that player's.
    game(viewer) {
      const b = read(state, SIZE), v = new DataView(b.buffer), two = (at) => v.getUint16(at, true);
      const mode = b[PAIR], now = b[PAIR + 1], active = { host: b[PAIR + 3], base: two(PAIR + 4), gold: two(4), wood: two(16), hall: b[2], level: b[15], kills: two(8), wait: [b[24], b[25], b[26]] };
      const idle = mode ? { host: b[PAIR + 6], base: two(PAIR + 8), gold: two(PAIR + 10), wood: two(PAIR + 12), hall: b[PAIR + 16], level: b[PAIR + 7], kills: two(PAIR + 14), wait: [b[PAIR + 17], b[PAIR + 18], b[PAIR + 19]] } : active;
      if (mode === MODE.COOP) Object.assign(idle, { hall: active.hall, level: active.level, kills: active.kills });
      const camps = now ? [idle, active] : [active, idle]; for (const c of camps) c.hallMax = (mode === MODE.DUEL ? 45 : 30) + 15 * (c.level - 1);
      const me = mode ? viewer ?? now : 0, own = camps[me];
      const units = Array.from({ length: b[3] }, (_, i) => {
        const at = HEADER + 3 * n + UNIT * i;
        const kind = b[at + 4], owner = b[at + 7] >> 4, dead = kindSide[kind] === SIDE.UNDEAD;
        return { owner, host: dead ? b[23] : camps[owner].host, id: two(at), cell: two(at + 2), kind, hp: b[at + 5], maxHp: b[at + 6], carry: b[at + 7] & 15, wood: !!(b[at + 9] & 1), xp: b[at + 9] >> 1 & 15, blessed: !!(b[at + 9] & 32), furious: !!(b[at + 9] & 64), moved: !!(b[at + 8] & 1), acted: !!(b[at + 8] & 2), stunned: !!(b[at + 8] & 4), guarded: !!(b[at + 8] & 8), ride: b[at + 8] >> 4 & 3, lured: b[at + 8] >> 6, order: two(at + 10) };
      });
      return { turn: b[0], status: ['playing', 'won', 'lost'][b[1]], hall: own.hall, gold: own.gold, kills: own.kills, seed: two(10) + two(12) * 65536, easy: b[14] === 1, battle: b[23], level: own.level, wood: own.wood, army: b[18], armyMax: b[19], hallMax: own.hallMax, price: b[21], barracks: !!b[22], wait: own.wait, mode, now, me, camps, base: own.base, host: own.host, winner: b[PAIR + 2], relic: b[PAIR + 24] >> me & 1 ? two(PAIR + 20) - 1 : -1, bearer: two(PAIR + 22), stranded: two(FIELD) - 1, holder: b[31], ready: [b[28], b[29], b[30]], kingTurn: b[27], units, roads: Array.from({ length: n }, (_, i) => b[ROADS + (i >> 3)] >> (i & 7) & 1),
        map: { tiles: b.slice(HEADER, HEADER + n), lift: b.slice(HEADER + n, HEADER + 2 * n), gold: b.slice(HEADER + 2 * n, HEADER + 3 * n) } };
    },
    options(id) { e.ua_options(state, SIZE, id, out, 2 * n); return { choice: read(out, n), cost: read(out + n, n) }; },
    spots(kind) { e.ua_spots(state, SIZE, kind, out, n); return read(out, n); },
    seen(viewer = 0) { e.ua_seen(state, SIZE, viewer, out, n); return read(out, n); },
    /// What the event of the battle does to each cell (1 soon, 2 now), its stage (0 unknown, 1 tomorrow, 2 today, 3 over) and its day.
    omens() { e.ua_omens(state, SIZE, out, n + 2); const v = read(out, n + 2); return { cells: v.slice(0, n), stage: v[n], day: v[n + 1] }; },
    /// Wood for a road from the hall to each mine and forest (0: none needed, or none can go), and the cells it would still cover.
    roads() { e.ua_roads(state, SIZE, out, n); return read(out, n); },
    route(goal) { e.ua_route(state, SIZE, goal, out, n); return read(out, n); },
    pave: (goal) => events(e.ua_pave(state, SIZE, goal, out, EVENTS)),
    forecast: () => events(e.ua_forecast(state, SIZE, out, EVENTS)),
    // Each returns what happened, or null when the rules refuse.
    send: (id, cell) => events(e.ua_send(state, SIZE, id, cell, out, EVENTS)),
    cast: (power) => events(e.ua_cast(state, SIZE, power, out, EVENTS)),
    /// Cells the leader can charge now, and the charge itself.
    targets() { e.ua_targets(state, SIZE, out, n); return read(out, n); },
    charge: (cell) => events(e.ua_charge(state, SIZE, cell, out, EVENTS)),
    upgrade: () => events(e.ua_upgrade(state, SIZE, out, EVENTS)),
    place: (kind, cell) => events(e.ua_place(state, SIZE, kind, cell, out, EVENTS)),
    assign: (id, mine) => events(e.ua_assign(state, SIZE, id, mine, out, EVENTS)),
    order: (id) => events(e.ua_order(state, SIZE, id, out, EVENTS)),
    endTurn: () => events(e.ua_end_turn(state, SIZE, out, EVENTS)),
  };
  return self;
}
