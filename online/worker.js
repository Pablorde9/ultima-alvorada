// Keeps matches for two and passes orders between the players. It does not know the rules of the
// game: a match is how it started plus the list of orders, and each browser works out the rest.
import { DurableObject } from 'cloudflare:workers';

const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const ORDERS = new Set(['send', 'cast', 'charge', 'upgrade', 'place', 'assign', 'order', 'pave', 'endTurn']);
const DAY = 864e5, KEPT = 30 * DAY, LONGEST = 12000;
const whole = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
const isToken = (t) => typeof t === 'string' && /^[0-9a-f]{32}$/.test(t);
const says = (status, code) => Response.json({ error: code }, { status });

export default {
  async fetch(request, env) {
    const url = new URL(request.url), origin = request.headers.get('Origin');
    if (origin && new URL(origin).host !== url.host) return says(403, 'origin');
    if (url.pathname === '/api/rooms' && request.method === 'POST') {
      if (+request.headers.get('Content-Length') > 1000) return says(413, 'size');
      let b; try { b = await request.json(); } catch { return says(400, 'request'); }
      if (!b || !(b.mode === 1 || b.mode === 2) || !whole(b.battle, 4) || !whole(b.host, 4) || !whole(b.seed, 2 ** 32 - 1) || !isToken(b.token) || typeof b.rules !== 'string' || b.rules.length > 16) return says(400, 'request');
      const room = { mode: b.mode, easy: !!b.easy && b.mode === 1, battle: b.battle, seed: b.seed, rules: b.rules, hosts: [b.host, null], tokens: [b.token, null] };
      for (let i = 0; i < 5; i++) {
        const code = [...crypto.getRandomValues(new Uint8Array(6))].map((n) => LETTERS[n % LETTERS.length]).join('');
        if (await env.ROOMS.getByName(code).create(room)) return Response.json({ code });
      }
      return says(503, 'full');
    }
    const code = /^\/api\/rooms\/([A-Z2-9]{6})$/.exec(url.pathname)?.[1];
    if (code && request.headers.get('Upgrade') === 'websocket') return env.ROOMS.getByName(code).fetch(request);
    return says(404, 'missing');
  },
};

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    // The browser's "are you there" is answered without waking the room.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    this.shouted = [0, 0]; this.room = null; this.count = this.ends = 0;
    // A code nobody created leaves nothing behind.
    if (ctx.storage.sql.exec("SELECT 1 FROM sqlite_master WHERE name = 'room'").toArray().length) this.load();
  }
  load() {
    const sql = this.ctx.storage.sql;
    this.room = JSON.parse(sql.exec('SELECT data FROM room').one().data);
    const { n, ends } = sql.exec("SELECT COUNT(*) AS n, COALESCE(SUM(json LIKE '[\"endTurn\"%'), 0) AS ends FROM orders").one();
    this.count = n; this.ends = ends;
  }
  async create(room) {
    if (this.room) return false;
    const sql = this.ctx.storage.sql;
    sql.exec('CREATE TABLE room (data TEXT)'); sql.exec('CREATE TABLE orders (n INTEGER PRIMARY KEY, json TEXT, mark TEXT)');
    sql.exec('INSERT INTO room VALUES (?)', JSON.stringify(room)); this.room = room;
    await this.ctx.storage.setAlarm(Date.now() + KEPT);
    return true;
  }
  /// A match nobody touched for a month is thrown away.
  async alarm() {
    for (const s of this.ctx.getWebSockets()) s.close(4004, 'expired');
    await this.ctx.storage.deleteAll(); this.room = null; this.count = this.ends = 0;
  }
  async fetch() {
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server); server.serializeAttachment({ seat: -1 });
    return new Response(null, { status: 101, webSocket: client });
  }
  seatOf(socket) { return socket.deserializeAttachment()?.seat ?? -1; }
  seated(except) { return this.ctx.getWebSockets().filter((s) => s !== except && s.readyState === 1 && this.seatOf(s) >= 0); }
  tell(message, except) { const text = JSON.stringify(message); for (const s of this.seated(except)) try { s.send(text); } catch { /* it is closing */ } }
  presence(except) { const here = [false, false]; for (const s of this.seated(except)) here[this.seatOf(s)] = true; return here; }
  /// The match as `seat` needs it, with the orders from number `from` on.
  welcome(socket, seat, from) {
    const { tokens, ...room } = this.room;
    const orders = this.ctx.storage.sql.exec('SELECT json, mark FROM orders WHERE n >= ? ORDER BY n', from).toArray().map((r) => [JSON.parse(r.json), r.mark]);
    socket.send(JSON.stringify({ t: 'room', seat, room, from, orders, here: this.presence() }));
  }
  sit(socket, seat) {
    // The same player in a second window takes the place of the first.
    for (const s of this.ctx.getWebSockets()) if (s !== socket && this.seatOf(s) === seat) { s.serializeAttachment({ seat: -1 }); s.close(4001, 'elsewhere'); }
    socket.serializeAttachment({ seat });
  }
  async webSocketMessage(socket, text) {
    const no = (code) => socket.send(JSON.stringify({ t: 'error', code }));
    if (typeof text !== 'string' || text.length > 400) { no('request'); return; }
    let m; try { m = JSON.parse(text); } catch { m = null; }
    if (!m || typeof m !== 'object') { no('request'); return; }
    if (!this.room) { no('missing'); return; }
    const room = this.room, seat = this.seatOf(socket);
    if (m.t === 'enter' || m.t === 'sit') {
      if (!isToken(m.token)) { no('request'); return; }
      let mine = room.tokens.indexOf(m.token);
      if (mine < 0 && room.tokens[1]) { no('full'); return; }
      if (mine < 0 && m.t === 'enter') { const { tokens, ...open } = room; socket.send(JSON.stringify({ t: 'invite', room: open })); return; }
      if (mine < 0) {
        if (!whole(m.host, 4)) { no('request'); return; }
        mine = 1; room.tokens[1] = m.token; room.hosts[1] = m.host;
        this.ctx.storage.sql.exec('UPDATE room SET data = ?', JSON.stringify(room));
        this.sit(socket, mine); for (const s of this.seated()) this.welcome(s, this.seatOf(s), 0);
        return;
      }
      this.sit(socket, mine); this.welcome(socket, mine, whole(m.from, this.count) ? m.from : 0); this.tell({ t: 'here', here: this.presence() }, socket);
      return;
    }
    if (seat < 0) { no('seat'); return; }
    if (m.t === 'order') {
      const o = m.order;
      if (!Array.isArray(o) || o.length > 3 || !ORDERS.has(o[0]) || !o.slice(1).every((n) => whole(n, 65535)) || typeof m.mark !== 'string' || m.mark.length > 16) { no('request'); return; }
      // Only whoever has the turn may give the next order.
      if (m.n !== this.count || seat !== this.ends % 2 || !room.tokens[1] || this.count >= LONGEST) { no('order'); return; }
      this.ctx.storage.sql.exec('INSERT INTO orders VALUES (?, ?, ?)', m.n, JSON.stringify(o), m.mark);
      this.count++; if (o[0] === 'endTurn') { this.ends++; await this.ctx.storage.setAlarm(Date.now() + KEPT); }
      this.tell({ t: 'order', n: m.n, order: o, mark: m.mark });
      return;
    }
    if (m.t === 'shout' && whole(m.i, 9)) {
      if (Date.now() - this.shouted[seat] < 1500) return;
      this.shouted[seat] = Date.now(); this.tell({ t: 'shout', seat, i: m.i }, socket);
    }
  }
  async webSocketClose(socket) { if (this.seatOf(socket) >= 0) this.tell({ t: 'here', here: this.presence(socket) }, socket); }
  async webSocketError(socket) { await this.webSocketClose(socket); }
}
