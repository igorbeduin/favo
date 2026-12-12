# Logo do Favo — rodada 3 (issue #40)

A rodada 2 (PRs #38 e #39) não agradou. As quatro opções eram ilustradas demais, com contorno grosso, brilho, sombra e uma abelhinha-adesivo, e todas usavam a mesma ideia de montar as letras com hexágonos. Esta rodada recomeça pelos princípios de construção de logo e abre o leque de ideias.

## O que a pesquisa diz (resumo)

- **Um logo identifica, não explica.** A simplicidade é o meio e a distinção é o objetivo (Paul Rand, citado em [Print](https://www.printmag.com/post/6-logo-tips-master-paul-rand)).
- **Um único ponto focal**, com uma forma de silhueta clara que sobreviva à redução ([Apple HIG, App icons](https://developer.apple.com/design/human-interface-guidelines/app-icons.md); [Smashing Magazine](https://www.smashingmagazine.com/2017/01/designing-better-app-icons/)).
- **Testar cedo em 16, 32 e 64 px** e evitar traço fino e detalhe miúdo ([DEV Community](https://dev.to/pixel_mosaic/logo-design-tips-we-use-in-our-design-studio-n8k)).
- **Se não funciona numa cor só, não está pronto.** E vem em kit, com o logo completo, uma versão empilhada e o ícone sozinho ([Vistaprint](https://www.vistaprint.com/hub/principles-of-logo-design)).
- **Nome curto pede logotipo.** "Favo" tem quatro letras e funciona bem só com o nome, com um símbolo que pode andar sozinho depois ([Inkbot Design](https://inkbotdesign.com/wordmark-vs-logomark/)).

## Como ler a prancha

Abra `index.html` no navegador (ou veja `png/prancha-1.png` a `png/prancha-3.png`). Cada cartão mostra:

1. a versão principal sobre creme;
2. a mesma versão sobre mel escuro, sobre mel noturno e **em uma cor só** (o teste mais duro);
3. o ícone de app em **64, 32 e 16 px**, no claro e no escuro.

O logotipo "favo" é desenhado à mão em código (traço único e redondo), sem fonte externa e sem imagem gerada por IA. Qualquer símbolo da família 1 ou 3 pode ser combinado com qualquer logotipo da família 2.

## As 24 versões

| # | Nome | Família | Ideia |
| --- | --- | --- | --- |
| 01 | Mesa | Símbolo + nome | Mesa hexagonal vista de cima com seis lugares |
| 02 | Encontro | Símbolo + nome | Dois favos que se cruzam, com mel na interseção |
| 03 | Pino | Símbolo + nome | Pino de mapa com cabeça de favo |
| 04 | Conversa | Símbolo + nome | Balão de conversa hexagonal com reticências |
| 05 | Trio | Símbolo + nome | Três células formando um grupo |
| 06 | Célula F | Símbolo + nome | f vazado numa célula cheia |
| 07 | Seis | Símbolo + nome | Favo em seis fatias, uma por amigo |
| 08 | Sofá | Símbolo + nome | Nicho hexagonal com sofá, a ideia original reduzida ao mínimo |
| 09 | Abelha geométrica | Símbolo + nome | Corpo de favo listrado e duas asas |
| 10 | Agenda | Símbolo + nome | Célula-calendário com visto de presença |
| 11 | Volta | Símbolo + nome | A abelha fecha a volta do favo |
| 12 | Gota | Símbolo + nome | Gota de mel com célula vazada |
| 13 | favo leve | Só o nome | Traço único, o o vira célula |
| 14 | favo com pingo | Só o nome | Mel pingando do travessão do f |
| 15 | favo celular | Só o nome | a e o com miolo de favo |
| 16 | FAVO geométrico | Só o nome | Caixa alta, A sem travessão e O de favo cheio |
| 17 | Etiqueta | Só o nome | Nome dentro de etiqueta de pote de mel |
| 18 | Bloco fa/vo | Só o nome | Nome em duas linhas dentro de um favo |
| 19 | f de favo | Monograma | O f nasce do vértice e o travessão é a parede |
| 20 | Favo cheio | Monograma | Célula com mel pela metade |
| 21 | Núcleo | Monograma | Célula dentro de célula, girada 30° |
| 22 | Selo | Monograma | Selo redondo com a frase do produto |
| 23 | Lugar | Monograma | Célula de mel com o pino do lugar vazado |
| 24 | Rosto de abelha | Monograma | Célula que sorri, com antenas |

## Pré-seleção do agente

Pelos critérios acima (ponto focal único, leitura a 16 px e uma cor só), estas são as mais fortes:

- **02 Encontro**: a ideia mais própria do produto (o encontro é a interseção) e continua legível em uma cor só.
- **19 f de favo**: o monograma mais original e funciona como ícone de app.
- **21 Núcleo**: a mais simples e resistente em 16 px, boa como ícone neutro.
- **23 Lugar**: a que diz mais rápido o que o app faz (marcar lugar com o grupo).
- Para o nome, **13 favo leve** ou **14 favo com pingo**.

As que não passam bem no teste de 16 px são 08 Sofá, 18 Bloco e 22 Selo. Ficam como logo de apoio (selo, adesivo, splash) e não como ícone.

## Regerar

```bash
node docs/design/logo-rodada-3/gerar.mjs
```

Gera `svg/` (versão clara, versão noturna e ícone de cada uma), `index.html` e `prancha-1..3.html`. As capturas em `png/` foram feitas com Chrome headless em 1440 px.
