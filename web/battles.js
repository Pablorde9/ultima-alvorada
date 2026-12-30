// Everything that changes with the battle but is not a rule: names, texts, colours. By the battle's number in game.blood.
import { KIND } from './rules.js';

/// By power, as in game.blood: name, what it does, colour, reach of the ring.
export const POWERS = [
  ['', '', '#ffd34f', 1], ['Avante!', 'Quem estiver a até 2 casas pode agir de novo', '#ff8a4a', 2], ['A lebre de Andraste', 'Os mortos a até 3 casas se assustam e perdem o próximo turno', '#fff6c8', 3], ['', '', '#a35cff', 1],
  ['Carga dos Companheiros', 'Cavalga até um morto e causa 1 a mais de dano por casa percorrida (até 5). Quem está ao lado do alvo perde o próximo turno. Só antes de andar', '#ffd34f', 1.2],
  ['Martelo e bigorna', 'Todo morto a até 4 casas, com dois ou mais dos seus ao lado dele, sofre 4 de dano', '#8fb4ff', 4],
  ['Testudo', 'Ele e todos os soldados a até 2 casas sofrem 2 a menos de dano até o próximo turno', '#e0584f', 2],
  ['Às máquinas!', 'Torres e balistas a até 4 casas atiram já, além do tiro normal, e toda construção ali recupera 5 de resistência', '#ffb04a', 4],
  ['A reserva de Labieno', 'Um legionário chega ao lado dele, de graça e pronto para lutar', '#ffd34f', 1],
  ['Retirada fingida', 'Mortos a até 4 casas largam tudo para perseguir Gêngis e, no turno seguinte, sofrem 2 a mais de dano. Depois de usar, ele ainda cavalga 3 casas', '#7fb4e6', 4],
  ['Chuva de flechas', 'Todos os arqueiros a até 3 casas atiram já, além do tiro normal', '#ffd34f', 3],
  ['Cavalos de reserva', 'Cavaleiros a até 3 casas que já se moveram ou atacaram podem cavalgar de novo', '#ffb04a', 3],
  ['Estandarte', 'Ela e os seus a até 2 casas causam 1 a mais e sofrem 1 a menos de dano até o próximo turno', '#fff3cf', 2],
  ['Milagre', 'Uma vez por partida, o golpe que derrubaria Joana não a derruba: ela se levanta com 8 de vida', '#ffe07a', 1.5],
  ['Fúria', 'Ela e os seus a até 3 casas causam 2 a mais de dano, mas também sofrem 2 a mais, até o próximo turno', '#ff5a3a', 3],
  ['Terra queimada', 'Põe fogo na mata: inimigos na floresta e construções inimigas a até 4 casas sofrem 4 de dano. A floresta deles vira campo aberto', '#ff8a2a', 4],
];
const NAMES = ['Trabalhador', 'Espadachim', 'Zumbi', 'Arqueiro', 'Cavaleiro', 'Curandeira', 'Corredor', 'Brutamontes', 'Cuspidor', 'Muralha', 'Torre', 'Quartel', 'Casa', 'Tocha', 'Joana d’Arc', 'William Glasdale', 'Falangita', 'Companheiro', 'Alexandre', 'Elefante de guerra', 'Dario III', 'Legionário', 'Balista', 'César', 'Vercingetórix', 'Arqueiro montado', 'Lanceiro da guarda', 'Gêngis Khan', 'Wanyan Jiujin', 'Guerreiro iceno', 'Carro de guerra', 'Boudica', 'Favônio Fácil'];
const ABOUT = ['Minera e corta madeira sozinho', 'Forte e resistente', '', 'Atira de longe, e mais longe ainda das colinas', 'Atravessa o campo em um turno', 'Cura 4 de vida de quem estiver ao lado',
  'Muito rápido e frágil', 'Lento. Causa o dobro de dano em construções', 'Ataca a 2 casas de distância', 'Bloqueia os mortos, mas deixa os seus passarem', 'Atira sozinha no fim do turno. Trabalhadores a até 3 casas dela sofrem 2 a menos de dano', 'Libera cavaleiros e curandeiras, e recruta ao lado', 'Mais 4 lugares no exército (até 4 casas)', 'Afasta a névoa, e os mortos não correm à noite por perto', 'Feridos a até 2 casas dela recuperam 1 de vida por turno. Se cair, volta ao amanhecer', 'Atinge todos ao redor e chama mais mortos.\nO sol só nasce quando ele cair.',
  'A sarissa alcança 2 casas e causa 2 a mais em elefantes e em Dario. Ao lado de outro falangita, sofre 1 a menos', 'Causa até 2 a mais de dano conforme a distância que cavalga', 'Quem luta a até 2 casas dele causa 1 a mais. Cavalgar aumenta o dano. Se cair, volta ao amanhecer', 'Lento. Causa o dobro de dano em construções.\nFalangitas são a resposta', 'Atinge todos ao redor e chama os Imortais.\nO sol só nasce quando ele cair.',
  'Ao lado de uma construção, sofre 1 a menos de dano', 'Alcança 4 casas, mas só atira se não andou no turno', 'Soldados e construções a até 2 casas dele sofrem 1 a menos de dano. Se cair, volta ao amanhecer', 'Atinge todos ao redor, e os mortos perto dele causam 1 a mais.\nO sol só nasce quando ele cair.',
  'Depois de atirar, ainda cavalga até 3 casas', 'Causa 2 a mais de dano em quem já está ferido', 'Cavaleiros que partem de até 2 casas dele andam 2 casas a mais. Se cair, volta ao amanhecer', 'Atinge todos ao redor, e os mortos perto dele sofrem 1 a menos de dano.\nO sol só nasce quando ele cair.',
  'Com dois ou mais inimigos ao lado, causa 1 a mais de dano', 'Se andar 2 casas ou mais e atacar, atropela: quem está ao lado do alvo sofre 2 de dano', 'Os seus que estão feridos, a até 2 casas dela, causam 1 a mais de dano. Se cair, volta ao amanhecer', 'Atinge todos ao redor, e os mortos perto dele andam 1 casa a mais.\nO sol só nasce quando ele cair.'];
const swap = (list, changes) => list.map((x, i) => changes[i] ?? x);
const PLURAL = { [KIND.ZOMBIE]: 'zumbis', [KIND.RUNNER]: 'corredores', [KIND.BRUTE]: 'brutamontes', [KIND.SPITTER]: 'cuspidores' };
const buildings = [KIND.WALL, KIND.TOWER, KIND.HOUSE, KIND.TORCH, KIND.BARRACKS];

export const BATTLES = [
  {
    key: 'orleans', wind: 'leaves', rain: 'Começa a chover sobre o Loire', lastNight: 'A última noite do cerco\nAlguma coisa se mexe no fundo do rio', her: true, leader: KIND.JOAN, foe: KIND.GLASDALE, title: 'Joana d’Arc', place: 'Orléans', when: '7 de maio de 1429', style: 'Proteção',
    story: 'Os ingleses cercavam Orléans havia meses. Joana, com uns 17 anos, levou uma flechada acima do peito no ataque ao forte da ponte e voltou à luta no mesmo dia. O forte caiu.\nO capitão inglês, William Glasdale, despencou no Loire de armadura e se afogou, contou o capelão dela. Hoje o rio devolve o que levou.',
    event: { name: 'Cheia do Loire', soon: 'O rio vai cobrir as pontes. Ninguém atravessa até anoitecer', now: 'O rio cobriu as pontes. Ninguém atravessa até anoitecer', story: 'O capelão de Joana contou que o rio subiu de repente quando ela chegou.' },
    relic: { name: 'Espada de Fierbois', the: 'a espada de Fierbois', what: 'Quem a carrega causa 3 a mais de dano nos mortos', story: 'Joana contou aos juízes que suas vozes disseram onde achar a espada: enterrada na igreja de Santa Catarina, enferrujada, com cinco cruzes.' },
    gift: 'O rio protege a cidade: segure as pontes. Feridos a até 2 casas de Joana recuperam 1 de vida por turno.',
    names: swap(NAMES, { [KIND.SWORD]: 'Homem de armas', [KIND.ZOMBIE]: 'Inglês caído', [KIND.RUNNER]: 'Pajem caído', [KIND.BRUTE]: 'Cavaleiro caído', [KIND.SPITTER]: 'Arqueiro inglês' }),
    about: swap(ABOUT, { [KIND.ZOMBIE]: 'Morreu no cerco e continua nele', [KIND.BRUTE]: 'Armadura completa. Lento. Causa o dobro de dano em construções', [KIND.SPITTER]: 'O arco longo inglês. Atira a 2 casas de distância' }),
    plural: { [KIND.RUNNER]: 'pajens', [KIND.BRUTE]: 'cavaleiros', [KIND.SPITTER]: 'arqueiros' }, powers: [12, 1, 13], people: [KIND.WORKER, KIND.SWORD, KIND.ARCHER, KIND.KNIGHT, KIND.HEALER], buildings,
    base: 'Sede da cidade', barracks: 'quartel', bossName: 'William Glasdale', opening: 'Orléans\n7 de maio de 1429', bossRises: 'Glasdale sai do rio\nO sol só nasce quando ele cair', bossCalls: 'Glasdale chama mais ingleses', bossIn: 'Glasdale em', bossWaits: 'O sol espera Glasdale cair', back: 'Joana voltou',
    won: ['Orléans está livre', 'O rio fica quieto. O sol nasce sobre as pontes, e os sinos tocam.'], lost: ['Orléans caiu', 'A sede foi destruída. Segure as pontes, mantenha os seus perto de Joana e erga o estandarte antes de encerrar o turno.'],
  },
  {
    key: 'gaugamela', wind: 'dust', rain: 'Começa a chover na planície', lastNight: 'A lua escurece\nComo onze noites antes da batalha', omen: true, leader: KIND.ALEXANDER, foe: KIND.DARIUS, title: 'Alexandre, o Grande', place: 'Gaugamela', when: '1º de outubro de 331 a.C.', style: 'Ataque',
    story: 'Dario mandou aplainar o campo para seus carros de guerra e reuniu um exército muito maior. Alexandre abriu uma brecha na linha persa, cavalgou direto para o rei, e Dario fugiu.\nIsso a história conta. O que ela não conta é que, naquela noite, os mortos se levantaram.',
    event: { name: 'Tempestade de poeira', soon: 'Todos vão enxergar 2 casas a menos, e quem atira perde 1 de alcance. Tochas continuam iluminando', now: 'Todos enxergam 2 casas a menos, e quem atira perde 1 de alcance. Tochas continuam iluminando', story: 'Dizem que a poeira daquela batalha era tanta que quase ninguém via o que acontecia.' },
    relic: { name: 'Carro de Dario', the: 'o carro de Dario', what: 'Quem o toma anda 3 casas a mais', story: 'Dario largou no campo o carro, a lança e o arco, e fugiu a cavalo.' },
    gift: 'Quem luta a até 2 casas de Alexandre causa 1 a mais de dano.',
    names: swap(NAMES, { [KIND.ZOMBIE]: 'Persa caído', [KIND.RUNNER]: 'Batedor caído', [KIND.SPITTER]: 'Arqueiro caído', [KIND.ARCHER]: 'Arqueiro cretense', [KIND.HEALER]: 'Médico', [KIND.WALL]: 'Paliçada', [KIND.TOWER]: 'Torre de catapulta', [KIND.BARRACKS]: 'Estábulo', [KIND.HOUSE]: 'Tenda' }),
    about: swap(ABOUT, { [KIND.BARRACKS]: 'Libera Companheiros e médicos, e recruta ao lado', [KIND.HOUSE]: 'Mais 4 lugares no exército (até 4 tendas)', [KIND.ZOMBIE]: 'Soldado de Dario, de pé outra vez', [KIND.SPITTER]: 'Atira a 2 casas de distância' }),
    plural: { [KIND.RUNNER]: 'batedores', [KIND.ELEPHANT]: 'elefantes', [KIND.SPITTER]: 'arqueiros' }, powers: [4, 5, 1], people: [KIND.WORKER, KIND.PHALANX, KIND.ARCHER, KIND.COMPANION, KIND.HEALER], buildings,
    base: 'Sede do acampamento', barracks: 'estábulo', bossName: 'Dario III', opening: 'Gaugamela\n1º de outubro de 331 a.C.', bossRises: 'Dario volta para terminar a batalha\nO sol só nasce quando ele cair', bossCalls: 'Dario chama outro Imortal', bossIn: 'Dario em', bossWaits: 'O sol espera Dario cair', back: 'Alexandre voltou',
    won: ['Gaugamela é sua', 'Dario caiu pela segunda vez, e agora não se levanta. O sol nasce sobre a planície.'], lost: ['O acampamento caiu', 'A sede foi destruída. Mantenha os falangitas lado a lado e Alexandre por perto.'],
  },
  {
    key: 'alesia', wind: 'leaves', rain: 'Chove sobre as trincheiras', lastNight: 'A última noite do cerco\nEles vêm de dentro e de fora', leader: KIND.CAESAR, foe: KIND.VERCINGETORIX, title: 'Júlio César', place: 'Alésia', when: 'Setembro de 52 a.C.', style: 'Defesa e construção',
    story: 'César cercou Vercingetórix na colina de Alésia com quilômetros de muralha. Quando um exército enorme veio salvar os gauleses, ele ergueu outra muralha, virada para fora, e lutou entre as duas.\nRoma venceu. Mas ninguém enterrou os mortos daquela colina.',
    event: { name: 'Exército de socorro', soon: 'Todos os mortos vão chegar pelas bordas de cima e de baixo do mapa, e nenhum pela colina', now: 'Todos os mortos chegam pelas bordas de cima e de baixo do mapa, e nenhum pela colina', story: 'Um exército gaulês veio de fora salvar Vercingetórix, e César lutou para os dois lados.' },
    relic: { name: 'Águia da legião', the: 'a águia da legião', what: 'Quem a carrega e os soldados a até 2 casas sofrem 1 a menos de dano', story: 'Cada legião tinha a sua. Perder a águia era a pior vergonha para um legionário.' },
    gift: 'Os mortos vêm da cidade e das bordas do mapa. Soldados e construções a até 2 casas de César sofrem 1 a menos de dano.',
    names: swap(NAMES, { [KIND.ZOMBIE]: 'Gaulês caído', [KIND.RUNNER]: 'Caçador caído', [KIND.BRUTE]: 'Campeão gaulês', [KIND.SPITTER]: 'Arqueiro gaulês', [KIND.ARCHER]: 'Arqueiro auxiliar', [KIND.HEALER]: 'Médico', [KIND.WALL]: 'Paliçada com estacas', [KIND.TOWER]: 'Torre de cerco', [KIND.BARRACKS]: 'Arsenal', [KIND.HOUSE]: 'Tenda' }),
    about: swap(ABOUT, { [KIND.WALL]: 'Bloqueia os mortos, mas deixa os seus passarem. Quem a ataca de perto sofre 2 de dano', [KIND.BARRACKS]: 'Libera balistas e médicos, e recruta ao lado', [KIND.HOUSE]: 'Mais 4 lugares no exército (até 4 tendas)', [KIND.ZOMBIE]: 'Guerreiro de Vercingetórix, de pé outra vez', [KIND.SPITTER]: 'Atira a 2 casas de distância' }),
    plural: { [KIND.RUNNER]: 'caçadores', [KIND.BRUTE]: 'campeões', [KIND.SPITTER]: 'arqueiros' }, powers: [6, 7, 8], people: [KIND.WORKER, KIND.LEGIONARY, KIND.ARCHER, KIND.BALLISTA, KIND.HEALER], buildings,
    base: 'Sede do acampamento', barracks: 'arsenal', bossName: 'Vercingetórix', opening: 'Alésia\nSetembro de 52 a.C.', bossRises: 'Vercingetórix cavalga outra vez\nO sol só nasce quando ele cair', bossCalls: 'Vercingetórix chama mais guerreiros', bossIn: 'Vercingetórix em', bossWaits: 'O sol espera Vercingetórix cair', back: 'César voltou',
    won: ['Alésia resistiu', 'Vercingetórix larga as armas pela segunda vez. O sol nasce entre as duas muralhas.'], lost: ['O cerco foi rompido', 'A sede foi destruída. Paliçadas nos caminhos, legionários ao lado delas e balistas atrás.'],
  },
  {
    key: 'yehuling', wind: 'dust', rain: 'A chuva desce da serra', lastNight: 'A última noite na serra\nTodo o exército Jin está de pé', leader: KIND.GENGHIS, foe: KIND.JIUJIN, title: 'Gêngis Khan', place: 'Yehuling', when: 'Serra da Raposa Selvagem, 1211', style: 'Movimento e emboscada',
    story: 'O império Jin juntou um exército enorme para fechar as passagens da serra. Os mongóis eram muito menos, e mesmo assim romperam a passagem chamada Boca do Texugo.\nDez anos depois, viajantes ainda contavam que o campo estava branco de ossos. Hoje os ossos se levantam.',
    event: { name: 'Desmoronamento', soon: 'Pedras vão fechar para sempre a passagem marcada. Quem estiver nela segura a queda', now: 'A passagem marcada se fecha assim que não houver ninguém nela', story: '' },
    relic: { name: 'Paiza', the: 'a paiza', what: 'Quem a carrega e os seus a até 2 casas andam 2 casas a mais', story: 'Uma placa de metal que abria caminho: quem a mostrava falava em nome do soberano. Os Jin já usavam, e os mongóis adotaram.' },
    gift: 'Uma parede de montanhas, três passagens. Cavaleiros que partem de até 2 casas de Gêngis andam 2 casas a mais.',
    names: swap(NAMES, { [KIND.ZOMBIE]: 'Soldado Jin caído', [KIND.RUNNER]: 'Mensageiro caído', [KIND.BRUTE]: 'Pagode de ferro', [KIND.SPITTER]: 'Besteiro caído', [KIND.ARCHER]: 'Arqueiro a pé', [KIND.HEALER]: 'Xamã', [KIND.WALL]: 'Círculo de carroças', [KIND.TOWER]: 'Torre de vigia', [KIND.BARRACKS]: 'Curral', [KIND.HOUSE]: 'Ger' }),
    about: swap(ABOUT, { [KIND.BARRACKS]: 'Libera lanceiros e xamãs, e recruta ao lado', [KIND.HOUSE]: 'Mais 4 lugares no exército (até 4 gers)', [KIND.ZOMBIE]: 'Ficou dez anos na serra, sem túmulo', [KIND.BRUTE]: 'Cavalaria coberta de ferro. Lenta. Causa o dobro de dano em construções', [KIND.SPITTER]: 'Atira a 2 casas de distância' }),
    plural: { [KIND.RUNNER]: 'mensageiros', [KIND.BRUTE]: 'pagodes de ferro', [KIND.SPITTER]: 'besteiros' }, powers: [9, 10, 11], people: [KIND.WORKER, KIND.RIDER, KIND.ARCHER, KIND.LANCER, KIND.HEALER], buildings,
    base: 'Sede do acampamento', barracks: 'curral', bossName: 'Wanyan Jiujin', opening: 'Yehuling\nSerra da Raposa Selvagem, 1211', bossRises: 'Wanyan Jiujin volta para fechar a passagem\nO sol só nasce quando ele cair', bossCalls: 'Wanyan Jiujin chama outro soldado', bossIn: 'Wanyan Jiujin em', bossWaits: 'O sol espera Wanyan Jiujin cair', back: 'Gêngis Khan voltou',
    won: ['A passagem é sua', 'Os ossos voltam a dormir, e o sol nasce sobre a estepe.'], lost: ['O acampamento caiu', 'A sede foi destruída. Atire, afaste-se e volte com os lanceiros quando os mortos estiverem feridos.'],
  },
  {
    key: 'camulodunum', wind: 'leaves', rain: 'A chuva cai sobre a mata', lastNight: 'A última noite da revolta\nTambores de Roma no escuro', her: true, leader: KIND.BOUDICA, foe: KIND.FACILIS, title: 'Boudica', place: 'Camuloduno', when: 'Britânia, 60 ou 61 d.C.', style: 'Fúria',
    story: 'Quando o rei dos icenos morreu, Roma tomou tudo. Açoitou a rainha, Boudica, e agrediu as filhas dela. Ela levantou as tribos e queimou Camuloduno, a colônia dos veteranos romanos. A Nona Legião veio ajudar e perdeu quase toda a infantaria.\nAlguém derrubou, talvez naqueles dias, a lápide do centurião Favônio Fácil. Ele levantou para reclamar.',
    event: { name: 'Vento seco', soon: 'As florestas marcadas vão pegar fogo, e o fogo se espalha. Quem estiver nele sofre 3 de dano', now: 'O fogo passa de floresta em floresta até amanhecer. Quem estiver nele sofre 3 de dano', story: '' },
    relic: { name: 'Cabeça do imperador', the: 'a cabeça do imperador', what: 'Mortos a até 3 casas de quem a carrega esquecem o resto e vão atrás. Só o centurião não liga', story: 'Um menino achou esta cabeça de bronze num rio, em 1907. Talvez seja de Cláudio, e talvez os rebeldes a tenham arrancado de uma estátua.' },
    gift: 'Mata fechada, boa para emboscar e para queimar. Os feridos a até 2 casas de Boudica causam 1 a mais de dano.',
    names: swap(NAMES, { [KIND.ZOMBIE]: 'Legionário caído', [KIND.RUNNER]: 'Recruta caído', [KIND.BRUTE]: 'Veterano caído', [KIND.SPITTER]: 'Arqueiro caído', [KIND.ARCHER]: 'Caçador', [KIND.HEALER]: 'Druidesa', [KIND.WALL]: 'Paliçada', [KIND.TOWER]: 'Torre de vigia', [KIND.BARRACKS]: 'Cocheira', [KIND.HOUSE]: 'Casa redonda' }),
    about: swap(ABOUT, { [KIND.BARRACKS]: 'Libera carros de guerra e druidesas, e recruta ao lado', [KIND.HOUSE]: 'Mais 4 lugares no exército (até 4 casas)', [KIND.ZOMBIE]: 'Marchou com a Nona e não voltou', [KIND.BRUTE]: 'Ganhou terra depois de 25 anos de legião. Lento. Causa o dobro de dano em construções', [KIND.SPITTER]: 'Atira a 2 casas de distância' }),
    plural: { [KIND.RUNNER]: 'recrutas', [KIND.BRUTE]: 'veteranos', [KIND.SPITTER]: 'arqueiros' }, powers: [14, 15, 2], people: [KIND.WORKER, KIND.WARRIOR, KIND.ARCHER, KIND.CHARIOT, KIND.HEALER], buildings,
    base: 'Casa da rainha', barracks: 'cocheira', bossName: 'Favônio Fácil', opening: 'Camuloduno\nBritânia, 60 ou 61 d.C.', bossRises: 'O centurião levantou do túmulo\nO sol só nasce quando ele cair', bossCalls: 'O centurião chama mais legionários', bossIn: 'O centurião em', bossWaits: 'O sol espera o centurião cair', back: 'Boudica voltou',
    won: ['A Britânia é livre', 'O centurião volta para baixo da pedra dele. O sol nasce sobre a mata, e ninguém paga imposto hoje.'], lost: ['A revolta acabou', 'A sede foi destruída. Atraia os mortos para a mata e queime, e guarde a Fúria para quando for derrubar muitos de uma vez.'],
  },
];

/// Colours and scenery of the land, for world.js. The first battle is the island the game began with.
export const LANDS = [
  { plain: '#74b244', hill: '#b3b75c', forest: '#4f8f3d', mine: '#a08a62', base: '#c0a36c', beach: '#e3cd8c', felled: '#97a552', side: '#7d5638', hillSide: '#85796f', cliff: '#ffffff', grass: undefined, trees: ['pine', 'oak'], flag: '#f6f2e6', flagAt: [.43, 2.16, -.26], dry: 0, sea: null },
  { plain: '#c6b069', hill: '#cfa968', forest: '#9aa04f', mine: '#b0905c', base: '#d8c290', beach: '#d9be84', felled: '#c2ab66', side: '#a17a4a', hillSide: '#a9855c', cliff: '#ffdcae', grass: '#ffd98c', trees: ['cypress', 'olive'], flag: '#3a63b4', flagAt: [.71, 2.05, -.5], dry: 1, arid: true,
    sea: [['#bd9559', '#dcba7c', '#f0dbae'], ['#7f5349', '#c58763', '#f0b98c'], ['#1b2340', '#303c62', '#4c5a86']] },
  { plain: '#94a84c', hill: '#b7a75a', forest: '#7f8a3c', mine: '#9a8a66', base: '#b99c68', beach: '#a9b05c', felled: '#a3a052', side: '#7a5638', hillSide: '#8a7a64', cliff: '#e9dcc4', grass: '#e6d27a', trees: ['autumnOak', 'pine'], flag: '#c2272d', flagAt: [.67, 1.86, -.5], dry: 1, town: 190, graves: 'cairn',
    sea: [['#7d9143', '#94a552', '#b9b569'], ['#6f5a40', '#a5794a', '#cf9a5c'], ['#141f33', '#22324a', '#34465f']] },
  { plain: '#a8b25c', hill: '#b9a868', forest: '#97924a', mine: '#a18e66', base: '#c4aa72', beach: '#c0b56e', felled: '#afa85e', side: '#80623f', hillSide: '#8c7f6c', cliff: '#e4ddd0', grass: '#efdc8c', trees: ['larch', 'pine'], flag: '#3f82c9', flagAt: [.67, 1.86, -.5], dry: 1, pass: true, graves: 'bones',
    sea: [['#97a255', '#b1b768', '#d3cc8e'], ['#755a4c', '#b48060', '#e3ae7c'], ['#17213a', '#293a58', '#42536f']] },
  { plain: '#6f9f4a', hill: '#9aa35a', forest: '#3f6f38', mine: '#8f8468', base: '#a99a68', beach: '#a3ab66', felled: '#8f9450', side: '#5f4a35', hillSide: '#7c786c', cliff: '#dfe2dc', grass: '#a9cf72', trees: ['oak', 'pine'], flag: '#3f6fae', flagAt: [.67, 1.86, -.5], dry: 1, graves: 'romanRuin',
    sea: [['#66863f', '#7f9a4c', '#a3b368'], ['#5a4f42', '#93704f', '#c4946a'], ['#101d2c', '#1d3040', '#304757']] },
];
