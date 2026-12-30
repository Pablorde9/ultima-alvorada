// What the characters say, and the throat that says it. The speech is synthesized: a buzz and some
// breath go through three resonances that move from letter to letter. Nothing is recorded.
import { KIND } from './rules.js';

const MOUTH = { a: [760, 1250, 2600], e: [480, 1850, 2550], i: [310, 2200, 2950], o: [490, 900, 2500], u: [340, 760, 2350], m: [270, 950, 2200], n: [290, 1450, 2400], l: [370, 1250, 2650], r: [420, 1350, 1950] };
const BREATH = { s: 5600, z: 5200, x: 2900, j: 2700, f: 3800, v: 3200, h: 1500 }, BURST = { p: 700, b: 600, t: 3600, d: 3000, k: 1700, g: 1500 };

/// Portuguese spelling to sounds: [letter, stressed] pairs, with ' ' for a pause.
export function sounds(line) {
  const out = [];
  for (const word of line.toLowerCase().split(/[^a-zà-ú]+/).filter(Boolean)) {
    let w = word.replace(/ão/g, 'Au').replace(/õe/g, 'Oi').replace(/[áâã]/g, 'A').replace(/[éê]/g, 'E').replace(/í/g, 'I').replace(/[óôõ]/g, 'O').replace(/ú/g, 'U').replace(/à/g, 'a')
      .replace(/ç/g, 's').replace(/ch/g, 'x').replace(/nh/g, 'ni').replace(/lh/g, 'li').replace(/qu(?=[eiEI])/g, 'k').replace(/gu(?=[eiEI])/g, 'G').replace(/c(?=[eiEI])/g, 's').replace(/g(?=[eiEI])/g, 'j')
      .replace(/G/g, 'g').replace(/rr|^r/g, 'h').replace(/^h(?=[aeiouAEIOU])/, word[0] === 'r' || word === 'ha' ? 'h' : '').replace(/ss/g, 's').replace(/[cq]/g, 'k').replace(/w/g, 'u').replace(/y/g, 'i');
    if (!/[AEIOU]/.test(w)) { // no accent written: the last syllable but one, or the last after r, l, z, i, u
      const at = [...w.matchAll(/i?[aeo][iu]?|[iu]/g)].map((m) => m.index), k = at[/([rlziu]|[iu]m)$/.test(w) || at.length < 2 ? at.length - 1 : at.length - 2];
      if (k !== undefined && (at.length > 1 || w.length > 2)) w = w.slice(0, k) + w[k].toUpperCase() + w.slice(k + 1);
    }
    if (out.length) out.push([' ', false]);
    for (const c of w) out.push([c.toLowerCase(), c !== c.toLowerCase()]);
  }
  return out;
}

/// `f` pitch, `size` of the mouth (small is a higher voice), `rate` of speech, `air` for breath, `rough` for a rattle.
export const VOICES = {
  [KIND.WORKER]: { f: 150, size: 1.08, rate: 1.1, air: .1 }, [KIND.SWORD]: { f: 112, size: .96, rate: 1.05, air: .08, rough: .02 }, [KIND.ARCHER]: { f: 178, size: 1.12, rate: 1.22, air: .16 },
  [KIND.KNIGHT]: { f: 92, size: .88, rate: .92, air: .06, room: .3 }, [KIND.HEALER]: { level: .6, f: 218, size: 1.2, rate: .95, air: .2, room: .3 }, [KIND.JOAN]: { f: 226, size: 1.17, rate: 1.04, air: .1, room: .3 },
  [KIND.ZOMBIE]: { f: 74, size: .9, rate: .55, air: .5, rough: .14, room: .3 }, [KIND.RUNNER]: { f: 130, size: 1.1, rate: .9, air: .6, rough: .18, room: .25 }, [KIND.BRUTE]: { f: 50, size: .72, rate: .5, air: .35, rough: .14, room: .35 },
  [KIND.PHALANX]: { f: 118, size: .98, rate: 1.08, air: .08, rough: .02 }, [KIND.COMPANION]: { f: 104, size: .93, rate: 1, air: .07, room: .2 }, [KIND.ALEXANDER]: { f: 134, size: 1, rate: 1.05, air: .09, room: .3 },
  [KIND.ELEPHANT]: { f: 58, size: .7, rate: .5, air: .4, rough: .16, room: .4 }, [KIND.DARIUS]: { f: 62, size: .8, rate: .68, air: .4, rough: .08, room: .9 },
  [KIND.LEGIONARY]: { f: 110, size: .95, rate: 1.06, air: .08, rough: .04 }, [KIND.BALLISTA]: { f: 98, size: .9, rate: .95, air: .1, rough: .06 }, [KIND.CAESAR]: { f: 122, size: .96, rate: .94, air: .07, room: .3 }, [KIND.VERCINGETORIX]: { f: 56, size: .74, rate: .64, air: .42, rough: .1, room: .9 },
  [KIND.RIDER]: { f: 128, size: .97, rate: 1.14, air: .1, rough: .03 }, [KIND.LANCER]: { f: 102, size: .91, rate: 1.02, air: .08, rough: .07, room: .15 }, [KIND.GENGHIS]: { f: 92, size: .88, rate: .92, air: .1, rough: .06, room: .3 }, [KIND.JIUJIN]: { f: 58, size: .76, rate: .66, air: .42, rough: .09, room: .9 },
  [KIND.SPITTER]: { level: .8, f: 95, size: 1, rate: .6, air: .7, rough: .2, room: .3 }, [KIND.GLASDALE]: { f: 52, size: .72, rate: .6, air: .5, rough: .1, room: .9 },
  [KIND.WARRIOR]: { f: 120, size: .97, rate: 1.1, air: .1, rough: .06 }, [KIND.CHARIOT]: { f: 136, size: 1, rate: 1.16, air: .1, rough: .04 }, [KIND.BOUDICA]: { f: 176, size: 1.08, rate: .92, air: .09, rough: .05, room: .35 }, [KIND.FACILIS]: { f: 60, size: .77, rate: .7, air: .38, rough: .08, room: .9 },
};

/// Says a line at time `o.t`; returns how long it takes and the gain that can cut it short.
export function speak(kit, o, line, v) {
  const { ctx } = kit, list = sounds(line), out = kit.out(o), t0 = o.t, up = line.endsWith('?'), loud = line.endsWith('!') ? 1.12 : 1;
  const buzz = ctx.createOscillator(), air = ctx.createBufferSource(), voiced = ctx.createGain(), hiss = ctx.createGain(), tongue = ctx.createBiquadFilter(), sum = ctx.createGain();
  buzz.type = 'sawtooth'; air.buffer = kit.noise; air.loop = true; voiced.gain.value = hiss.gain.value = 0; tongue.type = 'bandpass'; tongue.Q.value = 1.2; sum.gain.value = o.g ?? 1;
  const throat = ctx.createGain(); buzz.connect(voiced); voiced.connect(throat); const lungs = ctx.createGain(); lungs.gain.value = v.air; air.connect(lungs); const whisper = ctx.createGain(); whisper.gain.value = 0; lungs.connect(whisper); whisper.connect(throat);
  const formants = [[7, 1.5], [10, .95], [12, .5]].map(([q, g]) => { const b = ctx.createBiquadFilter(), k = ctx.createGain(); b.type = 'bandpass'; b.Q.value = q; k.gain.value = g; throat.connect(b); b.connect(k); k.connect(sum); return b.frequency; });
  air.connect(tongue); tongue.connect(hiss); hiss.connect(sum); sum.connect(out);
  let t = t0 + .01; const beats = list.filter(([c]) => 'aeiou'.includes(c)).length; let beat = 0;
  const glide = (p, x, at, k = .018) => p.setTargetAtTime(x, at, k);
  const mouth = (c, at) => MOUTH[c].forEach((f, i) => glide(formants[i], f * v.size, at));
  const voice = (x, at) => { glide(voiced.gain, x, at, .012); glide(whisper.gain, x * 2.5, at, .012); };
  MOUTH.a.forEach((f, i) => { formants[i].value = f * v.size; }); buzz.frequency.setValueAtTime(v.f, t0);
  list.forEach(([c, strong], i) => {
    const long = (x) => x / v.rate;
    if (c === ' ') { voice(0, t); t += long(.035); return; }
    if ('aeiou'.includes(c)) {
      const at = beats > 1 ? beat / (beats - 1) : 1, last = ++beat === beats;
      glide(buzz.frequency, v.f * loud * (1.12 - at * .24 + (strong ? .16 : 0) + (up && last ? .5 : 0)), t, .03);
      mouth(c, t - .012); voice(strong ? 1 : .72, t); t += long((strong ? .135 : .075) + (last ? .07 : 0));
    } else if (MOUTH[c]) { mouth(c, t); voice(c === 'r' ? .25 : .42, t); t += long(c === 'r' ? .032 : .055); }
    else if (BREATH[c]) { tongue.frequency.setValueAtTime(BREATH[c] * Math.sqrt(v.size), t); voice('zjv'.includes(c) ? .3 : 0, t); glide(hiss.gain, c === 'h' ? .5 : c === 'f' || c === 'v' ? .16 : .3, t, .01); t += long(i === list.length - 1 ? .1 : .07); glide(hiss.gain, 0, t, .01); }
    else if (BURST[c]) { const soft = 'bdg'.includes(c); voice(soft ? .15 : 0, t); t += long(.038); tongue.frequency.setValueAtTime(BURST[c] * Math.sqrt(v.size), t); hiss.gain.setValueAtTime(soft ? .3 : .55, t); glide(hiss.gain, 0, t + .008, .009); t += .018; }
  });
  voice(0, t); const end = t + .12;
  if (v.rough) { const l = ctx.createOscillator(), m = ctx.createGain(); l.type = 'triangle'; l.frequency.value = 27; m.gain.value = v.f * v.rough; l.connect(m); m.connect(buzz.frequency); l.start(t0); l.stop(end); }
  buzz.start(t0); buzz.stop(end); air.start(t0, Math.random() * 1.9); air.stop(end);
  return { seconds: end - t0, gain: sum.gain };
}

/// Lines by character and occasion. `poke` is for whoever keeps clicking; `hurt` is only heard, never written.
export const LINES = {
  [KIND.WORKER]: { select: ['Pois não?', 'Às ordens!', 'Tem serviço?', 'Opa!'], go: ['Tô indo!', 'Já vou!', 'Certo!'], work: ['Mãos à obra!', 'Deixa comigo!', 'Bora trabalhar!'], attack: ['Com a picareta mesmo!', 'Sai daqui!'], hire: ['Cheguei pra trabalhar!'], hurt: ['Ai!', 'Ui!'], kill: ['Eu consegui?', 'Nem acredito!'],
    promote: ['Virei herói!'], poke: ['Eu tenho mais o que fazer!', 'Isso não é minério!', 'Tá me achando com cara de ouro?', 'Vou contar pra Joana!'], day: ['Que dia bonito...', 'Minhas costas...', 'Falta muito pro almoço?'], night: ['Vocês ouviram isso?', 'Quero ir pra casa...'], weak: ['Preciso de um curandeiro!'] },
  [KIND.SWORD]: { select: ['Pronto!', 'Diga!', 'Minha espada é sua!'], go: ['Marchando!', 'Entendido!', 'Em frente!'], attack: ['Por Orléans!', 'Ao ataque!', 'Toma essa!'], hire: ['Pronto pra lutar!'], hurt: ['Ugh!', 'Argh!'], kill: ['Menos um!', 'Fica no chão!'], promote: ['Eu fiz por merecer!'],
    poke: ['A espada é de verdade, viu?', 'Guarde o dedo pros mortos!', 'Já entendi!'], day: ['Tudo calmo. Calmo demais.', 'Preciso afiar a espada.'], night: ['Fiquem juntos!', 'Eles estão vindo...'], weak: ['É só um arranhão...'] },
  [KIND.ARCHER]: { select: ['Na mira!', 'Diga!', 'Estou vendo tudo!'], go: ['Rapidinho!', 'Já fui!', 'Sem barulho!'], attack: ['Lá vai!', 'Bem no olho!', 'Peguei você!'], hire: ['Trouxe minhas flechas!'], hurt: ['Ai!', 'Ei!'], kill: ['Nem viu de onde veio!', 'Na mosca!'], promote: ['Eu nunca erro!'],
    poke: ['Vai gastar minha paciência!', 'Quer ser o alvo?', 'Tira o dedo da minha frente!'], day: ['O vento está bom.', 'Conto vinte flechas.'], night: ['Não enxergo nada...', 'Alguém acende uma tocha?'], weak: ['Isso doeu...'] },
  [KIND.KNIGHT]: { select: ['Às suas ordens!', 'Meu cavalo está pronto!', 'Pela honra!'], go: ['Avante!', 'A galope!'], attack: ['Carga!', 'Abram caminho!'], hire: ['A cavalaria chegou!'], hurt: ['Ugh!', 'Bah!'], kill: ['Sem piedade!', 'Descanse em paz!'], promote: ['Que honra!'],
    poke: ['Cuidado com a armadura!', 'O cavalo morde, viu?', 'Isso não é nada nobre!'], day: ['Calma, garoto...', 'O cavalo quer cenoura.'], night: ['O cavalo está nervoso.', 'Não recuem!'], weak: ['Ainda estou de pé!'] },
  [KIND.HEALER]: { select: ['Quem precisa de mim?', 'Estou aqui.', 'Com calma!'], go: ['Estou a caminho!', 'Já vou!'], attack: ['Me perdoe!'], heal: ['Já passa!', 'Fica comigo!', 'Vai ficar tudo bem.'], hire: ['Vim ajudar!'], hurt: ['Ai!', 'Ah!'], kill: ['Descanse agora.'], promote: ['Obrigada!'],
    poke: ['Dói quando eu clico aqui?', 'Eu cuido de feridas, não de tédio!', 'Respira fundo...'], day: ['Bebam água!', 'Essas ervas são boas.'], night: ['Que a luz nos guarde.', 'Aguentem até o amanhecer!'], weak: ['E quem cuida de mim?'] },
  [KIND.JOAN]: { select: ['Estou aqui.', 'Não tenho medo.', 'O que as vozes dizem? Avançar.', 'Fiquem perto do estandarte.'], go: ['Comigo!', 'Para a ponte!', 'Sigam o estandarte!'], attack: ['Entrem com coragem!', 'Eles são nossos!', 'Por Orléans!'], cast: ['', 'Avante! Todos comigo!', '', '', '', '', '', '', '', '', '', '', 'Olhem para o estandarte!', 'Ainda não é a minha hora!'], hire: ['Eu disse que voltava.'], hurt: ['Ai!', 'Ah!'], kill: ['Que Deus o receba.', 'Volte a dormir.'], promote: ['Eu só carrego o estandarte!'],
    poke: ['Eu convenci um rei. Você é fácil.', 'Gosto mais do estandarte que da espada. Mas tenho as duas.', 'Fiar lã era mais calmo que isso!'], day: ['Descansem. Comam. Rezem.', 'Os sinos ainda tocam. Bom sinal.'], night: ['Eles se afogaram aqui. Eu chorei por eles.', 'Fiquem perto de mim até clarear.'], weak: ['É só uma flecha. Já levei outra.'] },
  [KIND.ZOMBIE]: { select: ['Cérebro...', 'Fome...', 'Uuuh...'], moan: ['Uuuh', 'Aaah'] }, [KIND.RUNNER]: { select: ['Corre... corre...', 'Carne!'], moan: ['Aaah', 'Hiii'] }, [KIND.BRUTE]: { select: ['Esmagar...', 'Pequeno...'], moan: ['Oooh', 'Uuuh'] },
  [KIND.SPITTER]: { select: ['Glub... nojo...', 'Aaargh...'], moan: ['Uuurgh', 'Aaargh'] }, [KIND.GLASDALE]: { select: ['O rio... é frio...', 'Este forte ainda é meu.', 'A armadura pesa. Pesa...'], hire: ['Joana! O rio me devolveu!'], cast: ['', '', '', 'Para o fundo!'], moan: ['Joana', 'Afundem'], hurt: ['Haaa!'] },
};
LINES[KIND.PHALANX] = { select: ['Formação!', 'Sarissa pronta!', 'Lado a lado!'], go: ['Em linha!', 'Marchando!', 'Mantenham o passo!'], attack: ['Baixar lanças!', 'Pela Macedônia!', 'Empurrem!'], hire: ['A falange cresce!'], hurt: ['Ugh!', 'Argh!'], kill: ['A linha aguenta!', 'Nem chegou perto!'], promote: ['Primeira fila é minha!'],
  poke: ['Cinco metros de lança, e você cutuca com o dedo?', 'Não quebre a formação!', 'Isso é treino?'], day: ['Essa planície não tem sombra...', 'Alguém viu meu escudo?'], night: ['Quantos eram? Mil? Todos de novo?', 'Escudo com escudo!'], weak: ['Fechem a linha...'] };
LINES[KIND.COMPANION] = { select: ['Companheiro do rei!', 'Ao seu lado!', 'O cavalo quer correr!'], go: ['A galope!', 'Pelo flanco!'], attack: ['Carga!', 'Pela brecha!', 'Atropelem!'], hire: ['Os Companheiros chegaram!'], hurt: ['Ugh!', 'Bah!'], kill: ['Que vento!', 'Outro no chão!'], promote: ['Vou beber com o rei!'],
  poke: ['Eu almoço com Alexandre, sabia?', 'Calma! O cavalo assusta!', 'Isso não é jeito de falar com um nobre!'], day: ['Boa terra para cavalgar.', 'O campo é plano. Obrigado, Dario!'], night: ['Os cavalos sentem o cheiro deles.', 'Fiquem perto do rei!'], weak: ['Ainda estou na sela!'] };
LINES[KIND.ALEXANDER] = { select: ['Sou Alexandre!', 'Eu vou na frente.', 'Bucéfalo está pronto.', 'O mundo é pequeno.'], go: ['Sigam-me!', 'Adiante!', 'Bucéfalo, vamos!'], attack: ['Comigo!', 'Direto ao rei!', 'Não roubo vitórias!'], cast: ['', 'Pela Macedônia!', '', '', 'Companheiros, comigo!', 'Martelo e bigorna!'], hire: ['Achou que eu tinha caído?'], hurt: ['Argh!', 'Ugh!'], kill: ['Próximo!', 'Um a menos entre mim e Dario!'],
  promote: ['Meu pai teria inveja!'], poke: ['Já cortei um nó por menos que isso!', 'Eu fundo uma cidade e boto seu nome. Agora pare!', 'Sai da frente do meu sol!'], day: ['Dormi até tarde. A vitória já era minha.', 'Homero escreveria sobre hoje.'], night: ['Dario morreu? Então por que ele anda?', 'Fiquem comigo até a alvorada!'], weak: ['O rei ainda está de pé!'] };
LINES[KIND.ELEPHANT] = { select: ['Uuuurgh...'], moan: ['Uuuh', 'Oooh'] };
LINES[KIND.DARIUS] = { select: ['Eu sou o Rei dos Reis!', 'Desta vez eu não fujo.', 'Metade do mundo é minha.'], hire: ['Alexandre! Eu voltei!'], cast: ['', '', '', 'Ajoelhem-se!'], moan: ['Alexandre', 'Avancem'], hurt: ['Haaa!'] };
LINES[KIND.LEGIONARY] = { select: ['Ave!', 'Décima legião!', 'Escudo e gládio!', 'Pronto pra cavar!'], go: ['Em marcha!', 'Passo firme!', 'Sim, centurião!'], attack: ['Por Roma!', 'Empurrem com o escudo!', 'Gládio na mão!'], hire: ['Legionário se apresentando!'], hurt: ['Ugh!', 'Argh!'], kill: ['Roma manda lembranças!', 'Volta pra colina!'], promote: ['Agora eu mando cavar!'],
  poke: ['Cavei duas muralhas hoje. Me deixa sentar!', 'Quer trocar? Eu clico e você cava!', 'Isso não está no contrato de vinte anos!'], day: ['Outra vala? Outra vala.', 'Quem planejou isso nunca pegou numa pá.', 'Minha terrinha me espera...'], night: ['Vem gente da frente e de trás!', 'Ninguém dorme na guarda!'], weak: ['O escudo rachou, eu não!'] };
LINES[KIND.BALLISTA] = { select: ['Corda esticada!', 'Aponta pra onde?', 'Ela está de bom humor!'], go: ['Empurra! Empurra!', 'Devagar com ela!'], attack: ['Soltar!', 'Cabeça baixa!', 'Essa vai longe!'], hire: ['Balista montada!'], hurt: ['A corda não!', 'Ai!'], kill: ['Três de uma vez! Bom, um.', 'É só geometria!'], promote: ['Medi certinho!'],
  poke: ['Não mexe na corda!', 'Eu calculo, você aperta. Combinado?', 'Vou escrever um livro sobre isso!'], day: ['Um pouco mais à esquerda...', 'A umidade estraga a corda.'], night: ['Alguém ilumina o alvo?', 'Escutem a corda...'], weak: ['Protejam a máquina!'] };
LINES[KIND.CAESAR] = { select: ['César está ouvindo.', 'O que falta construir?', 'Seja breve.', 'Eu escrevo a história.'], go: ['César avança.', 'Sigam o manto!', 'Para a linha!'], attack: ['Por Roma!', 'Vim!', 'A sorte está lançada!'], cast: ['', '', '', '', '', '', 'Testudo!', 'Às máquinas!', 'Labieno! Agora!'], hire: ['César voltou.'], hurt: ['Argh!', 'Ugh!'], kill: ['Vi e venci!', 'Anotem isso.'],
  promote: ['Isso merece um capítulo!'], poke: ['Até tu?', 'Já fui preso por piratas mais educados!', 'Não toque nos louros!'], day: ['Mais uma muralha. Virada para fora.', 'Toda a Gália se divide em três partes.'], night: ['Eles vêm dos dois lados. Ótimo. Não têm como fugir.', 'Vejam meu manto. Enquanto ele estiver de pé, vocês também.'], weak: ['César não cai na Gália!'] };
LINES[KIND.VERCINGETORIX] = { select: ['Eu larguei as armas uma vez.', 'Alésia ainda é minha.', 'Toda a Gália se levanta.'], hire: ['César! A Gália voltou!'], cast: ['', '', '', 'Pela Gália!'], moan: ['César', 'Avancem'], hurt: ['Haaa!'] };
LINES[KIND.RIDER] = { select: ['Arco pronto!', 'O vento é nosso!', 'Já montei!', 'Aponta e eu acerto!'], go: ['Iá!', 'A galope!', 'Já estou longe!'], attack: ['De passagem!', 'Flecha primeiro!', 'Não vão me alcançar!'], hire: ['Vim com três cavalos!'], hurt: ['Ugh!', 'Ei!'], kill: ['Acertei galopando!', 'Esse eu nem mirei!'], promote: ['Contem isso nas fogueiras!'],
  poke: ['Se me cutucar de novo, eu atiro pra trás!', 'O cavalo decide, eu só obedeço!', 'Desce do meu estribo!'], day: ['Capim bom. O cavalo gostou.', 'Montanha demais, estepe de menos.'], night: ['Os cavalos não querem chegar perto.', 'Atira na sombra que se mexe!'], weak: ['Ainda estou montado!'] };
LINES[KIND.LANCER] = { select: ['A guarda está aqui!', 'Pelo Khan!', 'Lança e ferro!'], go: ['Cavalgando!', 'Em cunha!', 'Abram espaço!'], attack: ['Acabem com eles!', 'Agora, a lança!', 'Para dentro!'], hire: ['A guarda do Khan chegou!'], hurt: ['Ugh!', 'Bah!'], kill: ['Terminado!', 'Já estava ferido!'], promote: ['O Khan sabe meu nome!'],
  poke: ['Eu guardo o Khan, não converso!', 'Essa armadura pesa. Seja rápido!', 'Quem te deu permissão?'], day: ['Primeiro as flechas. Depois, nós.', 'O ferro esquenta nesse sol.'], night: ['Ninguém passa até o Khan!', 'Fechem a passagem!'], weak: ['A guarda não recua!'] };
LINES[KIND.GENGHIS] = { select: ['O Khan ouve.', 'Onde eles estão?', 'O céu azul nos vê.', 'Fale pouco. Cavalgue muito.'], go: ['Cavalguem!', 'Para a passagem!', 'Comigo!'], attack: ['Sem parar!', 'Onde dói mais!', 'Rompam a linha!'], cast: ['', '', '', '', '', '', '', '', '', 'Recuar! Deixem que venham!', 'Flechas!', 'Troquem os cavalos!'], hire: ['O Khan voltou a montar.'], hurt: ['Argh!', 'Ugh!'], kill: ['Menos um na passagem.', 'Próximo.'],
  promote: ['Meu povo vai cantar isso.'], poke: ['Já juntei cem tribos com menos trabalho!', 'Eu perdoo uma vez. Foi essa.', 'Cutuque o inimigo!'], day: ['Eles têm muralhas. Nós temos cavalos.', 'Quem foge bem escolhe onde lutar.'], night: ['Dez anos de ossos. Venham.', 'Deixem que corram. Cansado também morre.'], weak: ['O Khan cai do cavalo, não da guerra!'] };
LINES[KIND.JIUJIN] = { select: ['A passagem está fechada.', 'Meu exército espera desde o outono.', 'Nenhum cavalo cruza esta serra.'], hire: ['Khan! A passagem é minha!'], cast: ['', '', '', 'De joelhos!'], moan: ['Khan', 'Fechem'], hurt: ['Haaa!'] };
LINES[KIND.WARRIOR] = { select: ['Fala!', 'Pelos icenos!', 'Já estou pintado!'], go: ['Pela mata!', 'Vamos!', 'Sem fazer barulho... quase!'], attack: ['Pela rainha!', 'Fora da minha terra!', 'Aaah! Agora!'], hire: ['Trouxe meu escudo!'], hurt: ['Ugh!', 'Argh!'], kill: ['Um romano a menos!', 'Essa terra é nossa!'], promote: ['Vão cantar meu nome!'],
  poke: ['Cuidado com o cabelo! Demorou horas!', 'Não borra a pintura!', 'Me cutuca de novo e eu grito!'], day: ['Cheiro de mata molhada. Isso é casa.', 'A gente devia queimar aquela estrada.'], night: ['Eles marcham até mortos...', 'Quanto mais vierem, melhor eu luto!'], weak: ['Agora eu fiquei com raiva!'] };
LINES[KIND.CHARIOT] = { select: ['Os cavalos estão prontos!', 'Sobe ou sai da frente!', 'Roda firme!'], go: ['Iá!', 'Segura!', 'Mais rápido!'], attack: ['Por cima deles!', 'Sai da frente!', 'Atropela!'], hire: ['Meu carro chegou!'], hurt: ['Ugh!', 'Ei!'], kill: ['Passei por cima!', 'Esse eu senti na roda!'], promote: ['Mais rápido ainda!'],
  poke: ['Não encosta na roda!', 'Eu sei frear. Só não quero!', 'Tira o dedo ou vai junto!'], day: ['Na mata não dá pra correr...', 'Os cavalos querem campo aberto.'], night: ['Não vejo o caminho. Tanto faz!', 'Os cavalos sentem o cheiro deles.'], weak: ['Uma roda já basta!'] };
LINES[KIND.BOUDICA] = { select: ['Sou Boudica.', 'Eu não esqueci.', 'Minhas filhas estão vendo.', 'Fale. Os cavalos têm pressa.'], go: ['Comigo!', 'Pela mata!', 'Abram caminho!'], attack: ['Vencer ou morrer!', 'Por minhas filhas!', 'Sem piedade!'], cast: ['', '', 'Andraste! Corra!', '', '', '', '', '', '', '', '', '', '', '', 'Lembrem do que eles fizeram!', 'Queimem tudo!'], hire: ['Uma rainha não cai uma vez só.'], hurt: ['Argh!', 'Ah!'], kill: ['Conte isso a Roma!', 'Próximo.'],
  promote: ['As tribos inteiras vão ouvir!'], poke: ['Três cidades queimaram por menos que isso!', 'Pergunte a Roma como isso termina!', 'Esse colar é de ouro. O dedo é seu. Tire.'], day: ['A mata nos esconde. E queima bem.', 'Não luto por um reino. Luto pela minha liberdade.'], night: ['Eles tremiam de nós vivos. Tremam mortos.', 'Deixem que cerquem. Aí é que a gente luta.'], weak: ['Feridos, nós lutamos melhor!'] };
LINES[KIND.FACILIS] = { select: ['Quem derrubou a minha pedra?', 'Vigésima legião, presente.', 'Em formação. Mesmo morto.'], hire: ['Quem derrubou a minha lápide?'], cast: ['', '', '', 'Disciplina!'], moan: ['Marchem', 'Em linha'], hurt: ['Haaa!'] };
/// Battles where a shared kind is someone else: other lines, other voice.
const OTHERS = { 0: {
  [KIND.ZOMBIE]: { lines: { select: ['Água... tanta água...', 'O cerco... continua...', 'Orléans...'], moan: ['Uuuh', 'Aaah'] } }, [KIND.RUNNER]: { lines: { select: ['Meu senhor... onde...', 'Correr...'], moan: ['Aaah', 'Hiii'] } }, [KIND.BRUTE]: { lines: { select: ['Afundei... voltei...', 'Esmagar...'], moan: ['Oooh', 'Uuuh'] } }, [KIND.SPITTER]: { lines: { select: ['Esticar... soltar...', 'Mirar...'], moan: ['Uuurgh', 'Aaargh'] } },
}, 4: {
  [KIND.ZOMBIE]: { lines: { select: ['Nona... legião...', 'Marchar... marchar...', 'Roma...'], moan: ['Uuuh', 'Aaah'] } }, [KIND.RUNNER]: { lines: { select: ['Primeiro dia... último dia...', 'Correr...'], moan: ['Aaah', 'Hiii'] } }, [KIND.BRUTE]: { lines: { select: ['Minha terra... minha...', 'Vinte e cinco anos...'], moan: ['Oooh', 'Uuuh'] } }, [KIND.SPITTER]: { lines: { select: ['Mirar... na mata...', 'Flechas...'], moan: ['Uuurgh', 'Aaargh'] } },
  [KIND.WORKER]: { lines: { ...LINES[KIND.WORKER], poke: ['Eu tenho mais o que fazer!', 'Vou contar pra rainha!', 'Tá me achando com cara de romano?'], day: ['Cavar pra gente é melhor que pra Roma.', 'Minhas costas...', 'Falta muito pro almoço?'] } },
  [KIND.HEALER]: { lines: { ...LINES[KIND.HEALER], heal: ['A mata cuida!', 'Bebe. Não pergunta o que é.', 'Fica comigo!'], poke: ['Isso não é visgo, é meu braço!', 'Eu li sua sorte. Pare de clicar.', 'Respira fundo...'], day: ['O carvalho está calmo.', 'Essas ervas são boas.'], night: ['Roma queimou nossos bosques sagrados.', 'Aguentem até o amanhecer!'] } },
}, 1: {
  [KIND.ZOMBIE]: { lines: { select: ['Pérsia...', 'Pelo rei...', 'Alexandre...'], moan: ['Uuuh', 'Aaah'] } }, [KIND.RUNNER]: { lines: { select: ['Achei... achei você...', 'Correr...'], moan: ['Aaah', 'Hiii'] } }, [KIND.SPITTER]: { lines: { select: ['Flechas... mais flechas...', 'Tapar o sol...'], moan: ['Uuurgh', 'Aaargh'] } },
  [KIND.HEALER]: { voice: { f: 124, size: .97, rate: .9, air: .14, room: .2 }, lines: { ...LINES[KIND.HEALER], promote: ['Hipócrates aprovaria!'], poke: ['Primeiro, não causar dano. Depois, não cutucar!', 'Eu cuido de feridas, não de tédio!', 'Respire fundo...'], day: ['Bebam água! Fervam a água!', 'Mel e vinho. Cura quase tudo.'] } },
  [KIND.WORKER]: { lines: { ...LINES[KIND.WORKER], poke: ['Eu tenho mais o que fazer!', 'Tá me achando com cara de ouro?', 'Vou reclamar com Alexandre!'], day: ['De casa até aqui, a pé!', 'Minhas costas...', 'Que calor...'] } },
}, 2: {
  [KIND.ZOMBIE]: { lines: { select: ['Gália...', 'Fome... tanta fome...', 'Muralha...'], moan: ['Uuuh', 'Aaah'] } }, [KIND.RUNNER]: { lines: { select: ['Caçar...', 'Romano... corre...'], moan: ['Aaah', 'Hiii'] } }, [KIND.BRUTE]: { lines: { select: ['Derrubar... tudo...', 'Pequeno romano...'], moan: ['Oooh', 'Uuuh'] } }, [KIND.SPITTER]: { lines: { select: ['O arco... lembra...', 'Mirar...'], moan: ['Uuurgh', 'Aaargh'] } },
  [KIND.WORKER]: { lines: { ...LINES[KIND.WORKER], poke: ['Eu tenho mais o que fazer!', 'César pediu outra muralha. Outra!', 'Tá me achando com cara de ouro?'], day: ['Madeira pra muralha, madeira pra torre...', 'Minhas costas...', 'Em Roma já é hora do almoço.'] } },
}, 3: {
  [KIND.ZOMBIE]: { lines: { select: ['Frio... serra fria...', 'A passagem...', 'Ossos...'], moan: ['Uuuh', 'Aaah'] } }, [KIND.RUNNER]: { lines: { select: ['Mensagem... urgente...', 'Correr... avisar...'], moan: ['Aaah', 'Hiii'] } }, [KIND.BRUTE]: { lines: { select: ['Ferro... pesado...', 'Esmagar...'], moan: ['Oooh', 'Uuuh'] } }, [KIND.SPITTER]: { lines: { select: ['Armar... a besta...', 'Mirar...'], moan: ['Uuurgh', 'Aaargh'] } },
  [KIND.WORKER]: { lines: { ...LINES[KIND.WORKER], poke: ['Eu tenho mais o que fazer!', 'Vou contar pro Khan!', 'Tá me achando com cara de ovelha?'], day: ['Quem prendeu os cavalos?', 'Minhas costas...', 'Falta muito pro leite de égua?'] } },
  [KIND.HEALER]: { lines: { ...LINES[KIND.HEALER], heal: ['O céu te segura!', 'Respira com o tambor!', 'Vai ficar tudo bem.'], poke: ['Os espíritos também não gostam disso!', 'Eu cuido de feridas, não de tédio!', 'Respira fundo...'], day: ['O céu está limpo. Bom sinal.', 'Essas ervas são boas.'], night: ['Os mortos daqui não tiveram enterro.', 'Aguentem até o amanhecer!'] } },
} };
OTHERS[2][KIND.HEALER] = OTHERS[1][KIND.HEALER];
export const linesOf = (kind, battle) => OTHERS[battle]?.[kind]?.lines ?? LINES[kind];
export const voiceOf = (kind, battle) => OTHERS[battle]?.[kind]?.voice ?? VOICES[kind];
