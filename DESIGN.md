# DESIGN.md — padrão visual do Pé na Areia

Vale para toda tela nova. A referência é `mockup/`, que funciona de verdade: em dúvida, copie de lá.

## 1. A ideia

**Cada tela é uma página de gibi de praia dos anos 80.** Quadros de cor chapada, moldura preta, desenho de traço grosso e letreiro pesado. O clima é de capa de jogo de crime em Miami, só que o crime é dever o milho.

Os desenhos, o letreiro e os textos são nossos. Não copiar logo, fonte, personagem ou arte de jogo nenhum: o repositório é público.

## 2. Quem usa e onde

Gente que recebeu o link no grupo, na praia, com uma mão livre. Cada tela responde a uma pergunta:

| Tela | Pergunta |
| --- | --- |
| Entrar | É aqui mesmo? |
| Quem é você | Qual personagem é o meu? |
| Gastos | Estou devendo ou recebendo? |
| Novo gasto | Quanto foi e de quem é? |
| Acerto | Para quem eu faço o Pix? |

## 3. Personagens

Cada pessoa da viagem é um personagem, e ele nasce do apelido: caramelo de topete com um raio, pirâmide que pesca, coração partido, gavião, onigiri, casal de faraós. Milho e drinque ficam de reserva para quem entrar depois. Aparece onde a pessoa aparece (lista, divisão, acerto), sempre com o apelido por perto. O apelido é o nome em todo o sistema; o nome de verdade só aparece na escolha do personagem. Gente nova ganha desenho novo; não repetir com outra cor. Casal que divide a conta é um personagem só, com os dois no desenho, e os verbos vão para o plural.

Quem não é pessoa: o sol mostra a situação (sorri quando você recebe, sua quando você deve), o celular é do acerto, a kombi é a viagem.

O apelido pode ser longo ou em outro alfabeto: "Rei do Camarote" quebra em duas linhas, e letra japonesa usa a Dela Gothic One.

O repositório é público. Nome e apelido de gente de verdade ficam em `mockup/turma.local.js`, fora do git; `turma.js` tem nomes inventados.

**Como desenhar** (`arte.js`):
- Área de 100 × 100, cantos e pontas arredondados.
- Três camadas por forma: a cor, um traço `sol` deslocado 1,1 para a direita e 1 para baixo, e o traço preto por cima. O traço amarelo torto imita impressão barata e dá a graça.
- Traço de 2,3 a 2,8 no contorno e de 1,3 a 1,8 no detalhe. Sem degradê nem sombra esfumada.
- Todo personagem usa óculos escuros e pode ter um objeto só dele (o raio, a vara de pesca). O objeto fica do lado direito e acima de 70% da altura: a etiqueta do nome cobre o canto de cima à esquerda, e o apelido cobre o pé.
- O que se mexe fica em grupo próprio, com `g(movimento, x, y, desenho)`; x e y são o eixo.

## 4. Cores

| Nome | Valor | Uso |
| --- | --- | --- |
| `preto` | `#0b070a` | moldura, fundo, contorno |
| `branco` | `#fff8f0` | letreiro, linhas da lista, campos |
| `sol` | `#fab20f` | **botão principal** e seleção |
| `azul` | `#3a5fba` | você recebe, valor |
| `magenta` | `#e8379c` | **você deve** |
| `rosa` | `#ff8598` | letra de pincel, Compartilhado |
| `laranja` | `#ffad55` | gasto pessoal, missão cumprida |
| `lilas` | `#c568b6` | acerto |
| `menta` | `#a5e3d8` | pago, aviso |

- A cor nunca fala sozinha: "você deve", "pessoal" e "pago" estão sempre escritos.
- Texto miúdo só em preto sobre cor clara ou branco sobre preto, por causa do sol na tela. Sobre azul e magenta, só letreiro com contorno.
- O desenho do fundo do personagem pode usar magenta; ali é cenário, não dívida.

## 5. Letra

- **Passion One 900** (`.letreiro`): títulos e valores grandes, brancos, com contorno e sombra pretos empilhados. Só acima de 40.
- **Passion One 400:** botões e valores da lista, de 24 a 40. O 900 embola nesse tamanho.
- **Yellowtail** (`.pincel`): subtítulos curtos, inclinados 2 graus. Nunca em botão nem em frase.
- **Rubik:** o resto. Nada abaixo de 16.

## 6. Forma

- Quadro com os quatro cantos levemente tortos (`clip-path`), nunca arredondado. Vizinhos entortam para lados diferentes.
- Vão preto de 7 a 10 entre quadros. Sem borda colorida, sombra difusa ou vidro.
- Toque de 52 no mínimo; o botão principal tem 62 e fica no pé da tela, um por tela.
- No celular, uma coluna até 480 px. No computador, veja a seção 7.

## 7. Celular e computador

O celular vem primeiro: a tela nasce em 390 px e só depois ganha a versão larga. Tudo que se faz em um se faz no outro.

De 900 px para cima, a página vira **página dupla de gibi**, até 1280 px no centro:

| Tela | Celular | Computador |
| --- | --- | --- |
| Entrar | capa em cima, senha embaixo | capa na altura toda, senha ao lado |
| Quem é você | 2 colunas | 3 colunas |
| Gastos e Acerto | duas telas | uma só, lado a lado |
| Novo gasto | uma coluna | o que foi à esquerda, quem divide à direita |
| Detalhe e item | folha que sobe do pé | janela no meio |

- Aumentar o desenho e o letreiro, não o texto comum, que fica no mesmo tamanho.
- O botão principal vai para o alto na página de gastos e fica preso no pé no novo gasto.
- O mouse só acrescenta graça (o personagem balança, a linha acende). Nada depende dele.
- Mudar a largura da janela no meio de um lançamento não apaga nada.

## 8. Texto

- Português de conversa: "Quem pagou?", "Missão cumprida".
- A piada fica no título; valor, nome e botão são sempre literais.
- Erro diz o que fazer: "Senha errada. Confira a mensagem no grupo."

## 9. Movimento

O sistema é bem animado, e cada movimento tem um motivo.

| Momento | O que acontece | Tempo |
| --- | --- | --- |
| Abrir | quadros entram um a um, o título carimba | 0,8 s |
| Trocar de tela | corte de cena: faixas coloridas saem na diagonal | 0,5 s |
| Escolher personagem | o quadro dele cresce até virar a tela seguinte | 0,5 s |
| Saldo mudou | o valor conta do antigo até o novo | 0,75 s |
| Lançar gasto | a linha nova cai na lista e acende | 0,6 s |
| Tirar ou pôr alguém | o personagem pula ou fica cinza, o valor de cada um salta | 0,3 s |
| Marcar Pix | moedas voam de quem paga até quem recebe, depois "Missão cumprida" com confete | 1 s + 2,6 s |
| Último Pix | a turma toda aparece: "Todo mundo quite" | 4,2 s |
| Erro | o campo treme | 0,35 s |

- **Vida própria** só nos desenhos grandes (`vivo`): cabeça que balança, coração que bate, gavião que abre o bico, raio que cai, peixe que balança na linha. O clarão do raio pisca no máximo duas vezes seguidas, a cada 4 segundos. Na lista, o personagem fica parado, para não disputar com o valor.
- A tela nova já responde ao toque durante o corte. Animação não faz ninguém esperar; a do Pix fecha com um toque.
- Chegar com `cubic-bezier(0.2, 1.4, 0.4, 1)`, que passa um pouco do ponto e volta. Nada entra em linha reta.
- Mexer só em `transform` e `opacity`, para rodar liso em celular fraco. A cor da linha nova é a exceção.
- Com "reduzir movimento" ligado, tudo troca na hora e os personagens param.

## 10. Não fazer

- Esconder ação em gesto ou ícone sem nome.
- Mostrar gasto pessoal de uma pessoa para as outras.
- Pôr desenho onde ele não identifica alguém nem mostra uma situação.
- Arma, dinheiro voando ou violência: o tema é a praia, não o crime.

## 11. Conferência antes de entregar

- [ ] Funciona com uma mão, em 360 px de largura?
- [ ] A versão de computador cabe em 900, 1280 e 1680 px, sem rolar para o lado?
- [ ] Texto de 16 ou mais e toque de 52 ou mais?
- [ ] Nome comprido e valor acima de R$ 10.000 cabem na moldura?
- [ ] Dá para usar sem enxergar as cores?
- [ ] Funciona com teclado, leitor de tela e movimento reduzido?
