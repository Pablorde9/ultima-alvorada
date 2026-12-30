// Who the soldiers are: a name, a quirk, what they did and where they fell. The rules know nothing of it.
import { KIND } from './rules.js';

const KEEP = 'ultima-alvorada-gente';
const NAMES = [
  { all: ['Guilherme', 'Henrique', 'Tomás', 'Nicolau', 'Estêvão', 'Raul', 'Gui', 'Beltrão', 'Godofredo', 'Colin', 'Perrin', 'Jaquet', 'Robin', 'Gervásio', 'Martin', 'Oliver', 'Simão', 'Thibaut', 'Alain', 'Bernardo', 'Gauthier', 'Denis', 'Lourenço', 'Mateus'],
    [KIND.SWORD]: ['João de Metz', 'Beltrão de Poulengy', 'João d’Aulon', 'Raimundo', 'Luís de Coutes', 'Pedro d’Arc', 'João d’Arc', 'Colin', 'Gauthier', 'Thibaut', 'Robin', 'Perrin', 'Martin', 'Denis', 'Gervásio', 'Alain'], [KIND.KNIGHT]: ['La Hire', 'Poton de Xaintrailles', 'João de Dunois', 'Florent d’Illiers', 'Ambrósio de Loré', 'Raul de Gaucourt', 'Luís de Culant', 'Beltrão'],
    [KIND.HEALER]: ['Isabel', 'Margarida', 'Catarina', 'Mengette', 'Hauviette', 'Carlota', 'Perrette', 'Agnès'] },
  { all: ['Agatão', 'Aristeu', 'Báquio', 'Calístrato', 'Cleandro', 'Demétrio', 'Dífilo', 'Euríloco', 'Glauco', 'Hegéloco', 'Iolau', 'Leandro', 'Licas', 'Menandro', 'Nicias', 'Onésimo', 'Parmênio', 'Pausânias', 'Polemon', 'Simias', 'Sópolis', 'Teócrito', 'Timandro', 'Xantipo', 'Zópiro'],
    [KIND.COMPANION]: ['Clito', 'Heféstion', 'Ptolomeu', 'Seleuco', 'Lisímaco', 'Pérdicas', 'Crátero', 'Leonato', 'Filotas', 'Peucestas', 'Ceno', 'Nicanor'], [KIND.ARCHER]: ['Euríbotas', 'Ombrion', 'Antíoco', 'Clearco', 'Minos', 'Creteu', 'Idas', 'Nearco', 'Taleu', 'Rádamo'], [KIND.HEALER]: ['Filipe de Acarnânia', 'Critóbulo', 'Critodemo', 'Dracon', 'Podalírio', 'Alexipo'] },
  { all: ['Tito', 'Marco', 'Lúcio', 'Públio', 'Quinto', 'Sexto', 'Gaio', 'Décimo', 'Aulo', 'Sérvio', 'Espúrio', 'Mânio', 'Víbio', 'Numério', 'Ápio', 'Póstumo', 'Rufo', 'Varrão', 'Crispo', 'Galo', 'Tibério', 'Cneu', 'Flávio', 'Silvano'],
    [KIND.LEGIONARY]: ['Tito Pulo', 'Lúcio Voreno', 'Sexto Báculo', 'Gaio Crastino', 'Marco Tito', 'Públio Valério', 'Quinto Lucânio', 'Aulo Granônio', 'Décimo Bruto', 'Lúcio Rufo', 'Sérvio Galba', 'Mânio Crispo', 'Tito Balvêncio', 'Gaio Varrão', 'Marco Silvano', 'Numério Póstumo'],
    [KIND.BALLISTA]: ['Vitrúvio', 'Mamurra', 'Minídio', 'Cornélio', 'Aurélio', 'Balbo', 'Fabro', 'Sílio'], [KIND.ARCHER]: ['Creteu', 'Idas', 'Bomílcar', 'Gauda', 'Aderbal', 'Micipsa', 'Taleu', 'Hiempsal', 'Massiva', 'Minos'], [KIND.HEALER]: ['Eudemo', 'Nicão', 'Cleofanto', 'Glicão', 'Tessalo', 'Árquias'] },
  { all: ['Bogorchu', 'Boroqul', 'Chilaun', 'Muqali', 'Jelme', 'Jebe', 'Subutai', 'Kublai', 'Qasar', 'Belgutei', 'Temuge', 'Shiqi', 'Dodai', 'Altan', 'Daritai', 'Sorqan', 'Toghrul', 'Batu', 'Temur', 'Bayan', 'Chagan', 'Esen', 'Ganbat', 'Tolun'],
    [KIND.RIDER]: ['Jebe, a Flecha', 'Qasar', 'Subutai', 'Jelme', 'Degei', 'Quduz', 'Esen', 'Batu', 'Tolun', 'Ganbat', 'Chagan', 'Bayan', 'Arqai', 'Sukegei', 'Taqai', 'Yisun'],
    [KIND.LANCER]: ['Muqali', 'Bogorchu', 'Boroqul', 'Chilaun', 'Jurchedei', 'Quyildar', 'Naya', 'Temur', 'Altan', 'Buqa'], [KIND.HEALER]: ['Alaqa', 'Sorqaqtani', 'Narin', 'Altani', 'Qutulun', 'Checheg', 'Oyun', 'Sarnai'] },
  { all: ['Caradoc', 'Brennus', 'Cunoval', 'Togo', 'Adminius', 'Vellocato', 'Dubnovelo', 'Tasciovano', 'Andoco', 'Antédio', 'Esuprasto', 'Segovax', 'Taximágulo', 'Lugotorix', 'Cingetorix', 'Mandubrácio', 'Verica', 'Commios', 'Epático', 'Aesu', 'Ecen', 'Saeno', 'Venutio', 'Prasto'],
    [KIND.HEALER]: ['Senuna', 'Vindela', 'Brica', 'Verbeia', 'Sulis', 'Nemeta', 'Coventina', 'Rosmerta'] },
];
const QUIRKS = [
  ['Largou de falar palavrão porque Joana pediu. Está sofrendo.', 'Passou meses comendo pão de cerco e agora sonha com queijo.', 'Diz que viu uma borboleta pousar no estandarte.', 'Sabe remar, mas ninguém perguntou.', 'Prometeu uma vela a cada santo que lembrou.', 'Atravessou metade da França por estradas inimigas e gostou.', 'Guarda uma pedra de canhão que caiu ao lado da cama dele.', 'Aposta que o vento do Loire vira de novo.', 'Tem um primo do outro lado do rio.', 'Jura que não chorou na chegada de Joana.', 'Canta no coro da catedral, alto e atrasado.', 'Quer voltar para a vinha antes da poda.', 'Aprendeu a xingar em inglês durante o cerco.', 'Nunca tinha visto uma armadura branca de perto.'],
  ['Marchou de Pela até aqui e reclamou só uma vez.', 'Guarda azeitonas no elmo.', 'Jura que viu Aquiles em sonho.', 'Sabe metade da Ilíada. A metade errada.', 'Prometeu à mãe uma tapeçaria persa.', 'Deve um cavalo a Ptolomeu.', 'Dormiu durante o discurso de Alexandre.', 'Tem uma vinha em Anfípolis e saudade dela.', 'Coleciona moedas com a cara de Dario.', 'Nadou o Tigre sem saber nadar.', 'Diz que o eclipse foi culpa dele.', 'Escreve o nome em todo muro que encontra.', 'Trocou o jantar por um par de sandálias.', 'Nunca perdeu nos dados, e ninguém acha isso normal.'],
  ['Cavou quinze quilômetros de vala e conta para todo mundo.', 'Terminou a muralha. Aí César pediu outra.', 'Escreve cartas para a mãe em Cápua.', 'Diz que já viu César sorrir. Ninguém acredita.', 'Conta os dias para receber o soldo.', 'Troca vinho por meias.', 'Perdeu as sandálias na Britânia.', 'Quer uma terrinha e duas cabras.', 'Cruzou o Reno por uma ponte que ajudou a fazer.', 'Fala latim, grego e palavrão gaulês.', 'Jura que não foi ele que dormiu na guarda.', 'Tem mais medo do centurião que dos mortos.', 'Deu nome à própria pá.', 'Acha que duas muralhas é pouco.'],
  ['Aprendeu a cavalgar antes de andar. Literalmente.', 'Tem cinco cavalos e fala mais com eles que com gente.', 'Diz que acerta uma marmota a duzentos passos. Dormindo, talvez.', 'Carrega carne seca debaixo da sela.', 'Já dormiu a galope. Duas vezes, só hoje.', 'Canta com duas vozes ao mesmo tempo.', 'Não confia em nada que tenha paredes.', 'Trocou um casaco por um potro e saiu ganhando.', 'Jura que o cavalo entende chinês.', 'Quer voltar a tempo de tosquiar as ovelhas.', 'Guarda uma flecha que já matou três lobos.', 'Achou a muralha dos Jin pequena.', 'Bebe leite de égua e recomenda.', 'Perdeu a conta das luas desde que saiu de casa.'],
  ['Passou cal no cabelo hoje cedo. Não encoste.', 'Diz que o carro de guerra dele tem nome. É segredo.', 'Enterrou as moedas no quintal e já esqueceu onde.', 'Perdeu a fazenda para um veterano romano. Lembra o nome dele.', 'Pintou o braço de azul e agora coça.', 'Acha estrada romana uma coisa muito sem graça.', 'Não paga imposto desde ontem e está radiante.', 'Tem uma lebre de estimação e muito cuidado com ela.', 'Consegue correr em cima da lança do carro. Só conta para todo mundo.', 'Trouxe a avó. Ela luta melhor que ele.', 'Trocou uma vaca por um escudo e acha que perdeu no negócio.', 'Aprendeu uma palavra em latim: não.', 'Fez a trança que está usando. Não ria.', 'Já dormiu na chuva, na lama e no conselho das tribos.'],
];
const day = (turn) => Math.floor((turn - 1) / 6) + 1;

export function createPeople() {
  let book = { key: '', names: {}, fallen: [], story: {} }, seed = 1;
  const pick = (list, taken, n) => { for (let i = 0; i < list.length; i++) { const x = list[(n + i) % list.length]; if (!taken.has(x)) return x; } return `${list[n % list.length]}, o Jovem`; };
  return {
    /// Opens the book of a match; `fresh` starts a new one.
    open(game, fresh) {
      const key = `${game.seed}-${game.battle}-${game.easy}${game.mode ? `-${game.mode}-${game.camps.map((c) => c.host).join('')}` : ''}`; seed = game.seed; book = { key, names: {}, fallen: [], story: {} };
      if (!fresh) try { const kept = JSON.parse(localStorage.getItem(KEEP)); if (kept?.key === key && kept.names && Array.isArray(kept.fallen)) book = { story: {}, ...kept }; } catch { /* they will introduce themselves again */ }
    },
    save() { try { localStorage.setItem(KEEP, JSON.stringify(book)); } catch { /* remembered until the page closes */ } },
    /// The person behind a unit; the same one for the whole match.
    who(u) {
      if (!book.names[u.id]) {
        const lists = NAMES[u.host] ?? NAMES[0], quirks = QUIRKS[u.host] ?? QUIRKS[0], met = Object.values(book.names), n = (u.id * 7 + seed * 13) >>> 0;
        book.names[u.id] = { name: pick(lists[u.kind] ?? lists.all, new Set(met.map((p) => p.name)), n), quirk: pick(quirks, new Set(met.slice(-quirks.length + 1).map((p) => p.quirk)), n), kills: 0 };
      }
      return book.names[u.id];
    },
    kill(u) { this.who(u).kills++; },
    fall(u, cell, turn, rank) { const p = this.who(u); book.fallen.push({ ...p, kind: u.kind, host: u.host, owner: u.owner, cell, day: day(turn), night: (turn - 1) % 6 > 3, rank }); return p; },
    get fallen() { return book.fallen; },
    /// What happened so far, for the summary at the end; written by `record` in main.js.
    get story() { return book.story; },
    /// Everyone met in this match, by number.
    get met() { return book.names; },
  };
}
