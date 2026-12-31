// Runs the match on screen: input goes to the rules in Blood, and what they answer gets played out.
import { loadRules, KIND, CHOICE, SIDE, NONE, MODE, GATE, isLeader, isBoss } from './rules.js';
import { BATTLES, POWERS } from './battles.js';
import { createSettings, PRESETS, SWITCHES } from './settings.js';
import { createWorld, T } from './world.js';
import { createUnits, rankOf, TEAM } from './units.js';
import { createLesson } from './lesson.js';
import { linesOf, voiceOf } from './voice.js';
import { createHud } from './hud.js';
import { takePortraits } from './portraits.js';
import { createSound } from './sound.js';
import { createPeople } from './people.js';
import { createLife } from './life.js';
import { createRelic } from './relic.js';
import { createOmens } from './omens.js';
import { createRoads } from './roads.js';
import { book, codeOf, createLink, createRoom, markOf, newToken } from './online.js';

const $ = (id) => document.getElementById(id);
const SAVE = 'ultima-alvorada-3';
const KEYS = '1234567890';
const PHASES = ['Manhã', 'Meio-dia', 'Tarde', 'Entardecer', 'Noite', 'Madrugada'];
const GUIDED = 'ultima-alvorada-guia', PHASE_ICONS = ['sunrise', 'sun', 'sunlow', 'sunset', 'moon', 'late'], RANKS = ['', 'veterano', 'de elite'], TAUGHT = 'ultima-alvorada-tutorial';
const HOURS = [0, 0, .1, .4, 1, 1];
const SHOUTS = { [MODE.COOP]: ['Ajuda aqui!', 'Boa!', 'Vou atacar!', 'Cuidado!', 'Me espera!', 'Obrigado!'], [MODE.DUEL]: ['Boa!', 'Belo golpe!', 'Vem me pegar!', 'O Portal é meu!', 'Isso não vale!', 'Boa partida!'] };
const TILE = [null, ['Campo', 'Custo de movimento 1'], ['Floresta', 'Custo de movimento 2. Quem está aqui sofre 1 a menos de dano.'], ['Terra alta', 'Subir gasta o turno inteiro e exige começar ao lado. Daqui se causa 1 a mais de dano e se enxerga mais longe.'],
  ['Montanha', 'Intransponível'], ['Rio', 'Só dá para cruzar pelas pontes'], ['Ponte', 'Custo de movimento 1'], ['Mina de ouro', ''], ['Sede', 'Se ela cair, tudo acaba. Unidades ao lado recuperam 2 de vida por turno.']];
const PAINT = { [CHOICE.MOVE]: '#2f8fff', [CHOICE.ATTACK]: '#ff2a12', [CHOICE.MINE]: '#ffb400', [CHOICE.DELIVER]: '#ffb400', [CHOICE.HEAL]: '#35e08c' };
const STORY = 'As grandes batalhas da história, na noite em que os mortos se levantaram. Resista por 5 dias e 5 noites.';
// Picture, heading and text of each help entry; a picture is [table, index] in the portraits.
const HELP = (info) => [
  [['tiles', T.BASE], 'O mapa', 'Ande com as setas do teclado ou arraste com o mouse. A roda aproxima, e o botão direito gira. Tab passa para o próximo que pode agir.'],
  [['units', KIND.WORKER], 'Trabalhadores', 'Colhem sozinhos. Clique em um e depois em uma mina ou floresta para escolher onde ele trabalha. Quando o ouro acaba, eles vão buscar madeira.'],
  [['tiles', T.MINE], 'Estradas', 'As minas perto da sede acabam cedo, e as distantes têm mais ouro. Uma estrada leva até elas na metade do tempo, e uma torre ao lado protege quem passa.'],
  [['units', info.people[1]], 'Combate', 'Não há sorte. As setas vermelhas mostram quem será atacado, e com quanto dano, se você encerrar o turno agora.'],
  [['tiles', T.HILL], 'Terra alta', 'Subir gasta o turno inteiro, para você e para eles. De cima se causa mais dano e se enxerga mais longe.'],
  [['units', KIND.TORCH], 'Névoa', 'Esconde os mortos. Torres, tochas e terras altas mostram mais longe. À noite se vê menos, e eles correm mais.'],
  [['relic', 0], info.relic.name, `${info.relic.what}. Fica escondida até um dos seus enxergar. Um soldado pega ao parar em cima; trabalhadores não. Se quem carrega cair, ela fica no chão.`],
  [['units', KIND.ARCHER], 'Avisos', 'No terceiro ou no quarto dia algo acontece no campo, com aviso um dia antes. Sobreviventes também pedem socorro: chegue ao lado deles antes de anoitecer, e dois soldados se juntam a você.'],
  [['units', info.leader], info.names[info.leader], `${info.gift} Tem três poderes. Se cair, volta para a sede ao amanhecer.`],
  [['units', info.foe], info.bossName, 'Chega ao entardecer do quinto dia. O sol só nasce quando ele cair.'],
];

function fail(e) { console.error(e); $('error').textContent = `Algo deu errado: ${e.message}. Recarregue a página para continuar.`; $('error').hidden = false; }

// What each kind sounds like when it attacks from afar, and when its blow lands.
const GAIT = { [KIND.WORKER]: 'tools', [KIND.SWORD]: 'plate', [KIND.JOAN]: 'plate', [KIND.PHALANX]: 'plate', [KIND.COMPANION]: 'hoof', [KIND.ALEXANDER]: 'hoof', [KIND.DARIUS]: 'hoof', [KIND.VERCINGETORIX]: 'hoof', [KIND.RIDER]: 'hoof', [KIND.LANCER]: 'hoof', [KIND.GENGHIS]: 'hoof', [KIND.JIUJIN]: 'hoof', [KIND.WARRIOR]: 'soft', [KIND.CHARIOT]: 'hoof', [KIND.BOUDICA]: 'hoof', [KIND.FACILIS]: 'giant', [KIND.LEGIONARY]: 'plate', [KIND.CAESAR]: 'plate', [KIND.BALLISTA]: 'tools', [KIND.ELEPHANT]: 'giant', [KIND.ARCHER]: 'soft', [KIND.HEALER]: 'staff', [KIND.KNIGHT]: 'hoof', [KIND.RUNNER]: 'patter', [KIND.BRUTE]: 'giant', [KIND.GLASDALE]: 'giant' };
const GROUND = { [T.FOREST]: 'leaves', [T.HILL]: 'rock', [T.MINE]: 'rock', [T.BRIDGE]: 'wood' };
const SHOT = { [KIND.RIDER]: 'bow', [KIND.BALLISTA]: 'ballista', [KIND.ARCHER]: 'bow', [KIND.TOWER]: 'bow', [KIND.SPITTER]: 'bow' };
const BLOW = { [KIND.RIDER]: 'arrow', [KIND.BALLISTA]: 'arrow', [KIND.ARCHER]: 'arrow', [KIND.TOWER]: 'arrow', [KIND.SPITTER]: 'arrow' };

async function start() {
  const sound = createSound();
  const rules = await loadRules();
  const world = createWorld(rules, $('view'));
  const units = createUnits(world, rules.stats);
  const hud = createHud(world, units, $('marks'));
  const relic = createRelic(world, units), omens = createOmens(world, rules.count), roads = createRoads(world, rules.cols, rules.count);
  /// Mines and forests that can get a road, with its price in wood, while the player picks one; and the way it would go.
  let paving = null, way = null;
  const ROAD_WOOD = 2;
  const layRoads = () => { const known = roads.sync(game.roads, game.map.tiles, game.mode === MODE.DUEL ? [game.camps[viewer].base] : [game.base], game.mode === MODE.DUEL ? seen : null); return known; };
  /// What the event of the battle is doing; see `omens` in rules.js.
  let fate = { cells: [], stage: 0, day: 0 };
  const signs = () => { fate = rules.omens(); omens.sync(fate, game); hud.omens = battle === 3 || fate.stage === 1 ? omens.marked(fate.cells) : []; hud.camp = game.stranded >= 0 ? world.place(game.stranded).clone() : null; };
  const people = createPeople(), life = createLife(world, rules.base, rules.count); let far = null;
  /// Whose eyes the screen shows; when two share the computer this follows the turn.
  let viewer = 0;
  /// The match with someone in another place, or null: { code, link, seat, applied, here }.
  let net = null;
  /// The other player has the turn: look, but give no orders.
  const waiting = () => !!net && game.now !== viewer;
  /// Soldiers and workers have names; the commander is known by everyone.
  const rankName = (kind, rank, host = game.host) => (rank === 1 && (kind === KIND.JOAN || kind === KIND.BOUDICA || kind === KIND.BALLISTA || kind === KIND.HEALER && host !== 1 && host !== 2) ? 'veterana' : RANKS[rank]);
  const isPerson = (u) => rules.stats[u.kind].side === SIDE.PEOPLE && !isLeader(u.kind);
  const BEARDED = new Set([KIND.SWORD, KIND.ARCHER, KIND.CHARIOT, KIND.PHALANX, KIND.COMPANION, KIND.LEGIONARY, KIND.RIDER, KIND.LANCER]);
  units.looks = (u) => { if (!isPerson(u)) return null; const n = (u.id * 37 + 11) % 60; return { size: .94 + (n % 7) * .02, beard: BEARDED.has(u.kind) && n % 5 < 4 ? n % 5 : -1, scarf: n % 3 === 0 ? n % 4 : -1 }; };
  world.onFilm = (on) => document.body.classList.toggle('film', on);
  const side = (kind) => rules.stats[kind].side, isUndead = (kind) => side(kind) === SIDE.UNDEAD;
  /// Whoever fights against the one looking: the dead, and in a duel the other player's.
  const isFoe = (u) => isUndead(u.kind) || game.mode === MODE.DUEL && u.owner !== viewer, mine = (u) => !isUndead(u.kind) && u.owner === viewer;
  const PLAYER = ['Jogador 1', 'Jogador 2'], playerName = (i) => `${net ? (i === viewer ? 'Você' : game.mode === MODE.DUEL ? 'Rival' : 'Aliado') : PLAYER[i]}, ${BATTLES[game.camps[i].host].title}`;
  /// The words of a unit's own army; the dead speak for the land they rose from.
  const wordsOf = (u) => BATTLES[u.host] ?? info;
  hud.isFoe = isFoe; hud.colorOf = (u) => (game.mode && !isUndead(u.kind) ? TEAM[u.owner] : null);
  hud.isUndead = isUndead; hud.isKing = isBoss; hud.isBuilding = (kind) => side(kind) === SIDE.BUILDING;
  /// Why a power cannot be used now, by its code; the rest just lack someone near.
  const IDLE = { 5: 'Nenhum morto cercado por dois dos seus', 6: 'Precisa de um soldado por perto e de mortos a até 8 casas', 7: 'Nada para consertar nem alvo ao alcance das máquinas', 8: 'Exército cheio, ou sem espaço ao lado dele', 9: 'Nenhum morto a até 4 casas', 10: 'Nenhum arqueiro por perto tem alvo', 11: 'Nenhum cavaleiro por perto já se moveu', 12: 'Precisa de um dos seus por perto e de inimigos a até 8 casas', 13: 'Guardado para quando ela precisar', 14: 'Precisa de um dos seus por perto e de inimigos a até 8 casas', 15: 'Nenhum inimigo na floresta, nem construção inimiga, a até 4 casas' };
  let battle = 0, info = BATTLES[0], camp = BATTLES[0], pictures;
  const icon = (name) => `<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;
  // The part of the price that cannot be paid is shown in red.
  const price = (gold, wood) => `${gold ? `${icon('gold')}<b class="${game && game.gold < gold ? 'short' : ''}">${gold}</b>` : ''}${wood ? `${icon('wood')}<b class="${game && game.wood < wood ? 'short' : ''}">${wood}</b>` : ''}`;
  const tile = (sign, name, hotkey) => { const b = document.createElement('button'); b.className = 'tile'; b.setAttribute('aria-label', name); b.innerHTML = `${icon(sign)}<kbd aria-hidden="true">${hotkey}</kbd>`; return b; };
  const lacks = (gold, wood) => [game.gold < gold && `${gold - game.gold} de ouro`, game.wood < wood && `${wood - game.wood} de madeira`].filter(Boolean).map((x, i) => (i ? x : `Falta ${x}`)).join(' e ');
  function recipe(k) {
    const t = rules.stats[k], numbers = [`Vida ${t.hp}`, t.damage && `dano ${t.damage + game.level - 1}`, t.range > 1 && `alcance ${t.range}`, t.move && `movimento ${t.move}`].filter(Boolean).join(', ');
    const why = k === KIND.BARRACKS && game.barracks ? `Já existe um ${camp.barracks}` : k === KIND.HOUSE && houses() >= 4 ? 'Limite de 4' : t.barracks && !game.barracks ? `Precisa de um ${camp.barracks}` : t.side === SIDE.PEOPLE && game.army >= game.armyMax ? `Exército cheio. Construa uma ${camp.names[KIND.HOUSE].toLowerCase()}` : lacks(t.cost, t.wood);
    return [camp.names[k], `${numbers}.\n${camp.about[k]}.`, why, price(t.cost, t.wood)];
  }
  // One tooltip for every button; disabled buttons explain what is missing.
  function tip(button, content) {
    const show = () => {
      if (!game) return;
      const [name, text, why, cost] = content(), box = $('tip'), at = button.getBoundingClientRect();
      box.innerHTML = `<b>${name}</b>${cost ? `<div class="price">${cost}</div>` : ''}${text.split('\n').map((l) => `<p>${l}</p>`).join('')}${why ? `<p class="why">${why}</p>` : ''}`; box.hidden = false;
      box.style.left = `${Math.max(8, Math.min(innerWidth - 278, at.left + at.width / 2 - 135))}px`;
    };
    button.addEventListener('pointerenter', show); button.addEventListener('focus', () => { if (button.matches(':focus-visible')) show(); });
    for (const e of ['pointerleave', 'blur', 'click']) button.addEventListener(e, () => { $('tip').hidden = true; });
  }
  // The order buttons are made again for each battle, since each has its own people and powers.
  let better, track, menu = [];
  /// The least wood that any new road would take, or 0.
  const cheapest = () => { const all = rules.roads().filter(Boolean); return all.length ? Math.min(...all) : 0; };
  const powerCode = (i) => camp.powers[i];
  function makeOrders() {
    menu = [...camp.people, ...camp.buildings]; $('people').replaceChildren(); $('buildings').replaceChildren(); $('powers').replaceChildren();
    menu.forEach((k, i) => { const b = tile(`u${k}`, camp.names[k], KEYS[i]); b.classList.add('hire'); b.dataset.kind = k; b.onclick = () => { b.blur(); hire(k); }; $(i < camp.people.length ? 'people' : 'buildings').append(b); tip(b, () => recipe(k)); });
    track = tile('road', 'Estrada', 'R'); $('buildings').append(track); track.onclick = () => { track.blur(); plan(); };
    tip(track, () => ['Estrada', 'Liga a sede a uma mina ou floresta.\nOs seus andam o dobro nela e sobem as terras altas sem parar. Os mortos não ganham nada.', cheapest() ? lacks(0, cheapest()) : 'Nada mais para ligar', `${price(0, ROAD_WOOD)} por casa`]);
    better = tile('better', 'Melhorar a sede', 'U'); $('buildings').append(better); better.onclick = () => { better.blur(); improve(); };
    tip(better, () => ['Melhorar a sede', '15 a mais de resistência e 1 a mais de dano para todos.', !game.price ? 'Nível máximo' : lacks(game.price, game.price), game.price ? price(game.price, game.price) : '']);
    camp.powers.forEach((code, i) => {
      const [name, what] = POWERS[code], b = document.createElement('button'); b.className = 'order'; b.setAttribute('aria-label', name); b.innerHTML = `${icon(`p${code}`)}<em hidden></em>`; b.onclick = () => { b.blur(); power(i); }; $('powers').append(b);
      tip(b, () => [`${name} (${'QWE'[i]})`, `${what}. ${code === 13 ? 'Acontece sozinho' : `Usa a ação ${camp.her ? 'dela' : 'dele'}`}.`, game.wait[i] > 30 ? 'Já aconteceu nesta partida' : game.wait[i] ? `Pronto em ${game.wait[i]} ${game.wait[i] === 1 ? 'turno' : 'turnos'}` : game.ready[i] ? '' : game.units.some((u) => isLeader(u.kind) && mine(u) && u.acted) && code !== 13 ? `${camp.her ? 'Ela' : 'Ele'} já agiu neste turno` : IDLE[code] ?? 'Ninguém ao alcance']);
    });
  }
  const albums = new Map();
  const album = (id) => { if (!albums.has(id)) albums.set(id, takePortraits(rules.stats, id)); return albums.get(id); };
  /// Names, faces and scenery of a battle.
  function setBattle(id) { battle = id; info = BATTLES[id]; pictures = album(id); $('boss').firstElementChild.textContent = info.bossName; }
  /// The orders of whoever is looking, and help with their people's names.
  let armed = -1;
  function setCamp(host) {
    if (armed === host * 10 + battle) return;
    armed = host * 10 + battle; camp = BATTLES[host]; makeOrders();
    $('help').innerHTML = HELP({ ...camp, relic: info.relic, foe: info.foe, bossName: info.bossName }).map(([[table, i], name, text]) => `<div><img src="${(isBoss(i) && table === 'units' ? pictures : table === 'units' ? album(host) : pictures)[table][i]}" alt=""><p><b>${name}.</b> ${text}</p></div>`).join('');
  }
  tip($('auto'), () => ['Trabalho automático (A)', 'Ligado, ele colhe e entrega sozinho todos os turnos.', '']);

  const ranged = (k) => rules.stats[k].range > 1 && k !== KIND.PHALANX;
  let seen = null;
  const shown = (u) => !isFoe(u) || !!seen[u.cell];
  let game, selected = -1, options = null, aim = null, hiring = -1, spots = null, hovered = -1, busy = true, hp = [0, 0];
  /// Which player's hall stands on a cell; a shared one is everybody's.
  const hallOf = (cell) => (game.mode === MODE.DUEL && cell === game.camps[1].base ? 1 : 0), ownHall = () => (game.mode === MODE.DUEL ? viewer : 0);
  const readGame = () => { game = rules.game(viewer); return game; };
  const phase = (turn) => (turn - 1) % 6;
  const houses = () => game.units.filter((u) => u.kind === KIND.HOUSE && mine(u)).length;
  const unitAt = (cell) => game.units.find((u) => u.cell === cell && shown(u));
  const canAct = (u) => side(u.kind) === SIDE.PEOPLE && mine(u) && !(u.stunned && u.acted) && (!u.acted || u.ride) && !(u.kind === KIND.WORKER && u.order !== NONE);
  const useful = (u) => { if (!canAct(u)) return false; return !u.moved || rules.options(u.id).choice.some((c) => c > CHOICE.MOVE); };

  // --- Showing the state ---
  /// Plays a sound from where it happens on screen.
  const side3 = (at) => (world.toScreen(at)[0] / innerWidth * 2 - 1) * .7;
  /// A character speaks: `occasion` picks from LINES, never the same line twice running. Grunts are not written out.
  let lastLine = '', lastTalk = performance.now(), poked = { id: -1, n: 0, t: 0 };
  function say(u, occasion, how = {}) {
    if (skipping) return;
    const lines = u && !u.hidden && linesOf(u.kind, u.host)?.[occasion]; if (!lines) return;
    const line = how.pick !== undefined ? lines[how.pick] : lines.filter((x) => x !== lastLine || lines.length === 1)[Math.floor(Math.random() * (lines.length - (lines.length > 1 && lines.includes(lastLine) ? 1 : 0)))];
    if (!line || !sound.say(voiceOf(u.kind, u.host), line, side3(u.root.position), how)) return;
    if (how.grunt) return;
    lastLine = line; lastTalk = performance.now(); if (!how.wordless) hud.say(u, line);
  }
  const hear = (name, at) => skipping || sound.play(name, at ? side3(at) : 0);
  function score() {
    const night = phase(game.turn) > 3;
    sound.setDark(night); sound.music(game.status !== 'playing' ? null : game.units.some((u) => isBoss(u.kind)) ? 'boss' : night ? 'night' : 'day');
  }
  function refresh() {
    readGame(); seen = rules.seen(viewer); world.setSeen(seen);
    hp = game.camps.map((c) => c.hall);
    units.sync(game.units); relic.dress(battle); relic.sync(game); for (const u of units.all.values()) u.hidden = !shown(u); world.setTiles(game.map.tiles); signs(); game.camps.forEach((c, i) => world.setHall(c.level, i)); if (game.mode === MODE.DUEL) world.setGate(game.holder < 2 ? TEAM[game.holder] : '#8a5cff'); world.setGold(game.map.gold); world.setOccupied(new Set([...layRoads(), ...game.units.filter(shown).map((u) => u.cell)]));
    const standing = game.units.filter(shown).map((u) => world.place(u.cell).clone()), foes = game.units.filter((u) => isFoe(u) && shown(u));
    for (const [l, c] of [[life, game.camps[0]], ...(game.mode === MODE.DUEL && far ? [[far, game.camps[1]]] : [])]) { const at = world.place(c.base).clone(); l.grow(c.level); l.look(standing, foes.some((u) => world.place(u.cell).distanceTo(at) < 7.5), phase(game.turn) > 3); }
    if (!game.units.some((u) => u.id === selected && shown(u))) selected = -1;
    hud.threats = new Map();
    for (const e of rules.forecast()) {
      if (e.type === 'die' && hud.threats.has(e.unit)) hud.threats.get(e.unit).dies = true;
      if (e.type !== 'strike' && e.type !== 'hall') continue;
      const id = e.type === 'hall' ? -e.other : e.other, t = hud.threats.get(id) ?? { damage: 0, from: [], dies: false };
      t.damage += e.amount; t.from.push(e.unit); hud.threats.set(id, t);
    }
    const idle = waiting() ? [] : game.units.filter(useful);
    hud.ready = new Set(idle.map((u) => u.id));
    $('end').querySelector('small').textContent = waiting() ? 'Aguarde' : idle.length ? `${idle.length} ${idle.length === 1 ? 'pode agir' : 'podem agir'}` : 'Todos prontos';
    $('end').firstElementChild.textContent = waiting() ? `Vez do ${game.mode === MODE.DUEL ? 'rival' : 'aliado'}` : 'Encerrar turno'; $('end').classList.toggle('done', !idle.length && !waiting());
    choose(selected); score();
  }
  /// The weather of a day is part of the map: it always rains on one of the middle days.
  function weather(now) {
    const day = Math.floor((game.turn - 1) / 6) + 1, p = phase(game.turn), wetDay = 2 + game.seed % 3;
    const kind = fate.stage === 2 && [0, 1, 4].includes(battle) && (battle || p < 4) ? ['rain', 'storm', , , 'leaves'][battle] : day === wetDay && p > 0 && p < 5 ? 'rain' : (game.seed + day) % 2 || day === wetDay ? info.wind : 'clear', changed = kind !== world.weather;
    world.setWeather(kind, now); sound.setRain(kind === 'rain' && settings.now.weather); world.setOmen(!!info.omen && game.turn >= 29 && game.status === 'playing', now); return changed && kind === 'rain';
  }
  /// Notices in the corner: what comes tomorrow or lasts today, and who waits for help. A click looks at the place.
  function news() {
    const list = [], { event } = info, first = fate.cells.findIndex((v) => v), left = 5 - phase(game.turn) - 1;
    if (fate.stage === 1 || fate.stage === 2 && (battle === 1 || battle === 2 || first >= 0)) list.push(['omen', `${fate.stage === 1 ? 'Amanhã' : 'Hoje'}: ${event.name}`, fate.stage === 1 ? event.soon : event.now, first]);
    if (game.stranded >= 0) list.push(['help', 'Pedem socorro', `Pare ao lado dos sobreviventes antes de anoitecer: ${left > 1 ? `faltam ${left} turnos` : 'este é o último turno'}. Dois soldados se juntam a você.`, game.stranded]);
    const key = JSON.stringify(list); if ($('news').dataset.key === key) return; $('news').dataset.key = key;
    $('news').replaceChildren(...list.map(([sign, name, text, cell]) => { const b = document.createElement('button'); b.className = sign; b.innerHTML = `${icon(sign)}<b>${name}</b><small>${text}${/[.!]$/.test(text) ? '' : '.'}</small>`; b.onclick = () => { b.blur(); hear('tap'); if (cell >= 0) world.focus(cell); }; return b; }));
  }
  function numbers() {
    news();
    if (game.relic >= 0 && !spotted[viewer]) { spotted[viewer] = true; if (!hud.quiet && !replaying) { const at = world.place(game.relic).clone(); hear('relic', at); units.pulse(at, '#ffd75e', 1.6); banner(`Relíquia encontrada: ${info.relic.name}\n${info.relic.what}`, 4.5); } }
    hud.bearer = game.bearer || -1; hud.relic = game.relic >= 0 ? { at: world.place(game.relic).clone(), name: info.relic.name } : null;
    hud.stamp++; hud.halls = (game.mode === MODE.DUEL ? game.camps : [game.camps[0]]).map((c, i) => ({ cell: c.base, hp: hp[i], max: c.hallMax, color: game.mode === MODE.DUEL ? TEAM[i] : null, foe: game.mode === MODE.DUEL && i !== viewer }));
    const hallHp = hp[ownHall()], duel = game.mode === MODE.DUEL;
    const p = phase(game.turn);
    $('day').textContent = `Dia ${Math.floor((game.turn - 1) / 6) + 1}/5 ${PHASES[p]}`;
    $('track').innerHTML = PHASE_ICONS.map((name, i) => `<svg class="${i > 3 ? 'dark ' : ''}${i === p ? 'now' : i < p ? 'past' : ''}"><use href="#i-${name}"/></svg>`).join('');
    const king = game.units.find((u) => isBoss(u.kind)), kingIn = duel ? 0 : game.kingTurn - game.turn;
    const size = (t) => { const n = rules.horde(t, game.easy), all = battle === 2 && !duel ? Math.floor(n * 12 / 10) : n; return duel ? 2 * n : game.mode === MODE.COOP ? Math.floor(all * 14 / 10) : all; }; let next = game.turn + 1; while (next <= 30 && !rules.horde(next, game.easy)) next++;
    $('next').textContent = king ? info.bossWaits : next > 30 && kingIn > 0 ? `${info.bossIn} ${kingIn} ${kingIn === 1 ? 'turno' : 'turnos'}` : next <= 30 ? `${size(next)} mortos em ${next - game.turn} ${next - game.turn === 1 ? 'turno' : 'turnos'}` : `Amanhece em ${31 - game.turn} ${game.turn === 30 ? 'turno' : 'turnos'}`;
    $('boss').hidden = !king && !duel; $('gate').hidden = !duel;
    if (duel) {
      const c = game.camps[1 - viewer]; $('boss').firstElementChild.textContent = `Base de ${BATTLES[c.host].title}`; meter($('boss').children[1], hp[1 - viewer], c.hallMax);
      $('gate').textContent = game.holder > 1 ? 'O Portal dos Mortos está livre' : game.holder === viewer ? 'O Portal é seu: os mortos marcham contra o rival' : 'O Portal é do rival: os mortos vêm até você'; $('gate').className = game.holder > 1 ? '' : game.holder === viewer ? 'ours' : 'theirs';
    }
    $('who').hidden = !game.mode; if (game.mode) { $('who').textContent = playerName(viewer); $('who').style.setProperty('--team', TEAM[viewer]); }
    if (king) meter($('boss').children[1], units.get(king.id)?.hp ?? king.hp, king.maxHp);
    if (game.now !== viewer) { game.army = game.units.filter((u) => mine(u) && side(u.kind) === SIDE.PEOPLE && !isLeader(u.kind)).length; game.armyMax = 8 + 4 * houses(); }
    $('gold').textContent = game.gold; $('wood').textContent = game.wood; $('hall').textContent = `${hallHp}/${game.hallMax}`;
    $('army').textContent = `${game.army}/${game.armyMax}`;
    for (const b of document.querySelectorAll('.hire')) { const k = +b.dataset.kind; b.disabled = busy || waiting() || !allowed(k); b.setAttribute('aria-pressed', hiring === k); }
    track.disabled = busy || waiting() || !cheapest() || game.wood < cheapest(); track.setAttribute('aria-pressed', !!paving);
    better.disabled = busy || waiting() || !game.price || game.gold < game.price || game.wood < game.price;
    $('end').disabled = busy || waiting(); wire();
    const chief = game.units.find((u) => u.id === selected && isLeader(u.kind) && mine(u));
    $('powers').hidden = !chief || busy || game.now !== viewer;
    [...$('powers').children].forEach((b, i) => { b.disabled = !game.ready[i]; b.classList.toggle('kept', powerCode(i) === 13 && !game.wait[i]); b.setAttribute('aria-pressed', !!aim && powerCode(i) === 4); b.lastElementChild.hidden = !game.wait[i] || game.wait[i] > 30; b.lastElementChild.textContent = game.wait[i]; });
  }
  function allowed(k) {
    const t = rules.stats[k];
    if (game.gold < t.cost || game.wood < t.wood || (t.barracks && !game.barracks)) return false;
    if (k === KIND.BARRACKS) return !game.barracks;
    if (k === KIND.HOUSE) return houses() < 4;
    return t.side === SIDE.BUILDING || game.army < game.armyMax;
  }
  function choose(id) {
    aim = null; selected = id; options = id >= 0 ? rules.options(id) : null;
    if (id >= 0) { hiring = -1; spots = null; paving = way = null; }
    paint();
  }
  function paint() {
    const list = [], me = game.units.find((u) => u.id === selected);
    if (aim) aim.forEach((ok, i) => { if (ok) list.push([i, '#ff2a12', .7 + .3]); });
    else if (me) {
      const foe = !mine(me);
      options.choice.forEach((c, i) => { if (c && c !== CHOICE.MINE) list.push([i, foe ? (c === CHOICE.ATTACK ? '#ff2a12' : '#8a3fd1') : PAINT[c]]); });
      if (me.kind === KIND.WORKER && !foe) game.map.gold.forEach((left, i) => { if (left && i !== me.order && options.choice[i] !== CHOICE.ATTACK) list.push(game.map.tiles[i] === T.MINE ? [i, PAINT[CHOICE.MINE]] : [i, '#d98a3a', .5]); });
      if (me.order !== NONE && !foe) list.push([me.order, '#fff6c8']);
      list.push([me.cell, '#fff0b0']);
    }
    hud.prices = []; hud.stamp++;
    if (paving) {
      paving.forEach((wood, i) => { if (!wood) return; const ore = game.map.tiles[i] === T.MINE; if (i !== hovered) list.push([i, wood > game.wood ? '#8d8d8d' : '#ffb400', ore ? 1 : .5]); if (ore || i === hovered) hud.prices.push({ at: world.place(i).clone(), name: `${wood} de madeira`, color: wood > game.wood ? '#ff9a86' : '#ffe2a8' }); });
      if (way) { const dear = paving[hovered] > game.wood; way.forEach((on, i) => { if (on) list.push([i, dear ? '#ff2a12' : '#4be37a']); }); list.push([hovered, dear ? '#ff2a12' : '#fff6c8']); }
    }
    if (spots) spots.forEach((ok, i) => { if (ok) list.push([i, '#4be37a']); });
    world.mark(busy ? [] : list); numbers(); describe(); hint(); lesson.update();
  }
  function hint() {
    const me = game.units.find((u) => u.id === selected);
    $('hint').textContent = busy ? '' : waiting() ? `Vez do ${game.mode === MODE.DUEL ? 'rival' : 'aliado'}. Enquanto isso, olhe o mapa e planeje.` : aim ? 'Escolha em quem carregar. Quanto mais longe, mais forte o golpe.' : paving ? (way ? `Estrada até aqui: ${paving[hovered]} de madeira${paving[hovered] > game.wood ? `, e você tem ${game.wood}` : ''}.` : 'Escolha a mina ou floresta que a estrada vai ligar à sede.') : hiring >= 0 ? (side(hiring) === SIDE.BUILDING ? `${camp.names[hiring]}: escolha uma casa verde, perto das suas unidades.` : 'Escolha uma casa verde. A unidade age a partir do próximo turno.')
      : !me ? (hud.ready.size ? 'Clique em uma unidade com losango amarelo para dar ordens.' : 'Encerre o turno quando estiver pronto.')
        : !mine(me) ? (isUndead(me.kind) ? 'Em roxo, até onde ele alcança neste turno.' : `É do ${playerName(me.owner)}. Em roxo, até onde alcança.`) : side(me.kind) === SIDE.BUILDING ? camp.about[me.kind] + '.'
          : me.kind === KIND.WORKER ? (me.order === NONE ? 'Parado. Clique em uma mina ou floresta para trabalhar nela.' : 'Trabalha sozinho. Clique em outra mina ou floresta para trocar, ou em uma casa azul para tirá-lo daqui.')
            : isLeader(me.kind) && !me.acted ? 'Azul move, vermelho ataca. Um poder usa a ação, mas dá para andar antes.' : me.acted ? (me.ride ? 'Já agiu, mas ainda pode cavalgar até uma casa azul.' : 'Esta unidade já agiu neste turno.') : me.kind === KIND.HEALER ? 'Azul move, verde cura.' : 'Azul move, vermelho ataca.';
  }
  function meter(box, now, max, kind = '') { box.className = `meter ${kind}`; box.firstElementChild.style.width = `${100 * now / max}%`; box.lastElementChild.textContent = `${now} / ${max}`; }
  /// The card shows what is under the pointer, else who is selected, else nothing: the map comes first.
  function describe() {
    const at = hovered >= 0 ? unitAt(hovered) : null, chosen = game.units.find((x) => x.id === selected);
    const u = at ?? (hovered < 0 || game.map.tiles[hovered] === T.VOID || chosen ? chosen : null), worker = chosen?.kind === KIND.WORKER && mine(chosen);
    $('auto').hidden = !worker || busy || waiting(); $('auto').setAttribute('aria-pressed', !!worker && chosen.order !== NONE); $('auto').setAttribute('aria-label', 'Trabalho automático');
    $('card').hidden = !u && (hovered < 0 || game.map.tiles[hovered] === T.VOID);
    if ($('card').hidden) return;
    let picture, name, text, job = '', quirk = '', numbers = [];
    if (u) {
      const s = rules.stats[u.kind], foe = isUndead(u.kind), words = wordsOf(u), edge = foe ? 0 : game.camps[u.owner].level - 1;
      picture = album(u.host).units[u.kind]; name = `${words.names[u.kind]} ${rankName(u.kind, rankOf(u), u.host)}`; meter($('life'), u.hp, u.maxHp, foe ? 'foe' : side(u.kind) === SIDE.BUILDING ? 'stone' : '');
      if (isPerson(u)) { const p = people.who(u); job = name; name = p.name; quirk = game.mode ? `${playerName(u.owner)}. ${p.quirk}` : p.quirk; if (p.kills) numbers.push(['skull', p.kills, 'Mortos derrotados']); }
      if (s.damage) numbers.push(['damage', s.damage + edge + rankOf(u), 'Dano']);
      if (s.move) numbers.push(['move', s.move + (foe && phase(game.turn) > 3 ? 2 : 0) + (u.id === game.bearer ? { 1: 3, 3: 2 }[battle] ?? 0 : 0), 'Movimento']);
      if (s.range > 1) numbers.push(['range', s.range, 'Alcance']);
      if (side(u.kind) === SIDE.PEOPLE && u.kind !== KIND.WORKER) numbers.push(['rank', u.xp >= 9 ? 'máx.' : `${u.xp}/${u.xp >= 4 ? 9 : 4}`, 'Experiência para a próxima patente']);
      if (u.carry) numbers.push([u.wood ? 'wood' : 'gold', u.carry, 'Carregando']);
      text = u.stunned ? isUndead(u.kind) ? 'Atordoado: perde o próximo turno.' : 'Atordoado: não pode andar no próximo turno.' : u.lured > 1 ? (isUndead(u.kind) ? 'Caiu na retirada fingida: vai perseguir Gêngis e esquecer o resto.' : 'Caiu na retirada fingida: sofre 2 a mais de dano no próximo turno.') : u.lured ? 'Espalhado depois da perseguição: sofre 2 a mais de dano neste turno.' : u.blessed ? 'Sob o estandarte: causa 1 a mais e sofre 1 a menos de dano até o próximo turno.' : u.furious ? 'Em fúria: causa 2 a mais e sofre 2 a mais de dano até o próximo turno.' : words.about[u.kind];
      if (u.id === game.bearer) text = `Carrega ${info.relic.the}. ${info.relic.what}.`;
    } else {
      const cell = hovered >= 0 && game.map.tiles[hovered] !== T.VOID ? hovered : game.base, t = game.map.tiles[cell];
      picture = pictures.tiles[t]; [name, text] = TILE[t]; const whose = game.camps[hallOf(cell)]; if (t === T.BASE) { name = BATTLES[whose.host].base; if (game.mode === MODE.DUEL) text = hallOf(cell) === viewer ? 'Se ela cair, você perde. Seus feridos ao lado recuperam 2 de vida por turno.' : 'Derrube-a para vencer o duelo.'; picture = album(whose.host).tiles[t]; }
      if (game.mode === MODE.DUEL && GATE.includes(cell)) { name = 'Portal dos Mortos'; text = 'Quem tiver gente aqui, sozinho, manda todos os mortos contra o outro, e eles não atacam os seus.'; }
      if (t === T.MINE) { const left = game.map.gold[cell]; text = left ? '' : 'Esgotada'; if (left) numbers.push(['gold', left, 'Ouro restante']); }
      if (game.roads[cell] && (game.mode !== MODE.DUEL || seen[cell])) { name = `${name} com estrada`; text = 'Os seus andam o dobro por aqui, e sobem sem parar. Só muralhas podem ficar em cima.'; }
      if (t === T.FOREST) numbers.push(['wood', game.map.gold[cell], 'Madeira restante']);
      if (t === T.BASE) { name += ` ${['I', 'II', 'III'][whose.level - 1]}`; meter($('life'), hp[hallOf(cell)], whose.hallMax, 'stone'); }
      if (!seen[cell] && t !== T.BASE) text = game.mode === MODE.DUEL ? 'Na névoa: pode haver mortos ou soldados do rival aqui.' : 'Na névoa: pode haver mortos aqui.';
      if (fate.cells[cell]) text = `${fate.stage === 1 ? 'Amanhã: ' : ''}${info.event.name}. ${fate.stage === 1 ? info.event.soon : info.event.now}.`; if (fate.cells[cell] && info.event.story) quirk = info.event.story;
      if (cell === game.stranded) { name = 'Sobreviventes'; picture = album(game.host).units[KIND.ARCHER]; numbers = []; quirk = ''; text = 'Sentinelas cercadas. Pare ao lado delas antes de anoitecer, e dois soldados se juntam a você. Se ninguém vier, uma delas se levanta com os mortos.'; }
      if (cell === game.relic) { name = info.relic.name; picture = pictures.relic[0]; text = `${info.relic.what}. Pare um soldado aqui para pegar.`; numbers = []; quirk = info.relic.story; }
      const here = cell === game.relic ? [] : people.fallen.filter((f) => f.cell === cell); if (here.length) quirk = here.slice(-3).map((f) => `Aqui descansa ${f.name}, ${(BATTLES[f.host] ?? info).names[f.kind].toLowerCase()}. Caiu ${f.night ? 'na noite' : 'no dia'} ${f.day}.`).join(' ');
    }
    $('life').hidden = !u && game.map.tiles[hovered] !== T.BASE; $('job').textContent = job; $('quirk').textContent = quirk;
    if ($('face').src !== picture) $('face').src = picture;
    $('face').className = u && isFoe(u) ? 'foe' : ''; $('name').textContent = name; $('about').textContent = text;
    $('stats').innerHTML = numbers.map(([i, n, label]) => `<li title="${label}">${icon(i)}<span class="sr">${label}</span>${n}</li>`).join('');
  }
  /// Whether each player was already told where the relic is.
  let spotted = [false, false];
  let bannerTimer = 0;
  function banner(s, seconds = 2) { const [first, ...rest] = s.split('\n'); $('banner').firstElementChild.textContent = first; $('banner').lastElementChild.textContent = rest.join(' '); $('banner').classList.add('on'); clearTimeout(bannerTimer); bannerTimer = setTimeout(() => $('banner').classList.remove('on'), seconds * 1000); }

  // --- People ---
  /// Whom the dead will kill if the turn ends now; 0 stands for the hall.
  function doomed() {
    const out = new Set(); let hall = 0;
    for (const e of rules.forecast()) { if (e.type === 'die') out.add(e.unit); if (e.type === 'hall' && hallOf(e.other) === ownHall()) hall += e.amount; }
    if (hall >= game.hall) out.add(0); return out;
  }
  let replaying = false, skipping = false, rescue = null, lastFilm = -9, mourned = -1;
  function graveOf(cell) {
    const tiles = game.map.tiles; if (tiles[cell] !== T.BRIDGE) return cell;
    const away = (i) => { const y = Math.floor(i / rules.cols) - Math.floor(cell / rules.cols), at = (n) => n % rules.cols + (Math.floor(n / rules.cols) & 1) / 2; return Math.hypot(at(i) - at(cell), y * .866); }; let least = 1e9, best = cell;
    for (let i = 0; i < rules.count; i++) if ([T.PLAIN, T.FOREST, T.HILL].includes(tiles[i])) { const d = away(i); if (d < least) { least = d; best = i; } }
    return best;
  }
  /// Someone falls: their grave stays where they stood, or on the bank if that was a bridge.
  function bury(t) {
    const cell = graveOf(t.cell);
    // Watched again by the other player, it is not a second death.
    const p = replaying || net ? people.who(t) : people.fall(t, cell, game.turn, t.rank); if (t.hidden) return;
    const at = t.root.position.clone(); hud.float(at.clone().setY(at.y + 1), `${p.name} caiu`, '#efe8d6');
    setTimeout(() => life.graves(people.fallen), 900);
    // The closest comrade calls the name, once a turn.
    if (mourned === game.turn) return;
    const friend = [...units.all.values()].filter((u) => u.id !== t.id && side(u.kind) === SIDE.PEOPLE && u.owner === t.owner && u.root.position.distanceTo(at) < 7).sort((a, b) => a.root.position.distanceTo(at) - b.root.position.distanceTo(at))[0];
    if (friend) { mourned = game.turn; setTimeout(() => { const cry = `${p.name.split(/,? /)[0]}!`; if (sound.say(voiceOf(friend.kind, friend.host), cry, side3(friend.root.position), { main: true })) { lastTalk = performance.now(); hud.say(friend, cry); } }, 500); }
  }
  function roll() {
    const list = (title, rows, none) => { const box = document.createElement('div'), h = document.createElement('h3'); h.textContent = title; box.append(h); for (const [a, b] of rows) { const p = document.createElement('p'), n = document.createElement('b'), s = document.createElement('small'); n.textContent = a; s.textContent = b; p.append(n, s); box.append(p); } if (!rows.length) { const p = document.createElement('p'); p.className = 'none'; p.textContent = none; box.append(p); } return box; };
    const kills = (n) => (n ? `, ${n} ${game.mode === MODE.DUEL ? (n === 1 ? 'inimigo derrotado' : 'inimigos derrotados') : n === 1 ? 'morto derrotado' : 'mortos derrotados'}` : ''), what = (k, r, host) => `${(BATTLES[host] ?? info).names[k]}${r ? ` ${rankName(k, r, host)}` : ''}`;
    const alive = game.units.filter(isPerson).map((u) => ({ u, p: people.who(u) })).sort((a, b) => b.p.kills - a.p.kills);
    return [list(`Viram o sol (${alive.length})`.replace('Viram o sol', game.status === 'won' && game.mode !== MODE.DUEL ? 'Viram o sol nascer' : 'Ainda de pé'), alive.map(({ u, p }) => [p.name, what(u.kind, rankOf(u), u.host) + kills(p.kills)]), 'Ninguém'), list(`Ficaram para trás (${people.fallen.length})`, people.fallen.map((f) => [f.name, `${what(f.kind, f.rank, f.host)}, ${f.night ? 'noite' : 'dia'} ${f.day}${kills(f.kills)}`]), game.mode === MODE.DUEL ? 'Ninguém.' : 'Ninguém. Todos voltam para casa.')];
  }

  /// Keeps what the summary at the end tells: who fell and what the halls lost, by turn, and the finds.
  function record(before, events, after) {
    const { story } = people, at = new Map([...after.units, ...before.units].map((u) => [u.id, u])), now = (story.turns ??= {})[before.turn] ??= { dead: 0, hall: [0, 0] }, turn = before.turn;
    if (after.relic >= 0) story.found ??= turn;
    for (const e of events) {
      const u = at.get(e.unit);
      if (e.type === 'die' && u && isUndead(u.kind)) now.dead++;
      if (e.type === 'hall') now.hall[before.mode === MODE.DUEL && e.other === before.camps[1].base ? 1 : 0] += e.amount;
      if (e.type === 'take' && u) { story.found ??= turn; story.taken = { turn, name: isLeader(u.kind) ? BATTLES[u.host].names[u.kind] : people.who(u).name }; }
      if (e.type === 'rescue') story.saved = (story.saved ?? 0) + 1; if (e.type === 'lost') story.lost = (story.lost ?? 0) + 1;
    }
  }
  /// The summary: the dead by day and night, then the best soldier, the turn that decided it, the relic and the rescues.
  function deeds() {
    const { story } = people, turns = Object.entries(story.turns ?? {}).map(([t, v]) => ({ t: +t, ...v })); if (!turns.length) return null;
    const box = document.createElement('div'), sum = (d, dark) => turns.filter(({ t }) => Math.floor((t - 1) / 6) === d && phase(t) > 3 === dark).reduce((n, v) => n + v.dead, 0), when = (t) => `Dia ${Math.floor((t - 1) / 6) + 1}, ${PHASES[phase(t)].toLowerCase()}`;
    box.innerHTML = `<h3>Mortos derrotados, de dia e de noite</h3><ul id="days">${[0, 1, 2, 3, 4].map((d) => `<li><small>Dia ${d + 1}</small><span>${icon('sun')}${game.turn > d * 6 ? sum(d, false) : '–'}</span><span class="dark">${icon('moon')}${game.turn > d * 6 + 4 ? sum(d, true) : '–'}</span></li>`).join('')}</ul>`;
    const rows = [], best = [...people.fallen, ...game.units.filter(isPerson).map((u) => ({ ...people.who(u), kind: u.kind, host: u.host }))].sort((a, b) => b.kills - a.kills)[0];
    if (best?.kills) rows.push(['Melhor soldado', `${best.name}, ${(BATTLES[best.host] ?? info).names[best.kind].toLowerCase()}, com ${best.kills} ${game.mode === MODE.DUEL ? (best.kills === 1 ? 'inimigo derrotado' : 'inimigos derrotados') : best.kills === 1 ? 'morto derrotado' : 'mortos derrotados'}`]);
    // A lost hall is decided by its worst turn; a night survived, by the best one.
    const duel = game.mode === MODE.DUEL, side = duel ? (game.winner === 0 ? 1 : 0) : 0, felled = duel ? game.winner < 2 && !game.camps[side].hall : game.status === 'lost', worth = (v) => (felled ? v.hall[side] : v.dead), top = turns.reduce((a, b) => (worth(b) > worth(a) ? b : a));
    if (worth(top)) rows.push(['Turno decisivo', `${when(top.t)}: ${felled ? `a sede perdeu ${top.hall[side]} de resistência` : `${top.dead} ${top.dead === 1 ? 'morto caiu' : 'mortos caíram'}`}`]);
    rows.push(['Relíquia', story.taken ? `${story.taken.name} pegou ${info.relic.the} no dia ${Math.floor((story.taken.turn - 1) / 6) + 1}` : story.found && !duel ? `Encontrada no dia ${Math.floor((story.found - 1) / 6) + 1}, mas ninguém pegou` : duel ? 'Ninguém pegou' : 'Ninguém encontrou']);
    if (story.saved || story.lost) rows.push(['Pedidos de socorro', [story.saved && `${story.saved} ${story.saved === 1 ? 'atendido' : 'atendidos'}`, story.lost && `${story.lost} sem resposta`].filter(Boolean).join(', ')]);
    const dl = document.createElement('dl'); for (const [a, b] of rows) { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = a; dd.textContent = b; dl.append(dt, dd); } box.append(dl); return [...box.childNodes];
  }

  // --- Playing out what happened ---
  async function perform(group, quick) {
    const me = units.get(group[0].unit), power = group.find((e) => e.type === 'cast' && e.amount !== 4);
    // The blow that saves someone, or fells their king, is worth watching.
    const last = group.find((e) => e.type === 'die' && isUndead(units.get(e.unit)?.kind ?? KIND.WORKER)), king = last && isBoss(units.get(last.unit).kind) && !replaying;
    if (last && (king || rescue)) {
      const saved = rescue, foe = units.get(last.unit); rescue = null;
      if ((king || game.turn - lastFilm > 2) && world.film(foe.cell, king ? { near: 9.5, hold: 3 } : { near: 11, hold: 1.5 })) { lastFilm = game.turn; await units.wait(.7); world.slow(.35, king ? 2.4 : 1.3); }
      if (saved?.length) setTimeout(() => { const id = saved[0], at = id ? units.get(id)?.root.position : world.place(game.base); if (at) hud.float(at.clone().setY(at.y + 1.3), id ? 'Salvo por um triz!' : 'A sede foi salva!', '#ffd75e'); }, 700);
    }
    for (const e of group) {
      if (e.type === 'take' || e.type === 'drop') { await prize(e); continue; }
      if (e.type === 'rescue') { rescued(e); continue; }
      if (e.type === 'scorch') { const t = units.get(e.unit); if (!t) continue; t.hp = Math.max(0, t.hp - e.amount); if (t.hidden) continue; const p = t.root.position; hear('fire', p); hud.float(p, `−${e.amount}`, isUndead(t.kind) ? '#fff3c4' : '#ff8a70'); units.burst(p.clone().setY(p.y + .6), '#ff8a2a', 22, 2.2); if (!group.some((x) => x.type === 'die' && x.unit === e.unit)) units.flinch(t); continue; }
      const u = units.get(e.unit) ?? me, victim = e.type === 'strike' ? units.get(e.other) : null;
      // What happens in the fog between others stays there.
      if (u?.hidden && e.type !== 'step' && e.type !== 'die' && e.type !== 'hall' && (!victim || victim.hidden) && (!isUndead(u.kind) || e.type === 'strike')) { if (victim) victim.hp = Math.max(0, victim.hp - e.amount); continue; }
      if (victim && !victim.hidden && u?.hidden && !isUndead(u.kind)) units.put(u, u.cell);
      if (e.type === 'step') {
        // What walks out of the fog appears where it leaves it.
        const now = isFoe(u) && !seen[e.other];
        if (now && u.hidden) units.put(u, e.other); else { u.hidden = false; const up = world.place(e.other).y - u.root.position.y > .45; const pace = quick ? .12 : .19;
        if (up) hear('climb', u.root.position); else if (!skipping) sound.play('walk', side3(u.root.position), { gait: GAIT[u.kind] ?? 'drag', ground: GROUND[game.map.tiles[e.other]] ?? 'grass', len: pace });
        if (GAIT[u.kind] === 'giant') world.shake(isBoss(u.kind) ? .14 : .06); if (isUndead(u.kind) && Math.random() < .12) say(u, 'moan', { wordless: true, soft: .7 });
        await units.walk(u, e.other, pace); u.hidden = now; }
      }
      if (e.type === 'cast') { say(u, 'cast', { main: true, pick: e.amount }); hear(['whirl', 'cry', 'flash', 'slam', 'charge', 'hammer', 'testudo', 'machines', 'cry', 'retreat', 'volley', 'gallop', 'banner', 'miracle', 'fury', 'fire'][e.amount], u.root.position); const [name, , color, reach] = POWERS[e.amount]; if (e.amount !== 13) u.hidden = false; else u.hp = Math.min(8, u.maxHp); if (name) hud.float(u.root.position.clone().setY(u.root.position.y + 1), name, color); if (e.amount !== 1) world.shake(e.amount === 3 ? .6 : .35); await units.pulse(u.root.position, color, reach); continue; }
      if (u && e.type !== 'step') units.rest(u);
      if (e.type === 'strike') {
        const t = units.get(e.other); if (!t) continue;
        // The stakes of a palisade, even of one that just fell.
        if (!u || side(u.kind) === SIDE.BUILDING && !SHOT[u.kind]) { hear('arrow', t.root.position); t.hp = Math.max(0, t.hp - e.amount); hud.float(t.root.position, `−${e.amount}`, '#fff3c4'); units.burst(t.root.position.clone().setY(t.root.position.y + .5), '#d6b27c', 10); if (!group.some((x) => x.type === 'die' && x.unit === e.other)) units.flinch(t); continue; }
        const dies = group.some((x) => x.type === 'die' && x.unit === e.other);
        const hit = ranged(u.kind) ? units.shoot : units.blow;
        const at = power ? (_, __, land) => land() : hit;
        if (!power && SHOT[u.kind]) hear(SHOT[u.kind], u.root.position);
        await at(u, t.root.position, () => {
          if (!power || e === group.find((x) => x.type === 'strike')) hear(side(t.kind) === SIDE.BUILDING ? 'stone' : BLOW[u.kind] ?? (isUndead(u.kind) ? 'claw' : 'blade'), t.root.position);
          t.hp = Math.max(0, t.hp - e.amount); hud.float(t.root.position, `−${e.amount}`, isUndead(t.kind) ? '#fff3c4' : '#ff8a70');
          units.burst(t.root.position.clone().setY(t.root.position.y + .8), isUndead(t.kind) ? '#8fbf5a' : side(t.kind) === SIDE.BUILDING ? '#a59aa5' : '#d8372c', 12);
          if (!dies) { units.flinch(t); say(t, 'hurt', { grunt: true }); }
        });
      }
      if (e.type === 'die') { const t = units.get(e.unit); if (t?.hidden) { if (isPerson(t)) bury(t); units.remove(t); } else if (t) { hear(side(t.kind) === SIDE.BUILDING || isBoss(t.kind) || t.kind === KIND.ELEPHANT ? 'collapse' : isUndead(t.kind) ? 'bones' : 'fall', t.root.position); if (isPerson(t)) bury(t); else if (isFoe(t) && me && isPerson(me) && !replaying && !net) people.kill(me); units.die(t); if (isUndead(t.kind) && me !== t && Math.random() < .5) say(me, 'kill'); } }
      if (e.type === 'hall') { const p = world.place(e.other).clone(); await (power ? (_, __, land) => land() : ranged(u.kind) ? units.shoot : units.blow)(u, p, () => { hear('hall', p); hp[hallOf(e.other)] -= e.amount; hud.float(p.clone().setY(p.y + 1.6), `−${e.amount}`, '#ff8a70'); units.burst(p.clone().setY(p.y + .9), '#c9a26b', 16, 2.6); world.shake(.45); numbers(); }); }
      if (e.type === 'promote' && u) { setTimeout(() => say(u, 'promote', { main: true }), 350); u.rank = e.amount; u.maxHp += 2; u.hp += 2; hear('promote', u.root.position); hud.float(u.root.position.clone().setY(u.root.position.y + 1), e.amount === 2 ? 'Elite!' : rankName(u.kind, 1, u.host) === 'veterana' ? 'Promovida!' : 'Promovido!', '#ffd75e'); units.pulse(u.root.position, '#ffd75e', .8); }
      if (e.type === 'mine') { const p = world.place(e.other); const wood = game.map.tiles[e.other] === T.FOREST; await units.blow(u, p, () => { hear(wood ? 'chop' : 'pick', p); u.carry = e.amount; u.wood = wood; units.burst(p.clone().setY(p.y + .6), wood ? '#5b9a3f' : '#ffc23d', 18, 2.4); hud.float(p, `+${e.amount}`, wood ? '#e8b27a' : '#ffd34f'); }); }
      if (e.type === 'deliver') { const p = world.place(game.camps[u.owner].base).clone(); hear(e.other ? 'logs' : 'coins', p); u.carry = 0; hud.float(p.clone().setY(p.y + 1.6), `+${e.amount} de ${e.other ? 'madeira' : 'ouro'}`, e.other ? '#e8b27a' : '#ffd34f'); units.burst(p.clone().setY(p.y + 1), e.other ? '#b9793f' : '#ffc23d', 10); }
      if (e.type === 'heal' && u) { hear('heal', u.root.position); u.hp += e.amount; hud.float(u.root.position, `+${e.amount}`, '#8cf08a'); }
    }
    if (me) units.rest(me);
  }
  /// The relic changes hands. Everyone hears who took it, but only those who can see the place know where it falls.
  async function prize(e) {
    const at = world.place(e.other).clone(), up = at.clone().setY(at.y + .7), u = units.get(e.unit), { name, the, what } = info.relic; hud.relic = null;
    if (e.type === 'drop') { if (!seen[e.other]) return; relic.lay(e.other); hud.relic = { at, name }; hear('relicFalls', at); units.burst(up, '#ffd75e', 18); hud.float(at.clone().setY(at.y - .9), 'A relíquia caiu', '#ffdf7e'); return; }
    relic.carry(e.unit); hear('relic', at); units.burst(up, '#ffd75e', 34, 2.6); units.pulse(at, '#ffd75e', 1.4); if (u && !u.hidden) units.hop(u);
    const who = !u || isFoe(u) ? 'O rival' : isLeader(u.kind) ? wordsOf(u).names[u.kind] : people.who(u).name;
    banner(`${who} pegou ${the}\n${what}`, 4.5);
  }
  function rescued(e) {
    const u = units.get(e.unit), at = world.place(e.other).clone(), foe = !u || isFoe(u); omens.leave(); hud.camp = null; hear(foe ? 'omen' : 'recruit', at); units.pulse(at, '#ffb56b', 1.6);
    banner(foe ? 'O rival chegou aos sobreviventes\nDois soldados se juntam ao exército dele' : `${isLeader(u.kind) ? wordsOf(u).names[u.kind] : people.who(u).name} chegou a tempo\nDois soldados se juntam a você`, 3.6);
  }
  // Consecutive events of one unit play as a group. Groups that touch the same unit or cell wait
  // for each other; the rest overlap, so a large horde still moves quickly.
  async function play(events, quick) {
    const groups = [];
    for (const e of events) {
      const last = groups.at(-1);
      if (last && (last[0].unit === e.unit || e.type === 'die') && e.type !== 'spawn') last.push(e); else groups.push([e]);
    }
    const running = new Map();
    const all = [];
    for (const g of groups) {
      const keys = new Set(g.flatMap((e) => e.type === 'step' ? [`u${e.unit}`, `c${e.other}`] : e.type === 'strike' ? [`u${e.unit}`, `u${e.other}`] : [`u${e.unit}`]));
      const before = [...keys].map((k) => running.get(k)).filter(Boolean);
      const run = Promise.all(before).then(() => perform(g, quick));
      for (const k of keys) running.set(k, run);
      all.push(run);
      if (quick) await units.wait(.07);
    }
    await Promise.all(all);
  }
  /// Plays out what the rules answered, up to the state in `after`.
  async function show(events, after) {
    const cut = events.findIndex((e) => e.type === 'turn');
    const lost = events.findIndex((e) => e.type === 'lost'), risen = lost < 0 ? -1 : events[lost + 1]?.type === 'spawn' ? events[lost + 1].unit : -1;
    const born = events.filter((e) => e.type === 'spawn'), now = cut < 0 ? events : events.slice(0, cut);
    await play(now.filter((e) => e.type !== 'spawn'), cut >= 0 || now.length > 12);
    const moved = cut >= 0 && game.units.some((u) => u.order !== NONE && after.units.some((v) => v.id === u.id && v.order !== u.order));
    if (cut >= 0) {
      const called = game.stranded < 0 && after.stranded >= 0, closed = [...after.map.tiles.keys()].filter((i) => after.map.tiles[i] === T.PEAK && game.map.tiles[i] !== T.PEAK), falls = closed.length > 0;
      game = after; world.setTiles(game.map.tiles); layRoads(); signs(); hp = game.camps.map((c) => c.hall); const dawn = phase(game.turn) === 0; seen = rules.seen(viewer); world.setSeen(seen, false, dawn);
      for (const u of units.all.values()) u.hidden = isFoe(u) && !seen[u.cell];
      const p = phase(game.turn); world.setHour(HOURS[p]); score(); if (p === 0 && game.turn < 30) hear('dawn'); else if (p === 4) hear('dusk');
      const storm = weather();
      if (dawn) {
        // The light runs out from the hall and everyone who made it through the night cheers.
        life.cheer(6); const at = world.place(game.base).clone(); units.pulse(at, '#ffcf6a', 7); setTimeout(() => units.pulse(at, '#ffe9b0', 11), 260);
        [...units.all.values()].filter((u) => side(u.kind) === SIDE.PEOPLE && !isFoe(u)).forEach((u) => { const d = u.root.position.distanceTo(at) * 80; setTimeout(() => units.hop(u), 300 + d); setTimeout(() => units.hop(u), 720 + d); });
      }
      if (game.status !== 'playing') { /* the end speaks for itself */ }
      else if (p === 0) {
        const today = fate.stage === 2, words = [fate.stage === 1 && `Amanhã: ${info.event.name}`, today && (falls ? 'As pedras caíram, e a passagem está fechada para sempre' : info.event.now), called && 'Sobreviventes pedem socorro'].filter(Boolean);
        banner(`${today ? info.event.name : `Amanhecer do dia ${Math.floor((game.turn - 1) / 6) + 1}`}\n${words.join('. ')}`, words.length ? 4.6 : 2);
        if (today && !falls) setTimeout(() => hear(['flood', 'storm', 'cry', 'omen', 'fire'][battle]), 900); else if (words.length) setTimeout(() => hear(called ? 'help' : 'omen'), 900);
      } else if (falls) banner('As pedras caíram\nA passagem está fechada para sempre', 3);
 else if (p === 4 && lost >= 0) banner('Ninguém chegou a tempo\nUma das sentinelas se levantou com os mortos', 3.4); else if (p === 4) banner(info.lastNight && game.turn === 29 ? info.lastNight : 'A noite cai. Eles correm no escuro.', info.lastNight && game.turn === 29 ? 4 : 2);
      else if (storm && !born.length && settings.now.weather) banner(info.rain, 2.4);
      else if (moved && !born.length) banner('Recurso esgotado: trabalhadores mudaram de lugar', 2.4);
      if (falls) { hear('collapse'); world.shake(.8); for (const i of closed) units.burst(world.place(i).clone(), '#a59a88', 40, 3); }
      await play(events.slice(cut + 1).filter((e) => e.type === 'heal'), false);
    }
    if (born.length) {
      const fresh = born.map((e) => after.units.find((u) => u.id === e.unit)).filter(Boolean);
      const dead = fresh.filter((u) => isUndead(u.kind) && u.id !== risen), king = dead.find((u) => isBoss(u.kind));
      const ours = fresh.find((u) => !isUndead(u.kind) && shown(u));
      if (ours) hear(side(ours.kind) === SIDE.BUILDING ? 'build' : isLeader(ours.kind) ? 'cry' : 'recruit', world.place(ours.cell)); else if (dead.length) hear(king ? 'king' : 'rise');
      if (king) { banner(info.bossRises, 4); world.shake(.9); if (world.film(king.cell, { near: 11.5, hold: 3.6, low: 1.1, up: 1.5 })) await units.wait(.8); else world.focus(king.cell); }
      else if (fresh.some((u) => isLeader(u.kind) && mine(u))) banner(camp.back, 2.4);
      else if (dead.length && game.units.some((u) => isBoss(u.kind))) banner(info.bossCalls, 2);
      else if (dead.length) {
        const strange = [KIND.RUNNER, KIND.BRUTE, KIND.ELEPHANT, KIND.SPITTER].map((k) => [dead.filter((u) => u.kind === k).length, k]).filter(([n]) => n).map(([n, k]) => `${n} ${n === 1 ? info.names[k].toLowerCase() : info.plural[k]}`);
        banner(`${dead.length} mortos se levantam na névoa${strange.length ? `\n${strange.join(', ')}` : ''}`, 3); world.shake(.3); if (dead.some((u) => u.kind === KIND.ELEPHANT || battle === 2 && u.kind === KIND.BRUTE)) setTimeout(() => hear('trumpet'), 700);
      }
      await Promise.all(fresh.filter((u) => shown(u) || isBoss(u.kind)).map((u) => units.appear(u)));
      if (ours && isPerson(ours)) { const f = units.get(ours.id); if (f) hud.float(f.root.position.clone().setY(f.root.position.y + 1.1), people.who(ours).name, '#efe8d6'); }
      if (king || ours) say(units.get((king ?? ours).id), 'hire', { main: true });
    }
  }
  // What the player who is away has not seen yet: the match before each action, and what came of it.
  let missed = [];
  async function act(order, done) {
    if (busy || game.now !== viewer) return;
    busy = true; if (world.filming) world.cut(); hud.threats = new Map(); hud.ready = new Set(); paint();
    try {
      const risk = doomed(), before = game.mode === MODE.DUEL && !net ? rules.bytes() : null, events = rules.run(order); rescue = null;
      if (events) {
        done?.();
        record(game, events, rules.game(viewer));
        if (net) { net.applied++; net.link.push(order, markOf(rules.bytes())); chronicle(game, events, rules.game(viewer)); watched(); }
        if (before) missed.push({ before, events, after: rules.bytes() });
        if (risk.size && !events.some((e) => e.type === 'turn' || e.type === 'pass') && events.some((e) => e.type === 'die')) { const still = doomed(), alive = new Set(rules.game(viewer).units.map((u) => u.id)); rescue = [...risk].filter((id) => !still.has(id) && (id === 0 || (alive.has(id) && game.units.some((u) => u.id === id && mine(u) && side(u.kind) === SIDE.PEOPLE)))); if (!rescue.length) rescue = null; }
        await show(events.filter((e) => e.type !== 'pass'), rules.game(viewer));
      }
      const state = rules.game(viewer);
      if (!net && state.status === 'playing' && state.now !== viewer) { store(); handOver(state.now); return; }
      busy = false; refresh(); store();
      if (game.status !== 'playing') finish(); else if (net) catchUp();
    } catch (e) { fail(e); }
  }

  // --- Two at one computer ---
  /// The turn goes to `player`. A shared match just goes on; in a duel the screen is covered until they sit down.
  function handOver(player) {
    if (game.mode === MODE.COOP) { sit(player); banner(`Vez do ${playerName(player)}`, 2.4); return; }
    hud.quiet = true; $('game').hidden = true; $('tip').hidden = true; $('banner').classList.remove('on'); document.body.classList.remove('film');
    world.setSeen(new Uint8Array(rules.count), true); for (const u of units.all.values()) u.hidden = true;
    const next = rules.game(player), host = next.camps[player].host; $('pass').hidden = false; $('pass').style.setProperty('--team', TEAM[player]);
    $('pass').querySelector('img').src = album(host).units[BATTLES[host].leader]; $('pass').querySelector('h2').textContent = `Vez do ${playerName(player)}`;
    $('pass').querySelector('p').textContent = `Dia ${Math.floor((next.turn - 1) / 6) + 1}, ${PHASES[phase(next.turn)].toLowerCase()}. ${PLAYER[1 - player]}, não olhe.`;
    $('ready').onclick = () => { hear('tap'); $('pass').hidden = true; $('game').hidden = false; hud.quiet = false; watch(player).catch(fail); }; $('ready').focus();
  }
  function sit(player) {
    viewer = player; armedFor(); selected = -1; hovered = -1; aim = null; hiring = -1; spots = null; paving = way = null; look(player);
    busy = false; refresh();
  }
  /// The camera goes to a player's hall, leaning towards the field; the fog lifts from there.
  function look(player) { const { base } = game.camps[player], shift = game.mode !== MODE.DUEL ? 3 : player ? -4 : 4; world.home = base; world.jump(base + shift); }
  function armedFor() { readGame(); setCamp(game.host); }
  /// Shows a player what they could see of the other's turn, then lets them play.
  async function watch(player) {
    const reel = missed, last = rules.bytes(); missed = []; viewer = player; busy = true; armedFor(); look(player);
    if (reel.length) {
      replaying = true; skipping = false; $('skip').hidden = false; $('skip').onclick = () => { skipping = true; units.hurry = true; $('skip').hidden = true; }; rules.restore(reel[0].before); units.sync([]);
      try {
        for (const { before, events, after } of reel) {
          rules.restore(before); refresh(); hud.threats = new Map(); hud.ready = new Set(); paint();
          if (skipping) continue;
          rules.restore(after); const next = rules.game(viewer);
          await show(events.filter((e) => e.type !== 'pass'), next);
        }
      } finally { replaying = skipping = units.hurry = false; $('skip').hidden = true; rules.restore(last); }
      world.setHour(HOURS[phase(rules.game(viewer).turn)]);
    }
    sit(player); banner('Sua vez', 1.6);
  }
  function store() {
    if (net) return; // the service keeps that one
    people.save();
    try { if (game.status === 'playing') localStorage.setItem(SAVE, btoa(String.fromCharCode(...rules.bytes()))); else localStorage.removeItem(SAVE); } catch { /* playing without a save is fine */ }
  }
  function saved() { try { const s = localStorage.getItem(SAVE); return s ? Uint8Array.from(atob(s), (c) => c.charCodeAt(0)) : null; } catch { return null; } }

  // --- Tutorial ---
  const lesson = createLesson({
    box: $('lesson'), beacon: (i) => { hud.stamp++; hud.sign = i >= 0 ? world.place(i).clone() : null; }, sound: (name) => hear(name),
    see: () => ({ game, selected, hiring, options, spots, busy, paving, base: rules.base, shown, sideOf: side,
      /// The cell that passes `fits` and is closest to `from` on the map, or -1.
      near(fits, from) { const a = world.place(from).clone(); let best = -1, least = 1e9; for (let i = 0; i < rules.count; i++) { if (!fits(i)) continue; const d = world.place(i).distanceTo(a); if (d < least) { least = d; best = i; } } return best; } }),
    onEnd(parts) { try { if (parts) localStorage.setItem(GUIDED, JSON.stringify([...new Set([...guided(), ...parts])])); else localStorage.setItem(TAUGHT, '1'); } catch { /* it will just be offered again */ } paint(); },
  });
  const guided = () => { try { return JSON.parse(localStorage.getItem(GUIDED)) ?? []; } catch { return []; } };
  /// The first match of each kind opens with a few words on what can be done, without stopping anyone from playing.
  function welcome() {
    const seen = guided(), parts = [!taught() && 'basics', game.mode === MODE.COOP && 'coop', game.mode === MODE.DUEL && 'duel'].filter((p) => p && !seen.includes(p));
    if (parts.length && game.status === 'playing' && game.turn < 7) lesson.tour(parts);
  }
  const taught = () => { try { return !!localStorage.getItem(TAUGHT); } catch { return true; } };

  // --- Screens ---
  /// One panel at a time beside the choices: help, commanders or settings; an invitation closes them all.
  function panel(id) { $('room').hidden = true; for (const [box, button] of [['help', 'learn'], ['battles', 'new'], ['settings', 'setup']]) { const on = box === id && $(box).hidden; $(box).hidden = !on; $(button).setAttribute('aria-expanded', on); } }
  $('learn').onclick = () => panel('help'); $('new').onclick = () => panel('battles'); $('setup').onclick = () => panel('settings');
  function cover(title, story, result, names, summary) {
    hangUp(); $('deeds').hidden = !summary; $('deeds').replaceChildren(...(summary ?? []));
    $('roll').hidden = !names; $('roll').replaceChildren(...(names ?? [])); document.body.classList.remove('film');
    busy = true; hud.quiet = true; $('tip').hidden = true; $('banner').classList.remove('on'); $('game').hidden = true; $('cover').hidden = false;
    $('cover').querySelector('h1').textContent = title; $('story').textContent = story; $('resume').hidden = !saved(); $('back').hidden = !book.last(); $('result').hidden = !result; $('result').innerHTML = (result ?? []).map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
    $('teach').classList.toggle('main', $('resume').hidden && !taught() && !names); $('new').classList.toggle('main', $('resume').hidden && (taught() || !!names)); $('resume').classList.add('main'); if (!$('back').hidden) for (const b of $('choices').children) b.classList.toggle('main', b.id === 'back'); panel(null);
  }
  function open(fly, isNew) {
    viewer = 0; viewer = net ? net.seat : rules.game(0).mode ? rules.game(0).now : 0; readGame(); missed = []; replaying = false; $('pass').hidden = $('skip').hidden = true;
    if (game.battle !== battle || !pictures) setBattle(game.battle); setCamp(game.host); $('boss').firstElementChild.textContent = info.bossName; selected = -1; aim = null; hiring = -1; spots = null; paving = way = null; hovered = -1;
    const duel = game.mode === MODE.DUEL, open = (t) => t === T.PLAIN || t === T.BASE;
    units.teams = game.mode; units.sync([]);
    roads.forget(); world.build(game.map, game.seed, battle, duel ? game.camps.map((c, i) => ({ cell: c.base, host: c.host, color: TEAM[i] })) : [{ cell: rules.base, host: battle }], duel ? GATE : null); world.home = game.base;
    signs(); seen = rules.seen(viewer); world.setSeen(seen, true); world.setHour(HOURS[phase(game.turn)], true);
    if (!net) people.open(game, isNew); life.build(game.map.tiles, open, game.seed, duel ? game.camps[0].host : battle); life.grow(game.camps[0].level); life.graves(people.fallen);
    if (duel) { far ??= createLife(world, game.camps[1].base, rules.count); far.set(settings.now); far.build(game.map.tiles, open, game.seed, game.camps[1].host); far.grow(game.camps[1].level); } else far?.clear();
    weather(true); lastFilm = -9; mourned = -1; spotted = game.mode ? [0, 1].map((i) => rules.game(i).relic >= 0) : [game.relic >= 0, false];
    if (fly) world.flyIn();
  }
  function begin() { $('cover').hidden = true; $('game').hidden = false; hud.quiet = false; busy = false; refresh(); store(); }
  const seed = () => { const n = Number(new URLSearchParams(location.search).get('mapa')); return Number.isInteger(n) && n > 0 && n < 2 ** 32 ? n : 1 + Math.floor(Math.random() * 99999); };
  $('teach').onclick = () => { hangUp(); rules.lesson(); open(true, true); begin(); lesson.start(); };
  function fresh(easy) {
    if (mode && remote) { invite(easy); return; }
    hangUp(); lesson.stop(); if (mode) rules.startPair(seed(), easy && mode === MODE.COOP, picked, mode, team[0], team[1]); else rules.start(seed(), easy, picked);
    open(true, true); begin();
    if (mode === MODE.DUEL) { look(0); banner(`Vez do ${playerName(0)}\nDerrube a base do outro. O Portal, no meio, manda nos mortos`, 5); } else if (mode) banner(`Vez do ${playerName(0)}\nA mesma base, dois exércitos`, 4); else banner(info.opening, picked ? 4 : 2);
    welcome();
  }
  function finish() {
    if (net) book.drop(net.code);
    const won = game.status === 'won';
    if (game.mode === MODE.DUEL) { finishDuel(); return; }
    hear(won ? 'win' : 'lose');
    const result = [['Dia alcançado', `${Math.floor((game.turn - 1) / 6) + 1} de 5`], ['Mortos derrotados', game.kills], ['Resistência da sede', `${game.hall} de ${game.hallMax}`], ['Exército', game.army], ['Dificuldade', game.easy ? 'Fácil' : 'Normal']];
    const names = roll(), summary = deeds(); if (game.mode) result.splice(3, 1, ['Exércitos', [0, 1].map((o) => game.units.filter((u) => u.owner === o && side(u.kind) === SIDE.PEOPLE && !isLeader(u.kind)).length).join(' e ')]); busy = true; hud.ready = new Set(); hud.threats = new Map();
    // Watch the hall in the first light, or fall, before the names are read.
    const at = world.place(game.base).clone(), shot = world.film(game.base, won ? { near: 14, hold: 4, low: 1.08 } : { near: 12, hold: 2.4 });
    if (won) { life.cheer(9); world.setHour(0); world.setWeather('clear'); world.setOmen(false); sound.setRain(false); life.look([], false, false); world.setSeen(new Uint8Array(rules.count).fill(1), false, true); units.pulse(at, '#ffcf6a', 9); [...units.all.values()].filter((u) => side(u.kind) === SIDE.PEOPLE).forEach((u) => { for (let i = 0; i < 4; i++) setTimeout(() => units.hop(u), 1100 + i * 700 + (u.id * 137) % 400); }); } else { world.shake(.8); units.burst(at.clone().setY(at.y + 1), '#a59aa5', 60, 4); }
    setTimeout(() => cover(...(won ? info.won : info.lost), result, names, summary), shot ? (won ? 4600 : 3000) : 1400);
  }

  /// A duel is over: both see the hall that fell, then who won.
  function finishDuel() {
    const w = game.winner, loser = w < 2 ? game.camps[1 - w] : game.camps[0], fell = game.camps.some((c) => !c.hall);
    hear(net && w < 2 && w !== viewer ? 'lose' : 'win'); busy = true; hud.ready = new Set(); hud.threats = new Map(); const names = roll(), summary = deeds();
    world.setSeen(new Uint8Array(rules.count).fill(1), false); for (const u of units.all.values()) u.hidden = false;
    const at = world.place(loser.base).clone(), shot = world.film(loser.base, { near: 12, hold: 3 }); if (fell) { world.raze(1 - w); world.shake(.8); hear('collapse', at); units.burst(at.setY(at.y + 1), '#a59aa5', 60, 4); }
    [...units.all.values()].filter((u) => u.owner === w && side(u.kind) === SIDE.PEOPLE).forEach((u) => { for (let i = 0; i < 4; i++) setTimeout(() => units.hop(u), 900 + i * 700); });
    const result = [...game.camps.flatMap((c, i) => [[net ? (i === viewer ? 'Sua base' : 'Base do rival') : `Base do ${PLAYER[i]}`, `${c.hall} de ${c.hallMax}`], ['Mortos derrotados', c.kills]])];
    const story = w > 1 ? 'As duas bases viram o último amanhecer, iguais em tudo.' : fell ? `A base de ${BATTLES[loser.host].title} caiu.` : 'O último amanhecer encontrou as duas bases de pé. Venceu quem chegou mais inteiro.';
    const title = w > 1 ? 'Empate' : net ? (w === viewer ? 'Vitória' : 'Derrota') : `Vitória de ${BATTLES[game.camps[w].host].title}`, how = w > 1 ? story : net ? `${w === viewer ? 'Você venceu' : 'O rival venceu'} o duelo. ${story}` : `${PLAYER[w]} vence o duelo. ${story}`;
    setTimeout(() => cover(title, how, result, names, summary), shot ? 3800 : 1400);
  }

  // --- Input ---
  function click(cell) {
    if (busy) return;
    if (waiting()) { const u = cell >= 0 ? unitAt(cell) : null; hear('tap'); choose(u && u.id !== selected ? u.id : -1); return; }
    if (aim) { const ok = cell >= 0 && aim[cell]; aim = null; if (ok) act(['charge', cell]); else paint(); return; }
    if (paving) { const ok = cell >= 0 && paving[cell], dear = ok && paving[cell] > game.wood; if (dear) { hear('refuse'); return; } paving = way = null; if (ok) act(['pave', cell], () => pavedNow(cell)); else paint(); return; }
    if (hiring >= 0) { const k = hiring; hiring = -1; const ok = cell >= 0 && spots[cell]; spots = null; if (ok) act(['place', k, cell]).then(() => { if (k === KIND.WALL && !busy && allowed(k)) hire(k); }); else paint(); return; }
    const me = game.units.find((u) => u.id === selected);
    if (cell >= 0 && me?.kind === KIND.WORKER && mine(me) && game.map.gold[cell] && !unitAt(cell)) { say(units.get(me.id), 'work', { main: true }); act(['assign', me.id, cell]); return; }
    if (cell >= 0 && me && mine(me) && options.choice[cell]) { say(units.get(me.id), { [CHOICE.ATTACK]: 'attack', [CHOICE.HEAL]: 'heal', [CHOICE.MINE]: 'work' }[options.choice[cell]] ?? 'go', { main: true }); act(['send', me.id, cell]); return; }
    const u = cell >= 0 ? unitAt(cell) : null;
    if (u) {
      const now = performance.now(), figure = units.get(u.id); poked = { id: u.id, n: poked.id === u.id && now - poked.t < 2500 ? poked.n + 1 : 1, t: now };
      if (side(u.kind) === SIDE.BUILDING) { if (u.id !== selected) hear('select', world.place(cell)); }
      else if (!mine(u)) { if (u.id !== selected) hear('tap', world.place(cell)); }
      else if (poked.n > 3 && linesOf(u.kind, u.host).poke) { say(figure, 'poke', { main: true }); units.hop(figure); }
      else if (u.id !== selected) { hear('tap', world.place(cell)); say(figure, u.hp * 3 <= u.maxHp && linesOf(u.kind, u.host).weak ? 'weak' : 'select', { main: true }); units.hop(figure); }
    }
    choose(u && u.id !== selected ? u.id : -1);
  }
  function hire(k) { if (busy || waiting()) return; if (!allowed(k)) { hear('refuse'); return; } hear('tap'); if (hiring === k) { hiring = -1; spots = null; paving = way = null; } else { paving = way = null; choose(-1); hiring = k; spots = rules.spots(k); if (!spots.some(Boolean)) { hiring = -1; spots = null; paving = way = null; banner(side(k) === SIDE.BUILDING ? 'Nenhum lugar livre por perto' : 'Libere uma casa ao lado da sede', 1.6); } } paint(); }
  /// Picks where the next road goes. The way and its price show under the pointer.
  function plan() { if (busy || waiting()) return; if (track.disabled) { hear('refuse'); return; } hear('tap'); if (paving) paving = way = null; else { choose(-1); hiring = -1; spots = null; paving = rules.roads(); } paint(); }
  function pavedNow(cell) { hear('build', world.place(cell)); rules.game(viewer).roads.forEach((on, i) => { if (on && !game.roads[i]) units.burst(world.place(i).clone(), '#c9a877', 6, 1.4); }); }
  const endTurn = () => { if (busy || waiting()) return; hear('turn'); choose(-1); hiring = -1; spots = null; paving = way = null; act(['endTurn']); };
  const auto = () => { if (!busy && !waiting() && game.units.some((u) => u.id === selected && u.kind === KIND.WORKER && mine(u))) hear('tap'), act(['order', selected]); };
  const improve = () => { if (!busy && !better.disabled) act(['upgrade'], () => { hear('upgrade'); const p = world.place(game.base).clone(); units.burst(p.setY(p.y + 1.2), '#ffd977', 40, 3); banner('A sede ficou mais forte', 1.8); }); };
  const power = (i) => {
    if (busy || waiting() || !game.ready[i] || !game.units.some((u) => u.id === selected && isLeader(u.kind) && mine(u))) return;
    if (powerCode(i) !== 4) { act(['cast', i]); return; }
    hear('tap'); aim = aim ? null : rules.targets(); paint();
  };
  function nextUnit() { if (busy || !hud.ready.size) return; const ids = [...hud.ready]; choose(ids[(ids.indexOf(selected) + 1) % ids.length]); world.focus(game.units.find((u) => u.id === selected).cell); }

  // A body can stand in front of the next cell, so what looks clicked wins over the ground behind it.
  const head = { x: 0, y: 0, z: 0 };
  function pick(ev) {
    let best = -1, least = 1;
    // While a road is being planned, a mine wins over whatever stands in front of it.
    if (paving) {
      let near = 30;
      paving.forEach((wood, i) => { if (!wood || game.map.tiles[i] !== T.MINE) return; const p = world.place(i), low = world.toScreen(p), top = world.toScreen({ x: p.x, y: p.y + 1.7, z: p.z }), d = Math.min(Math.hypot(ev.clientX - low[0], ev.clientY - low[1]), Math.hypot((ev.clientX - top[0]) * .5, ev.clientY - top[1])); if (d < near) { near = d; best = i; } });
      return best >= 0 ? best : world.pick(ev);
    }
    for (const u of units.all.values()) {
      if (u.hidden) continue;
      const p = u.root.position, [x0, y0] = world.toScreen(p); Object.assign(head, { x: p.x, y: p.y + (.95 + u.tall) * u.size, z: p.z });
      const [x1, y1] = world.toScreen(head), tall = Math.hypot(x1 - x0, y1 - y0), t = Math.max(.12, Math.min(1, ((ev.clientX - x0) * (x1 - x0) + (ev.clientY - y0) * (y1 - y0)) / (tall * tall)));
      const off = Math.hypot(ev.clientX - x0 - t * (x1 - x0), ev.clientY - y0 - t * (y1 - y0)) / Math.max(9, tall * .24);
      if (off < least) { least = off; best = u.cell; }
    }
    return best >= 0 ? best : world.pick(ev);
  }
  const view = $('view'); let down = null;
  view.addEventListener('contextmenu', (e) => e.preventDefault());
  view.addEventListener('pointermove', (e) => { if (e.buttons || !game) return; const i = pick(e); if (i !== hovered) { hovered = i; world.point(i); if (paving && !busy) { way = i >= 0 && paving[i] ? rules.route(i) : null; paint(); } else if (!busy) describe(); } });
  view.addEventListener('pointerleave', () => { hovered = -1; world.point(-1); if (!busy) describe(); });
  view.addEventListener('pointerdown', (e) => { down = e.button === 0 ? [e.clientX, e.clientY] : null; });
  view.addEventListener('pointerup', (e) => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 7) click(pick(e)); down = null; });
  // Now and then someone talks to nobody in particular.
  let nextChat = 14e3;
  setInterval(() => {
    if (!game || busy || hud.quiet || document.hidden || lesson.step >= 0 || game.status !== 'playing' || performance.now() - lastTalk < nextChat) return;
    const folk = game.units.filter((u) => side(u.kind) === SIDE.PEOPLE && mine(u)), u = folk[Math.floor(Math.random() * folk.length)]; nextChat = 14e3 + Math.random() * 14e3; lastTalk = performance.now();
    if (u) say(units.get(u.id), u.hp * 3 <= u.maxHp ? 'weak' : phase(game.turn) > 3 ? 'night' : 'day', { soft: .6 });
  }, 1000);

  // --- Volume ---
  const speaker = () => { $('mute').setAttribute('aria-pressed', sound.mix.muted); $('mute').innerHTML = `${icon(sound.mix.muted ? 'muted' : 'sound')}<span class="sr">${sound.mix.muted ? 'Ligar o som' : 'Desligar o som'}</span>`; };
  const mute = () => { sound.set('muted', !sound.mix.muted); speaker(); };
  for (const s of document.querySelectorAll('#volume input')) {
    s.value = sound.mix[s.name] * 100; s.style.setProperty('--at', `${s.value}%`);
    s.oninput = () => { sound.set(s.name, s.value / 100); s.style.setProperty('--at', `${s.value}%`); if (sound.mix.muted) mute(); };
    s.onchange = () => { if (s.name === 'effects') hear('coins'); if (s.name === 'voices') sound.say(voiceOf(KIND.WORKER, 0), 'Às ordens!', 0, { main: true }); };
  }
  speaker(); $('mute').onclick = () => { $('mute').blur(); mute(); };
  for (const b of document.querySelectorAll('#choices button, #menu')) b.addEventListener('click', () => hear('tap'));
  $('end').onclick = () => { $('end').blur(); endTurn(); };
  $('auto').onclick = () => { $('auto').blur(); auto(); };
  $('menu').onclick = () => { if (!busy) cover('Última Alvorada', STORY); };
  $('normal').onclick = () => fresh(false); $('easy').onclick = () => fresh(true);
  $('resume').onclick = () => { try { hangUp(); lesson.stop(); rules.restore(saved()); open(false); if (game.mode === MODE.DUEL) { $('cover').hidden = true; handOver(game.now); } else begin(); } catch (e) { localStorage.removeItem(SAVE); fail(e); } };
  // The arrows walk over the map for as long as they are held.
  const WALK = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }, held = new Set();
  const walkOn = () => { let x = 0, y = 0; for (const k of held) { x += WALK[k][0]; y += WALK[k][1]; } world.walk(x, y); };
  addEventListener('keydown', (e) => { if (!WALK[e.key] || $('game').hidden || e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement) return; e.preventDefault(); if (!e.repeat) { held.add(e.key); walkOn(); } });
  addEventListener('keyup', (e) => { if (held.delete(e.key)) walkOn(); });
  addEventListener('blur', () => { held.clear(); walkOn(); });
  addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key.toLowerCase() === 'm') { mute(); return; }
    if ($('game').hidden) return;
    if (e.target instanceof HTMLButtonElement && (e.key === ' ' || e.key === 'Enter' || e.key === 'Tab')) return;
    const run = { ' ': endTurn, enter: endTurn, tab: nextUnit, a: auto, r: plan, u: improve, q: () => power(0), w: () => power(1), e: () => power(2), escape: () => { if (aim) { aim = null; paint(); } else if (!busy) { hiring = -1; spots = null; paving = way = null; choose(-1); } } }[e.key.toLowerCase()] ?? (KEYS.includes(e.key) ? () => hire(menu[KEYS.indexOf(e.key)]) : null);
    if (run) { e.preventDefault(); run(); }
  });

  // --- Commanders ---
  let picked = 1, mode = MODE.SOLO, team = [1, 3]; const faces = {}, ORDER = [0, 4, 1, 2, 3];
  const face = (id) => (faces[id] ??= (albums.get(id) ?? takePortraits(rules.stats, id, [BATTLES[id].leader])).units[BATTLES[id].leader]);
  const powersOf = (b) => b.powers.map((p) => `<li>${icon(`p${p}`)}<span><b>${POWERS[p][0]}${POWERS[p][0].endsWith('!') ? '' : '.'}</b> ${POWERS[p][1]}.</span></li>`).join('');
  const RULES = {
    [MODE.COOP]: ['Juntos', 'Uma base, dois exércitos. Cada um tem seu comandante, seu ouro e sua madeira, e joga na sua vez. A sede, a visão e a derrota são dos dois. As hordas são maiores.'],
    [MODE.DUEL]: ['Duelo', 'Duas bases em um campo espelhado, e os mortos contra todos. Vence quem derrubar a base do outro.\nNo meio fica o Portal dos Mortos: quem tiver gente nele, sozinho, manda todos eles contra o rival e não é atacado por eles.\nA relíquia da batalha está escondida entre as duas bases. Cada um só vê o que seu exército vê.'],
  };
  const HOW = { [MODE.COOP]: 'Os dois jogam neste computador, um de cada vez.', [MODE.DUEL]: 'Os dois jogam neste computador. Na troca de turno a tela se cobre, para ninguém espiar.' };
  /// Whether the other player is in another place.
  let remote = false;
  function showBattle(id) {
    picked = id; const b = BATTLES[id], pair = mode !== MODE.SOLO; for (const c of document.querySelectorAll('#modes button')) c.setAttribute('aria-pressed', +c.dataset.mode === mode);
    $('generals').hidden = pair; $('teams').hidden = !pair; $('place').hidden = !pair; for (const c of document.querySelectorAll('#place button')) c.setAttribute('aria-pressed', (c.dataset.far === '1') === remote);
    for (const c of document.querySelectorAll('#teams [data-player="1"], #teams .other')) c.hidden = remote; $('teams').querySelector('h3').textContent = remote ? 'Seu comandante' : PLAYER[0]; $('code').hidden = !pair || !remote;
    $('normal').textContent = pair ? (remote ? 'Criar partida' : 'Começar') : 'Lutar'; $('easy').textContent = pair ? (remote ? 'Criar no fácil' : 'Começar no fácil') : 'Lutar no fácil'; $('easy').hidden = mode === MODE.DUEL;
    for (const c of document.querySelectorAll('#generals button, #lands button')) c.setAttribute('aria-pressed', +c.dataset.battle === id);
    for (const c of document.querySelectorAll('#teams .side button')) c.setAttribute('aria-pressed', team[c.dataset.player] === +c.dataset.battle);
    $('about-battle').innerHTML = pair ? `<h2>${RULES[mode][0]}</h2>${`${RULES[mode][1]}\n${remote ? 'Você recebe um link para mandar ao seu amigo. Você começa.' : HOW[mode]}`.split('\n').map((l) => `<p>${l}</p>`).join('')}`
      : `<h2>${b.place}</h2><small>${b.when}</small>${b.story.split('\n').map((l) => `<p>${l}</p>`).join('')}<ul><li>${icon('rank')}<span>${b.gift}</span></li>${powersOf(b)}<li>${icon('relic')}<span><b>Relíquia: ${b.relic.name}.</b> ${b.relic.what}. Está escondida longe da base.</span></li><li>${icon('omen')}<span><b>Evento: ${b.event.name}.</b> Você é avisado um dia antes.</span></li></ul>`;
  }
  function listBattles() {
    $('generals').innerHTML = ORDER.map((id) => `<button data-battle="${id}"><img src="${face(id)}" alt=""><b>${BATTLES[id].title}</b><small>${BATTLES[id].style}</small></button>`).join('');
    $('teams').innerHTML = [0, 1].map((p) => `<h3${p ? ' class="other"' : ''} style="--team:${TEAM[p]}">${PLAYER[p]}</h3><div class="side${p ? ' other' : ''}" style="--team:${TEAM[p]}">${ORDER.map((id) => `<button data-player="${p}" data-battle="${id}"><img src="${face(id)}" alt=""><b>${BATTLES[id].title.split(',')[0]}</b></button>`).join('')}</div>`).join('') + `<h3>Campo de batalha</h3><div id="lands" class="pick">${ORDER.map((id) => `<button data-battle="${id}">${BATTLES[id].place}</button>`).join('')}</div>`;
    for (const c of document.querySelectorAll('#generals button, #lands button')) c.onclick = () => { hear('tap'); showBattle(+c.dataset.battle); };
    for (const c of document.querySelectorAll('#teams .side button')) c.onclick = () => { hear('tap'); team[c.dataset.player] = +c.dataset.battle; showBattle(picked); };
    for (const c of document.querySelectorAll('#modes button')) c.onclick = () => { hear('tap'); mode = +c.dataset.mode; showBattle(picked); };
    for (const c of document.querySelectorAll('#place button')) c.onclick = () => { hear('tap'); remote = c.dataset.far === '1'; showBattle(picked); };
    showBattle(picked);
  }

  // --- Two in different places ---
  let line = null, asked = 0, unread = false; const TITLE = document.title;
  /// Ends the connection; the match waits in the service.
  function hangUp() {
    asked++; line?.close(); line = null; net = null; unread = false; document.title = TITLE; $('wire').hidden = true; $('skip').hidden = true; skipping = units.hurry = false;
    if (new URLSearchParams(location.search).has('partida')) history.replaceState(null, '', location.pathname);
  }
  const linkTo = (code) => `${location.origin}${location.pathname}?partida=${code}`;
  /// A sheet beside the choices with news of the match: what it says, then what can be done.
  function sheet(title, text, ...parts) {
    panel(null); const box = $('room'), h = document.createElement('h2'); h.textContent = title;
    box.replaceChildren(h, ...text.split('\n').map((l) => { const p = document.createElement('p'); p.textContent = l; return p; }), ...parts); box.hidden = false;
  }
  const push = (name, run, main) => { const b = document.createElement('button'); b.textContent = name; b.className = main ? 'main' : ''; b.onclick = () => { hear('tap'); run(b); }; return b; };
  const row = (...parts) => { const d = document.createElement('div'); d.className = 'row'; d.append(...parts); return d; };
  const NEWS = {
    missing: ['Partida não encontrada', 'Confira o código com seu amigo. Uma partida some depois de um mês sem ninguém jogar.'],
    full: ['Partida cheia', 'Já tem duas pessoas nesta partida. Se uma delas é você, abra o link no mesmo navegador em que começou.'],
    elsewhere: ['Aberta em outra janela', 'Você abriu esta partida em outra janela, e ela continua por lá.'],
    old: ['O jogo mudou', 'Uma versão nova do jogo saiu depois que esta partida começou, e as regras já não são as mesmas. Comecem uma nova.'],
    apart: ['As telas não batem', 'O que você vê ficou diferente do que o serviço guardou. Volte à partida para acertar.'],
  };
  function trouble(code) {
    const at = net?.code ?? line?.code; if (['missing', 'old'].includes(code) && at) book.drop(at);
    const [title, text] = NEWS[code] ?? ['Algo deu errado', `O serviço não aceitou o pedido (${code}).`]; if (world.filming) world.cut(); cover('Última Alvorada', STORY); sheet(title, text);
  }
  async function invite(easy) {
    const token = newToken(), n = ++asked; sheet('Criando a partida', 'Só um instante.');
    try {
      const code = await createRoom({ mode, easy, battle: picked, seed: seed(), host: team[0], rules: rules.edition, token });
      book.put(code, { token, shown: 0 }); if (n === asked) join(code);
    } catch (e) { console.warn(e); if (n === asked) sheet('Sem conexão', 'O serviço de partidas não respondeu. Confira a internet e tente de novo.', row(push('Tentar de novo', () => invite(easy), true))); }
  }
  /// Goes to a match by its code, as whoever this browser already is there or as a guest.
  function join(code) {
    hangUp(); const kept = book.all()[code]?.token, token = kept ?? newToken(); history.replaceState(null, '', `?partida=${code}`);
    sheet('Procurando a partida', `Código ${code}.`);
    const link = createLink({ url: `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/rooms/${code}`, token, on: {
      state(up) { if (line !== link) return; if (net) wire(); else if (!up) sheet('Sem conexão', 'Tentando de novo.'); },
      room(m) { if (line !== link) return; if (!kept) book.put(code, { token, shown: book.all()[code]?.shown ?? 0 }); if (net) { wire(); return; } if (m.room.hosts[1] === null) lobby(code); else enter(code, link); },
      invite(room) { if (line === link) greet(room, link); },
      orders() { if (line === link && net) arrived(); },
      here(who) { if (line === link && net) { net.here = who; wire(); } },
      shout(from, i) { if (line === link && net) listen(from, i); },
      error(code) { if (line === link) trouble(code); },
    } });
    line = link; link.code = code;
  }
  function lobby(code) {
    const at = document.createElement('input'); at.readOnly = true; at.value = linkTo(code); at.setAttribute('aria-label', 'Link da partida'); at.onfocus = () => at.select();
    const copy = push('Copiar link', async (b) => { try { await navigator.clipboard.writeText(at.value); } catch { at.select(); document.execCommand('copy'); } b.textContent = 'Copiado'; setTimeout(() => { b.textContent = 'Copiar link'; }, 1600); }, true);
    const wait = document.createElement('p'); wait.className = 'wait'; wait.textContent = 'Esperando seu amigo entrar';
    sheet('Partida criada', `Mande este link ao seu amigo. Se preferir, passe só o código: ${code}.\nA partida começa quando ele entrar. Você pode fechar a página e voltar depois.`, at, row(copy), wait);
  }
  /// The guest sees what they were invited to and picks a commander.
  function greet(room, link) {
    if (room.rules !== rules.edition) { trouble('old'); return; }
    let mineNow = team[0]; const b = BATTLES[room.battle], faces = document.createElement('div'); faces.className = 'side'; faces.style.setProperty('--team', TEAM[1]);
    faces.innerHTML = ORDER.map((id) => `<button data-battle="${id}"><img src="${face(id)}" alt=""><b>${BATTLES[id].title.split(',')[0]}</b></button>`).join('');
    const mark = () => { for (const c of faces.children) c.setAttribute('aria-pressed', +c.dataset.battle === mineNow); }; for (const c of faces.children) c.onclick = () => { hear('tap'); mineNow = +c.dataset.battle; mark(); }; mark();
    const h = document.createElement('h3'); h.textContent = 'Seu comandante'; const [name, how] = RULES[room.mode];
    sheet(room.mode === MODE.DUEL ? 'Você foi desafiado' : 'Pediram sua ajuda', `${name}, em ${b.place}${room.easy ? ', no fácil' : ''}. ${room.mode === MODE.DUEL ? 'Seu rival' : 'Seu aliado'} joga com ${BATTLES[room.hosts[0]].title} e começa.\n${how}`, h, faces, row(push('Entrar na partida', (x) => { x.disabled = true; link.sit(mineNow); setTimeout(() => { x.disabled = false; }, 3000); }, true)));
  }
  const watched = () => book.put(net.code, { shown: net.applied });
  /// What everyone did and who fell goes in the book from the orders themselves, so both screens tell the same names.
  function chronicle(before, events, after) {
    const at = new Map([...after.units, ...before.units].map((u) => [u.id, { ...u, rank: rankOf(u) }])); let actor = null;
    for (const e of events) {
      const u = at.get(e.unit);
      if (e.type === 'die') { const by = at.get(actor); if (!u) continue; if (isPerson(u)) people.fall(u, graveOf(u.cell), before.turn, u.rank); else if (by && isPerson(by) && isUndead(u.kind)) people.kill(by); continue; }
      if (e.type === 'step' && u) u.cell = e.other; if (e.type === 'promote' && u) u.rank = e.amount; actor = e.unit;
    }
    for (const u of after.units) if (isPerson(u)) people.who(u);
  }
  /// Gives the next order of the list to the rules. Null when the two screens would not agree.
  function follow() {
    const [order, mark] = net.link.log[net.applied], before = rules.game(viewer), events = rules.run(order);
    if (!events || markOf(rules.bytes()) !== mark) return null;
    net.applied++; const after = rules.game(viewer); record(before, events, after); chronicle(before, events, after); return { events, after };
  }
  function enter(code, link) {
    const { room, seat } = link; lesson.stop();
    if (room.rules !== rules.edition) { trouble('old'); return; }
    rules.startPair(room.seed, room.easy, room.battle, room.mode, room.hosts[0], room.hosts[1]);
    net = { code, link, seat, applied: 0, here: [true, true] }; viewer = seat; readGame();
    if (game.battle !== battle || !pictures) setBattle(game.battle); people.open(game, true); chronicle(game, [], game);
    const shown = Math.min(book.all()[code]?.shown ?? 0, link.log.length); while (net.applied < shown) if (!follow()) { trouble('apart'); return; }
    const isNew = !link.log.length; open(isNew, isNew); $('shouts').replaceChildren(...SHOUTS[game.mode].map((line, i) => { const b = document.createElement('button'); b.textContent = line; b.onclick = () => { b.blur(); shout(i); }; return b; })); $('shouts').hidden = true; $('wire').hidden = false;
    begin(); look(viewer); if (game.status !== 'playing') { finish(); return; }
    if (net.applied === link.log.length) banner(`${game.now === viewer ? 'Sua vez' : `Vez do ${game.mode === MODE.DUEL ? 'rival' : 'aliado'}`}\n${isNew ? (game.mode === MODE.DUEL ? 'Derrube a base do outro. O Portal, no meio, manda nos mortos' : 'A mesma base, dois exércitos') : ''}`, isNew ? 5 : 2);
    welcome(); arrived();
  }
  /// The turn may have come while this page was hidden: the tab's title says so.
  function arrived() {
    const turn = net.link.log.filter(([o]) => o[0] === 'endTurn').length % 2;
    if (document.hidden && turn === viewer && net.applied < net.link.log.length && !unread) { unread = true; document.title = 'Sua vez! Última Alvorada'; sound.play('turn', 0); }
    catchUp();
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && unread) { unread = false; document.title = TITLE; } });
  /// Plays out what the other player did, as it comes.
  async function catchUp() {
    const here = net; if (busy || !here || here.applied >= here.link.log.length) return;
    busy = true; let ended = false;
    try {
      while (net === here && here.applied < here.link.log.length) {
        if (!skipping && here.link.log.length - here.applied > 2) { $('skip').textContent = 'Pular'; $('skip').hidden = false; $('skip').onclick = () => { skipping = units.hurry = true; $('skip').hidden = true; }; }
        hud.threats = new Map(); hud.ready = new Set(); paint();
        const step = follow(); if (!step) { trouble('apart'); return; }
        await show(step.events.filter((e) => e.type !== 'pass'), step.after); if (net !== here) return;
        watched(); refresh(); world.setHour(HOURS[phase(game.turn)]); ended = game.status !== 'playing'; if (ended) break;
      }
    } catch (e) { fail(e); return; } finally { if (net === here || !net) { skipping = units.hurry = false; $('skip').hidden = true; $('skip').textContent = 'Pular para o meu turno'; } }
    busy = false; refresh(); if (ended) { finish(); return; }
    if (game.now === viewer && !$('banner').classList.contains('on')) { hear('turn'); banner('Sua vez', 1.6); }
  }
  /// One line under the player's name: whose turn it is, or what is wrong with the connection.
  function wire() {
    if (!net) return; const other = game.mode === MODE.DUEL ? 'rival' : 'aliado', away = !net.here[1 - viewer];
    $('line').textContent = !net.link.up ? 'Sem conexão. Tentando de novo' : away ? `O ${other} saiu. A partida espera por ele` : game.now === viewer ? 'Sua vez' : `Vez do ${other}`;
    $('line').className = !net.link.up ? 'bad' : away ? 'away' : ''; $('shout').disabled = !net.link.up || away;
  }
  function voice(from, i) {
    const line = SHOUTS[game.mode][i]; if (!line) return; const { host } = game.camps[from], kind = BATTLES[host].leader;
    const u = [...units.all.values()].find((x) => x.kind === kind && x.owner === from && !x.hidden); if (u) hud.say(u, line); sound.say(voiceOf(kind, host), line, u ? side3(u.root.position) : 0, { main: true }); lastTalk = performance.now();
    return line;
  }
  let heardTimer = 0;
  function shout(i) { $('shouts').hidden = true; if (!net) return; net.link.shout(i); voice(viewer, i); $('shout').disabled = true; setTimeout(wire, 1600); }
  function listen(from, i) { const line = voice(from, i); if (!line) return; $('heard').textContent = `${BATTLES[game.camps[from].host].title}: ${line}`; $('heard').style.setProperty('--team', TEAM[from]); $('heard').hidden = false; clearTimeout(heardTimer); heardTimer = setTimeout(() => { $('heard').hidden = true; }, 4500); }
  $('shout').onclick = () => { $('shout').blur(); hear('tap'); $('shouts').hidden = !$('shouts').hidden; };
  $('back').onclick = () => { const code = book.last(); if (code) join(code); };
  $('code').onsubmit = (e) => { e.preventDefault(); const code = codeOf($('code').elements.code.value); if (code) join(code); else { hear('refuse'); $('code').elements.code.focus(); } };

  // --- Graphics ---
  const settings = createSettings((g) => { world.setGraphics(g); life.set(g); far?.set(g); if (game) sound.setRain(world.weather === 'rain' && g.weather); });
  function showSettings() {
    for (const b of document.querySelectorAll('#presets button')) b.setAttribute('aria-pressed', settings.auto ? b.dataset.preset === 'auto' : settings.preset === b.dataset.preset);
    for (const c of document.querySelectorAll('#switches input')) c.checked = settings.now[c.name];
    for (const b of document.querySelectorAll('#sharp button')) b.setAttribute('aria-pressed', settings.now.sharp === +b.dataset.sharp);
  }
  $('switches').innerHTML = SWITCHES.map(([k, name]) => `<label><input type="checkbox" name="${k}">${name}</label>`).join('');
  for (const b of document.querySelectorAll('#presets button')) b.onclick = () => { if (b.dataset.preset === 'auto') settings.follow(); else settings.set(PRESETS[b.dataset.preset]); showSettings(); };
  for (const c of document.querySelectorAll('#switches input')) c.onchange = () => { settings.set({ [c.name]: c.checked }); showSettings(); };
  for (const b of document.querySelectorAll('#sharp button')) b.onclick = () => { settings.set({ sharp: +b.dataset.sharp }); showSettings(); };
  // A machine that cannot keep up gets lighter graphics once, unless the player already chose.
  world.onSlow = () => { if (!settings.auto || settings.now.limit) return; settings.follow(settings.now.smooth ? 'medium' : 'light'); showSettings(); if (!$('game').hidden) banner('Gráficos mais leves\nMude em Menu, Configurações', 3); };
  showSettings();

  setBattle(1); listBattles();
  rules.start(seed(), false, 1); open(false); world.setSeen(null, true); world.overview(); const called = codeOf(location.search); cover('Última Alvorada', STORY); if (called) join(called);
  window.alvorada = { people, life, settings, world, sound, lesson, get frames() { return world.frames; }, get busy() { return busy; }, get net() { return net; }, rules, click, order: (...o) => act(o), get game() { return game; }, get selected() { return selected; }, get threats() { return [...hud.threats]; }, figures: units.all, screenOf: (i) => world.toScreen(world.place(i)) };
}
start().catch(fail);
