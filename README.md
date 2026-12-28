# Última Alvorada

Jogo de estratégia por turnos em 3D, no navegador. As grandes batalhas da história, na noite em que os mortos se levantaram: resista por 5 dias e 5 noites com Alexandre, Júlio César, Gêngis Khan ou o Comandante.

- **Sozinho**, **a dois na mesma base** ou em **duelo**, no mesmo computador ou pela internet.
- Sem sorte: o jogo mostra quem será atacado, e com quanto dano, antes de você encerrar o turno.
- Modelos, sons e vozes são feitos por código.

## Como é feito

| Pasta | O que tem |
|---|---|
| `src/` | Todas as regras, em [Blood](https://github.com/anomalyco/blood), compiladas para WebAssembly |
| `web/` | A tela: JavaScript e three.js. Desenha e toca o que as regras respondem |
| `online/` | O serviço que guarda as partidas e repassa as ordens, em Cloudflare Workers |

As regras dão sempre o mesmo resultado para as mesmas ordens. Por isso o modo online só envia as ordens, e cada navegador refaz a partida.

## Rodar

Precisa do Blood (feito com a versão 0.0.25), do Clang 16 ou mais novo e do Python 3.

```sh
./play.sh          # http://localhost:8080
blood test         # testes das regras
```

Para o modo online, precisa também do Node.js 22.19 ou mais novo:

```sh
./play-online.sh   # http://localhost:8787, só neste computador
./publish.sh       # publica na sua conta da Cloudflare
```

## Créditos

[three.js](https://threejs.org) (licença MIT) e a fonte Alegreya Sans (licença OFL). As licenças estão em `web/vendor/` e `web/fonts/`.
