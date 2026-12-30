# Última Alvorada

Jogo de estratégia por turnos em 3D que roda no navegador. Você tem 5 dias para segurar a base contra hordas de mortos, sozinho, em dupla ou em duelo online.

É um projeto de estudo. Eu queria ver na prática se LLMs se dão melhor escrevendo em [Blood](https://github.com/anomalyco/blood), uma linguagem nova, com compilador rígido. As regras do jogo são em Blood, compiladas para WebAssembly. A tela é JavaScript com three.js, e o online roda em Cloudflare Workers. O código foi escrito pelo Claude, e eu dirigi e testei.

## O que foi bom

- O compilador pega o que LLM costuma esquecer. Ao criar uma batalha nova, ele aponta os `match` que ficaram sem tratar.
- As mensagens de erro dizem como corrigir, então o modelo se acerta sozinho.
- Função que só lê não consegue alterar a partida. A previsão de ataques usa a mesma regra do turno real, sem risco de estragar nada.
- Os testes ficam junto do código. São 102, só das regras.
- Todas as regras viraram um wasm de 42 KB (gzip).

## O que foi ruim

- A linguagem é pré-alpha e pode mudar a qualquer momento.
- O modelo não conhece Blood de cor. Precisou ler a documentação e às vezes escrevia sintaxe de outra linguagem.
- Erro de lógica passa. O compilador não sabe se o zumbi escolheu o alvo errado, isso só apareceu em teste e jogando.
- Entre Blood e JavaScript os dados passam como bytes, com o formato escrito à mão nos dois lados. Ninguém confere se batem.

## Conclusão

Ajudou, principalmente quando o projeto cresceu. Mas foi um projeto só, e não fiz o mesmo jogo em outra linguagem para comparar. Rust, por exemplo, também pega boa parte desses erros.

## Rodar

Precisa do Blood 0.0.25, Clang 16+ e Python 3. O online também precisa do Node 22.19+.

    ./play.sh          # http://localhost:8080
    ./play-online.sh   # http://localhost:8787, com o modo online
    blood test         # testes das regras

three.js é MIT e a fonte Alegreya Sans é OFL.
