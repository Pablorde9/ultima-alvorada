// Everything drawn flat over the 3D view: health, danger and floating numbers.
import * as THREE from 'three';

export function createHud(world, units, canvas) {
  const c = canvas.getContext('2d'), at = new THREE.Vector3();
  let floats = [], speech = null;
  const hud = { threats: new Map(), isUndead: () => false, isFoe: () => false, colorOf: () => null, isBuilding: () => false, isKing: () => false, halls: [], ready: new Set(), selected: -1, quiet: false, stamp: 0 };
  const text = (s, x, y, size, color) => { c.font = `800 ${size}px Alegreya,"Noto Sans",sans-serif`; c.lineWidth = 4; c.strokeStyle = 'rgba(20,12,18,.85)'; c.strokeText(s, x, y); c.fillStyle = color; c.fillText(s, x, y); };
  const bar = (x, y, w, h, part, risk, color) => {
    c.fillStyle = 'rgba(20,14,20,.85)'; c.fillRect(x - w / 2 - 2, y - 2, w + 4, h + 4);
    c.fillStyle = color; c.fillRect(x - w / 2, y, w * part, h);
    if (risk) { const r = Math.min(part, risk); c.fillStyle = '#ff5136'; c.fillRect(x - w / 2 + w * (part - r), y, w * r, h); }
  };
  const over = (p, lift) => world.toScreen(at.copy(p).setY(p.y + lift));
  // A plain red plate, bone coloured edge; losses of the dead are shown in green.
  const badge = (label, x, y, ours = false) => {
    c.font = '800 15px Alegreya,"Noto Sans",sans-serif';
    const w = c.measureText(label).width + 14;
    c.fillStyle = ours ? '#2f5a26' : '#a3262a'; c.strokeStyle = '#efe8d6'; c.lineWidth = 1.5; c.beginPath(); c.rect(Math.round(x - w / 2), Math.round(y - 10), Math.round(w), 19); c.fill(); c.stroke();
    c.fillStyle = '#fff'; c.fillText(label, x, y);
  };
  const arrow = (a, b, phase) => {
    const [x0, y0] = over(a, .6), [x1, y1] = over(b, .7), mx = (x0 + x1) / 2, my = Math.min(y0, y1) - 26 - Math.hypot(x1 - x0, y1 - y0) * .12;
    // A solid sweep that swells towards the victim, with a barbed head and a glint running along it.
    const dx = x1 - mx, dy = y1 - my, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, ex = x1 - ux * 9, ey = y1 - uy * 9;
    c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx - uy * 2, my + ux * 2, ex - uy * 2.8, ey + ux * 2.8); c.lineTo(ex + uy * 2.8, ey - ux * 2.8); c.quadraticCurveTo(mx + uy * 2, my - ux * 2, x0, y0);
    c.fillStyle = 'rgba(214,48,42,.85)'; c.fill();
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(ex - ux * 4 - uy * 8, ey - uy * 4 + ux * 8); c.lineTo(ex, ey); c.lineTo(ex - ux * 4 + uy * 8, ey - uy * 4 - ux * 8); c.closePath(); c.fill();
    const t = phase * .7 % 1, k = 1 - t; c.fillStyle = '#ffd9cf'; c.beginPath(); c.arc(k * k * x0 + 2 * k * t * mx + t * t * x1, k * k * y0 + 2 * k * t * my + t * t * y1, 2.6, 0, 7); c.fill();
  };
  let width = 0, height = 0, since = 0, was = '', skipped = 0;
  world.onFrame.push((step, time) => {
    // Drawn again only when the view, a figure or a label moved; the arrows' glint makes do with 12 times a second.
    skipped += step; since += step;
    const lively = world.moved || units.moving || floats.length || speech || hud.sign, state = `${hud.quiet} ${innerWidth} ${innerHeight} ${hud.stamp}`;
    if (!lively && state === was && (since < .08 || !hud.threats.size) && since < 1) return;
    const dt = skipped; skipped = since = 0; was = state;
    const ratio = Math.min(devicePixelRatio, 2);
    if (width !== innerWidth || height !== innerHeight) { width = innerWidth; height = innerHeight; canvas.width = width * ratio; canvas.height = height * ratio; }
    c.setTransform(ratio, 0, 0, ratio, 0, 0); c.clearRect(0, 0, width, height);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    if (hud.quiet) return;
    for (const [id, t] of hud.threats) { const to = id > 0 ? (units.get(id)?.hidden ? null : units.get(id)?.root.position) : world.place(-id).clone(); if (to) for (const from of t.from) { const z = units.get(from); if (z && !z.hidden && hud.isUndead(z.kind)) arrow(z.root.position, to, time); } }
    // A hall's danger is filed under its cell, below zero.
    for (const hall of hud.halls) {
      const t = hud.threats.get(-hall.cell), [x, y] = over(world.place(hall.cell), 3);
      if (x < -80 || y < -80 || x > width + 80 || y > height + 80) continue;
      bar(x, y, 74, 8, hall.hp / hall.max, t ? t.damage / hall.max : 0, hall.color ?? '#f2b84b');
      if (t) badge(`−${t.damage}`, x, y - 18, hall.foe);
    }
    if (hud.relic) { const [x, y] = over(hud.relic.at, 2.5); if (x > -80 && y > -20 && x < width + 80 && y < height + 20) text(hud.relic.name, x, y, 15, '#ffdf7e'); }
    // A warning over each place that the event of the battle will strike.
    for (const p of hud.omens ?? []) { const [x, y] = over(p, 1.5); if (x < -20 || y < -20 || x > width + 20 || y > height + 20) continue; c.beginPath(); c.moveTo(x, y - 11); c.lineTo(x + 12, y + 10); c.lineTo(x - 12, y + 10); c.closePath(); c.lineJoin = 'round'; c.lineWidth = 5; c.strokeStyle = '#17110a'; c.stroke(); c.fillStyle = '#ffc02e'; c.fill(); c.font = '800 15px Alegreya,"Noto Sans",sans-serif'; c.fillStyle = '#17110a'; c.fillText('!', x, y + 3); }
    for (const { at, name, color } of hud.prices ?? []) { const [x, y] = over(at, 1.7); if (x > -80 && y > -20 && x < width + 80 && y < height + 20) text(name, x, y, 15, color); }
    if (hud.camp) { const [x, y] = over(hud.camp, 2.1); if (x > -80 && y > -20 && x < width + 80 && y < height + 20) text('Pedem socorro', x, y, 15, '#ffc58a'); }
    for (const u of units.all.values()) {
      if (u.hidden) continue;
      const [x, y] = over(u.root.position, (1.1 + u.tall) * u.size), t = hud.threats.get(u.id);
      if (x < -50 || y < -50 || x > width + 50 || y > height + 50) continue;
      const undead = hud.isUndead(u.kind), solid = hud.isBuilding(u.kind);
      if (!solid || t || u.hp < u.maxHp) bar(x, y, hud.isKing(u.kind) ? 90 : 36, hud.isKing(u.kind) ? 9 : 5, u.hp / u.maxHp, t ? t.damage / u.maxHp : 0, undead ? '#a86bd1' : hud.colorOf(u) ?? (solid ? '#c9bfae' : '#6fd36a'));
      if (t) badge(t.dies ? `−${t.damage} ${solid ? 'cai' : 'morre'}` : `−${t.damage}`, x, y - 16, hud.isFoe(u));
      if (hud.ready.has(u.id)) { c.fillStyle = '#ffe58a'; c.strokeStyle = '#3a2a10'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y - 15); c.lineTo(x + 6, y - 10); c.lineTo(x, y - 4); c.lineTo(x - 6, y - 10); c.closePath(); if (!t) { c.fill(); c.stroke(); } }
      if (u.carry) { c.fillStyle = u.wood ? '#b9793f' : '#ffc23d'; c.strokeStyle = '#3f2608'; c.lineWidth = 1.5; c.beginPath(); c.arc(x + 28, y + 2.5, 6, 0, 7); c.fill(); c.stroke(); }
      // Chevrons for rank, at the left end of the bar.
      for (let k = 0; k < u.rank; k++) { const a = x - 27, b = y + 5 - k * 5.5; c.beginPath(); c.moveTo(a - 6, b + 2); c.lineTo(a, b - 3); c.lineTo(a + 6, b + 2); c.lineWidth = 5; c.strokeStyle = '#141b22'; c.stroke(); c.lineWidth = 2.6; c.strokeStyle = '#ffd75e'; c.stroke(); }
      if (u.guarded) { const a = x + 28, b = y + 2; c.beginPath(); c.moveTo(a - 7, b - 7); c.lineTo(a + 7, b - 7); c.lineTo(a + 7, b + 2); c.quadraticCurveTo(a + 5, b + 8, a, b + 10); c.quadraticCurveTo(a - 5, b + 8, a - 7, b + 2); c.closePath(); c.fillStyle = '#c2272d'; c.strokeStyle = '#ffe2a0'; c.lineWidth = 1.8; c.fill(); c.stroke(); c.fillStyle = '#ffd75e'; c.beginPath(); c.arc(a, b, 2.4, 0, 7); c.fill(); }
      if (u.blessed) { const a = x + 28, b = y + 2; c.beginPath(); c.moveTo(a - 6, b + 11); c.lineTo(a - 6, b - 9); c.lineTo(a + 9, b - 4.5); c.lineTo(a - 6, b + 1); c.closePath(); c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = '#17222b'; c.stroke(); c.fillStyle = '#fffaf0'; c.fill(); c.lineWidth = 1.8; c.strokeStyle = '#e2b23c'; c.stroke(); }
      if (u.furious) { const a = x + 28, b = y + 1; c.beginPath(); c.moveTo(a, b - 11); c.quadraticCurveTo(a + 8, b - 3, a + 6, b + 4); c.quadraticCurveTo(a + 4, b + 9, a, b + 9); c.quadraticCurveTo(a - 5, b + 9, a - 6, b + 3); c.quadraticCurveTo(a - 6, b - 1, a - 3, b - 3); c.quadraticCurveTo(a - 1, b - 5, a, b - 11); c.closePath(); c.lineWidth = 3; c.strokeStyle = '#3a0f0a'; c.stroke(); c.fillStyle = '#ff5a2e'; c.fill(); c.fillStyle = '#ffd05a'; c.beginPath(); c.arc(a, b + 4, 2.6, 0, 7); c.fill(); }
      // A gem for whoever carries the relic.
      if (u.id === hud.bearer) { const a = x + 29, b = y - 13; c.beginPath(); for (const [i, j] of [[-5, -7], [5, -7], [9, -2], [0, 9], [-9, -2]]) c.lineTo(a + i, b + j); c.closePath(); c.lineJoin = 'round'; c.lineWidth = 4; c.strokeStyle = '#17222b'; c.stroke(); c.fillStyle = '#ffd34f'; c.fill(); c.beginPath(); c.moveTo(a - 8, b - 2); c.lineTo(a + 8, b - 2); c.lineWidth = 1.4; c.strokeStyle = '#8a5c12'; c.stroke(); }
      if (u.lured && !u.stunned) text(u.lured > 1 ? 'perseguindo' : 'espalhado', x, y + 15, 12, '#a9d4ff');
      if (u.stunned) text('atordoado', x, y + 15, 12, '#fff2a8');
    }
    // The tutorial's arrow, above the cell it talks about.
    if (hud.sign) {
      let [x, y] = over(hud.sign, 2.1); y += Math.sin(performance.now() / 180) * 5 - 6;
      c.beginPath(); for (const [a, b] of [[0, 0], [17, -18], [7, -18], [7, -38], [-7, -38], [-7, -18], [-17, -18]]) c.lineTo(x + a, y + b);
      c.closePath(); c.lineJoin = 'round'; c.lineWidth = 6; c.strokeStyle = '#17110a'; c.stroke(); c.fillStyle = '#ffc02e'; c.fill();
    }
    // What someone is saying, on a paper label with a tail.
    if (speech && (speech.t += dt) < speech.seconds && units.get(speech.u.id) === speech.u && !speech.u.hidden) {
      const u = speech.u, [ux, uy] = over(u.root.position, (.95 + u.tall) * u.size), k = Math.min(1, speech.t * 9, (speech.seconds - speech.t) * 5);
      c.font = '800 17px Alegreya,"Noto Sans",sans-serif'; const w = Math.round(c.measureText(speech.line).width + 22), h = 28;
      const x = Math.round(Math.max(8, Math.min(innerWidth - w - 8, ux - w * .3))), y = Math.round(Math.max(118, uy - 48) - h + (1 - k) * 6), tail = Math.max(x + 12, Math.min(x + w - 12, ux));
      c.globalAlpha = Math.max(0, k); c.beginPath(); for (const [a, b] of [[x, y], [x + w, y], [x + w, y + h], [tail + 7, y + h], [tail, y + h + 10], [tail - 7, y + h], [x, y + h]]) c.lineTo(a, b); c.closePath();
      const foe = hud.isUndead(u.kind); c.lineJoin = 'miter'; c.lineWidth = 4; c.strokeStyle = '#17110a'; c.stroke(); c.fillStyle = foe ? '#3b2850' : '#f0e8d4'; c.fill();
      c.fillStyle = foe ? '#e6d5f7' : '#2a1d10'; c.fillText(speech.line, x + w / 2, y + h / 2 + 1); c.globalAlpha = 1;
    } else speech = null;
    floats = floats.filter((f) => (f.t += dt) < 1.1);
    for (const f of floats) { const [x, y] = over(f.at, 1.6 + f.t * .9); c.globalAlpha = Math.min(1, (1.1 - f.t) * 3); text(f.text, x, y, 20, f.color); c.globalAlpha = 1; }
  });
  hud.say = (u, line) => { speech = { u, line, t: 0, seconds: 1.3 + line.length * .045 }; };
  hud.float = (p, s, color) => floats.push({ at: p.clone(), text: s, color, t: 0 });
  return hud;
}
