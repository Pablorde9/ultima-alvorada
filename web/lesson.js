// The guided first match. Each step waits for the player to do it for real; nothing is simulated.
import { KIND, CHOICE, SIDE, NONE, GATE, isLeader } from './rules.js';
import { T } from './world.js';

/// `see` gives the present: { game, selected, hiring, options, spots, busy, threats, near(cells, from) }.
export function createLesson({ box, see, beacon, sound, onEnd }) {
  const unit = (s, kind) => s.game.units.find((u) => u.kind === kind);
  const tile = (kind) => `.hire[data-kind="${kind}"]`;
  const count = (s, kind) => s.game.units.filter((u) => u.kind === kind).length;
  const ROAD = '#buildings .tile[aria-label="Estrada"]';
  /// Whether some mine can get a road with the wood there is, or the player is already choosing one.
  const canPave = (s) => s.paving || !document.querySelector(ROAD)?.disabled;
  // `say` returns the text and where to point: a cell on the map or a button.
  const course = [
    { name: 'O mapa', ask: true, say: () => ['Ande pelo mapa com as setas do teclado, ou arraste com o mouse. A roda aproxima, e o botão direito gira.'] },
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
    { name: 'Estradas', ask: (s) => !canPave(s), say: (s) => !canPave(s) ? ['O ouro daqui acaba cedo, e as minas distantes têm mais. Uma estrada leva até lá na metade do tempo. Ela é paga em madeira.', { button: ROAD }]
      : s.paving ? ['Cada mina mostra o preço da estrada até ela. Clique em uma que você possa pagar.', { cell: s.near((c) => s.paving[c] && s.paving[c] <= s.game.wood && s.game.map.tiles[c] === T.MINE, s.base) }]
        : ['O ouro daqui acaba cedo, e as minas distantes têm mais. Com uma estrada, os seus andam o dobro. Clique no ícone da estrada.', { button: ROAD }], done: (s) => s.game.roads.some(Boolean) },
    { name: 'Casas e torres', ask: true, say: () => ['Cabem 8 pessoas no exército, e cada casa abre lugar para mais 4. Torres atiram sozinhas, e trabalhadores perto de uma sofrem menos dano: ponha uma ao lado da estrada.', { button: tile(KIND.HOUSE) }] },
    { name: 'Terra alta', ask: true, say: (s) => ['Subir gasta o turno inteiro, para você e para eles. De cima se bate mais forte e se enxerga mais longe.', { cell: s.near((c) => s.game.map.tiles[c] === T.HILL, s.base) }] },
    { name: 'O que o mapa esconde', ask: true, say: () => ['Nas batalhas há uma relíquia escondida longe da base: explore, e um soldado pega ao parar em cima. No terceiro ou no quarto dia algo muda no campo, com aviso na véspera.'] },
    { name: 'Encerrar o turno', say: () => ['Quando terminar, passe a vez. Os trabalhadores colhem, as torres atiram, e então os mortos agem.', { button: '#end' }], done: (s) => s.game.turn > 1 },
    { name: 'Agora é com você', ask: true, last: true, say: () => ['A primeira horda se levantou no leste. Resista por cinco dias. No último entardecer, William Glasdale sai do rio.'] },
  ];
  // What a first match shows, whoever it is against: a few words each, and the player can play meanwhile.
  const own = (s, fits) => s.game.units.find((u) => u.owner === s.game.me && s.sideOf(u.kind) === SIDE.PEOPLE && fits(u.kind));
  const PARTS = {
    basics: [
      { name: 'O mapa', say: () => ['Ande com as setas do teclado, ou arraste com o mouse. A roda aproxima, e o botão direito gira.'] },
      { name: 'Seu exército', say: (s) => ['Clique em quem tem um losango amarelo. Azul é onde dá para andar, vermelho é quem dá para atacar. Seu comandante também tem três poderes.', { cell: own(s, isLeader)?.cell }] },
      { name: 'Ouro e madeira', say: (s) => ['Os trabalhadores colhem sozinhos. Para mudar onde um trabalha, clique nele e depois em uma mina ou floresta.', { cell: own(s, (k) => k === KIND.WORKER)?.cell }] },
      { name: 'Recrutar e construir', say: () => ['Fica tudo aqui embaixo. Casas aumentam o exército, estradas levam às minas distantes, e torres protegem o caminho.', { button: '#buildings' }] },
      { name: 'Os mortos', say: () => ['Não há sorte. As setas vermelhas mostram quem será atacado no fim do turno, e com quanto dano. À noite eles correm mais.', { button: '#threat' }] },
    ],
    coop: [{ name: 'Juntos', say: () => ['A sede é dos dois, e o ouro e a madeira são de cada um. Os mortos só se movem depois que os dois encerram o turno.'] }],
    duel: [{ name: 'O duelo', say: () => ['Vence quem derrubar a base do outro. No meio fica o Portal dos Mortos: quem tiver gente nele, sozinho, manda todos os mortos contra o rival.', { cell: GATE[0] }] }],
    end: [{ name: 'Sua vez de jogar', last: true, say: () => ['Quando terminar o que quer fazer, encerre o turno. Para aprender com calma, há um tutorial no menu.', { button: '#end' }] }],
  };
  let at = -1, lit = null, steps = course, parts = null;
  const [head, text, next, skip] = ['h2', 'p', '.next', '.skip'].map((q) => box.querySelector(q));

  function point(to) {
    beacon(to?.cell ?? -1);
    const b = to?.button ? document.querySelector(to.button) : null;
    if (b !== lit) { lit?.classList.remove('beckon'); b?.classList.add('beckon'); lit = b; }
  }
  function stop() { if (at < 0) return; at = -1; point(null); box.hidden = true; onEnd(parts); }
  function advance() { at++; sound('select'); if (at >= steps.length) { stop(); return; } update(); }
  /// Called whenever anything on screen changes.
  function update() {
    if (at < 0) return;
    const s = see();
    if (s.game.status !== 'playing' || parts && s.game.turn > 6) { stop(); return; }
    if (s.busy) { point(null); return; }
    const step = steps[at];
    if (step.done?.(s)) { advance(); return; }
    const [words, to] = step.say(s);
    head.textContent = step.name; text.textContent = words; box.querySelector('small').textContent = `${at + 1} de ${steps.length}`;
    next.hidden = !parts && !(typeof step.ask === 'function' ? step.ask(s) : step.ask); next.textContent = step.last ? (parts ? 'Entendi' : 'Jogar') : 'Continuar'; skip.textContent = parts ? 'Pular' : 'Pular tutorial'; skip.hidden = !!step.last; box.hidden = false;
    point(to);
  }
  next.onclick = () => { next.blur(); advance(); };
  skip.onclick = () => { skip.blur(); stop(); };
  function begin(list, which) { steps = list; parts = which; at = 0; update(); }
  return {
    start() { begin(course, null); },
    /// Shows the parts named, one card at a time.
    tour(which) { begin([...which, 'end'].flatMap((p) => PARTS[p]), which); },
    stop, update, get step() { return at; },
  };
}
