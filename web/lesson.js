// The guided first match. Each step waits for the player to do it for real; nothing is simulated.
import { KIND, CHOICE, SIDE, NONE } from './rules.js';
import { T } from './world.js';

/// `see` gives the present: { game, selected, hiring, options, spots, busy, threats, near(cells, from) }.
export function createLesson({ box, see, beacon, sound, onEnd }) {
  const unit = (s, kind) => s.game.units.find((u) => u.kind === kind);
  const tile = (kind) => `.hire[data-kind="${kind}"]`;
  const count = (s, kind) => s.game.units.filter((u) => u.kind === kind).length;
  // `say` returns the text and where to point: a cell on the map or a button.
  const steps = [
    { name: 'O mapa', ask: true, say: () => ['Arraste para mover a câmera. A roda do mouse aproxima, e o botão direito gira.'] },
    { name: 'Trabalhadores', say: (s) => {
      const w = unit(s, KIND.WORKER);
      return s.selected === w?.id ? ['Eles colhem sozinhos. Mande este cortar madeira: clique na floresta marcada.', { cell: s.near((c) => s.game.map.tiles[c] === T.FOREST && !s.game.units.some((u) => u.cell === c), w.cell) }]
        : ['Este trabalhador colhe ouro. Clique nele.', { cell: w?.cell }];
    }, done: (s) => s.game.units.some((u) => u.kind === KIND.WORKER && u.order !== NONE && s.game.map.tiles[u.order] === T.FOREST) },
    { name: 'Recrutar', say: (s) => s.hiring === KIND.WORKER ? ['As casas verdes ao lado da sede estão livres. Clique em uma.', { cell: s.near((c) => s.spots?.[c], s.base) }]
      : ['Mais trabalhadores pagam o exército. Clique no ícone do trabalhador.', { button: tile(KIND.WORKER) }], done: (s) => count(s, KIND.WORKER) > 2 },
    { name: 'Atacar', say: (s) => {
      const me = unit(s, KIND.SWORD), foe = s.game.units.find((u) => s.sideOf(u.kind) === SIDE.UNDEAD && s.shown(u));
      if (s.selected !== me?.id) return ['Um morto se aproxima. Clique no homem de armas.', { cell: me?.cell }];
      return s.options?.choice[foe?.cell] === CHOICE.ATTACK ? ['Vermelho é quem ele alcança. Clique no morto: ele anda até lá e ataca.', { cell: foe.cell }] : ['Ele não alcança daqui. Clique em uma casa azul para chegar perto, ou encerre o turno.', {}];
    }, done: (s) => s.game.kills > 0 || s.game.units.some((u) => s.sideOf(u.kind) === SIDE.UNDEAD && u.hp < u.maxHp) || !unit(s, KIND.SWORD) },
    { name: 'Sem sorte, sem surpresa', ask: true, say: () => ['As setas vermelhas mostram quem será atacado se você encerrar o turno agora, e o número é o dano exato. Quem luta ganha experiência e sobe de patente.'] },
    { name: 'Joana d’Arc', say: (s) => ['Ela comanda e tem três poderes. Clique nela para ver.', { cell: unit(s, KIND.JOAN)?.cell }], done: (s) => s.selected === unit(s, KIND.JOAN)?.id || !unit(s, KIND.JOAN) },
    { name: 'Os poderes', ask: true, say: () => ['Estandarte fortalece e protege quem está perto. Avante! faz os seus agirem de novo. Os dois usam a ação dela. Milagre acontece sozinho, uma vez, quando ela for cair.', { button: '#powers' }] },
    { name: 'Construir', say: (s) => s.hiring === KIND.TORCH ? ['Escolha uma casa verde. Mais para o leste, ela mostra mais.', { cell: s.near((c) => s.spots?.[c], (unit(s, KIND.SWORD) ?? unit(s, KIND.JOAN))?.cell ?? s.base) }]
      : ['A névoa esconde os mortos, e uma tocha a afasta. Clique no ícone da tocha.', { button: tile(KIND.TORCH) }], done: (s) => count(s, KIND.TORCH) > 0 },
    { name: 'Estradas', ask: true, say: () => ['O ouro daqui acaba cedo, e as minas distantes têm mais. Uma estrada leva até lá na metade do tempo, e uma torre ao lado protege quem passa.', { button: '#buildings .tile[aria-label="Estrada"]' }] },
    { name: 'Terra alta', ask: true, say: (s) => ['Subir gasta o turno inteiro, para você e para eles. De cima se bate mais forte e se enxerga mais longe.', { cell: s.near((c) => s.game.map.tiles[c] === T.HILL, s.base) }] },
    { name: 'Encerrar o turno', say: () => ['Quando terminar, passe a vez. Os trabalhadores colhem, as torres atiram, e então os mortos agem.', { button: '#end' }], done: (s) => s.game.turn > 1 },
    { name: 'Agora é com você', ask: true, last: true, say: () => ['A primeira horda se levantou no leste. Resista por cinco dias. No último entardecer, William Glasdale sai do rio.'] },
  ];
  let at = -1, lit = null;
  const [head, text, next, skip] = ['h2', 'p', '.next', '.skip'].map((q) => box.querySelector(q));

  function point(to) {
    beacon(to?.cell ?? -1);
    const b = to?.button ? document.querySelector(to.button) : null;
    if (b !== lit) { lit?.classList.remove('beckon'); b?.classList.add('beckon'); lit = b; }
  }
  function stop() { if (at < 0) return; at = -1; point(null); box.hidden = true; onEnd(); }
  function advance() { at++; sound('select'); if (at >= steps.length) { stop(); return; } update(); }
  /// Called whenever anything on screen changes.
  function update() {
    if (at < 0) return;
    const s = see();
    if (s.game.status !== 'playing') { stop(); return; }
    if (s.busy) { point(null); return; }
    const step = steps[at];
    if (step.done?.(s)) { advance(); return; }
    const [words, to] = step.say(s);
    head.textContent = step.name; text.textContent = words; box.querySelector('small').textContent = `${at + 1} de ${steps.length}`;
    next.hidden = !step.ask; next.textContent = step.last ? 'Jogar' : 'Continuar'; skip.hidden = !!step.last; box.hidden = false;
    point(to);
  }
  next.onclick = () => { next.blur(); advance(); };
  skip.onclick = () => { skip.blur(); stop(); };
  return { start() { at = 0; update(); }, stop, update, get step() { return at; } };
}
