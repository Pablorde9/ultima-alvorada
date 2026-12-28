// The line between two players in different places. Both browsers hold the whole list of orders and
// work out the match from it; the service (../online/worker.js) only keeps and passes on the list.
const BOOK = 'ultima-alvorada-online';

/// A short mark of some bytes, to notice when two screens stop agreeing.
export function markOf(bytes) { let h = 2166136261; for (const b of bytes) h = Math.imul(h ^ b, 16777619); return (h >>> 0).toString(36); }
export const newToken = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
/// The code in a link or in whatever was typed, or ''.
export const codeOf = (text) => (/(?:partida=|^\s*)([A-Za-z2-9]{6})(?:\s*$|[&#])/.exec(text) ?? [])[1]?.toUpperCase() ?? '';

/// The matches this browser has a seat in: by code, the secret that proves it and how much was watched.
export const book = {
  all() { try { return JSON.parse(localStorage.getItem(BOOK)) ?? {}; } catch { return {}; } },
  put(code, more) { const all = this.all(); all[code] = { ...all[code], ...more, at: Date.now() }; try { localStorage.setItem(BOOK, JSON.stringify(all)); } catch { /* lost when the page closes */ } },
  drop(code) { const all = this.all(); delete all[code]; try { localStorage.setItem(BOOK, JSON.stringify(all)); } catch { /* nothing kept, nothing to drop */ } },
  /// The one played last.
  last() { return Object.entries(this.all()).filter(([, m]) => m.token).sort((a, b) => b[1].at - a[1].at)[0]?.[0] ?? ''; },
};

export async function createRoom(room) {
  const reply = await fetch('/api/rooms', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(room) });
  if (!reply.ok) throw new Error(`o serviço respondeu ${reply.status}`);
  return (await reply.json()).code;
}

/// Stays connected to a match until closed, and catches up by itself after a drop.
/// `on` hears: room, invite, orders (the list grew), here, shout, state (true when connected), error.
export function createLink({ url, token, on, beat = 15e3 }) {
  const log = []; // [order, mark], mine first here, then confirmed by the service
  let socket = null, over = false, tries = 0, known = 0, heard = 0, again = 0, room = null, seat = -1;
  const send = (m) => { if (socket?.readyState === 1) socket.send(JSON.stringify(m)); };
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  function stop(code) { over = true; clearTimeout(again); clearInterval(pulse); const s = socket; socket = null; s?.close(); if (code) on.error?.(code); }
  function lost() { if (over) return; const s = socket; socket = null; s?.close(); on.state?.(false); clearTimeout(again); again = setTimeout(open, Math.min(8000, 400 * 2 ** tries++)); }
  function open() {
    clearTimeout(again); if (over) return;
    const s = socket = new WebSocket(url); heard = Date.now();
    s.onopen = () => { if (s === socket) send({ t: 'enter', token, from: known }); };
    s.onmessage = (e) => { if (s !== socket) return; heard = Date.now(); if (e.data !== 'pong') take(JSON.parse(e.data)); };
    s.onclose = (e) => { if (s !== socket) return; if (e.code === 4001 || e.code === 4004) stop(e.code === 4001 ? 'elsewhere' : 'missing'); else lost(); };
  }
  /// One order from the service: a new one, or word that mine arrived.
  function add(n, order, mark) {
    if (n < known) return true;
    if (n > known) { lost(); return false; }
    if (n < log.length) { if (!same(log[n], [order, mark])) { stop('apart'); return false; } } else log.push([order, mark]);
    known++; return true;
  }
  function take(m) {
    if (m.t === 'room') {
      tries = 0; room = m.room; seat = m.seat;
      for (let i = 0; i < m.orders.length; i++) if (!add(m.from + i, ...m.orders[i])) return;
      // Whatever was ordered while the line was down goes now.
      for (let n = known; n < log.length; n++) send({ t: 'order', n, order: log[n][0], mark: log[n][1] });
      on.state?.(true); on.room?.(m); on.here?.(m.here); on.orders?.();
    } else if (m.t === 'order') { if (add(m.n, m.order, m.mark)) on.orders?.(); }
    else if (m.t === 'here') on.here?.(m.here);
    else if (m.t === 'shout') on.shout?.(m.seat, m.i);
    else if (m.t === 'invite') { tries = 0; on.state?.(true); on.invite?.(m.room); }
    else if (m.t === 'error') { if (m.code === 'order' || m.code === 'seat') lost(); else stop(m.code); }
  }
  // A line can die without a word: ask, and call again when nobody answers.
  const pulse = setInterval(() => { if (!socket) return; if (Date.now() - heard > beat * 2.5) lost(); else if (socket.readyState === 1) socket.send('ping'); }, beat);
  open();
  return {
    log, get room() { return room; }, get seat() { return seat; }, get known() { return known; }, get up() { return socket?.readyState === 1; },
    /// Gives my next order.
    push(order, mark) { const n = log.length; log.push([order, mark]); send({ t: 'order', n, order, mark }); },
    sit: (host) => send({ t: 'sit', token, host }), shout: (i) => send({ t: 'shout', i }), drop: lost, close: () => stop(),
  };
}
