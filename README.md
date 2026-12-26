# Pé na Areia

Divide os gastos de uma viagem entre amigos. Você manda o link e a senha no grupo, cada um escolhe o personagem, cria um PIN e lança o que pagou. No fim, o sistema mostra o menor número de Pix que deixa todo mundo quite.

No ar em https://pe-na-areia.joaotapparo.workers.dev

<p align="center">
  <a href="docs/pe-na-areia.mp4"><img src="docs/pe-na-areia.gif" width="320" alt="Demonstração: a pessoa entra com a senha, escolhe o personagem, lança um jantar, tira quem não foi e quita o acerto com um Pix"></a><br>
  <a href="docs/pe-na-areia.mp4">Ver com som</a>. Nomes e gastos são inventados.
</p>

- **Compartilhado ou pessoal**, até item por item na mesma compra.
- **Pessoal é pessoal:** o servidor não entrega para ninguém, nem para o administrador, o gasto que a pessoa pagou para si mesma.
- **Sem sinal na praia:** o gasto fica guardado no celular e sobe quando a rede volta.
- **Acerto em poucos Pix**, com a chave de quem recebe e um botão para marcar como pago.
- **Admin** para quem criou a viagem: vê quem já entrou, cuida da turma, corrige gastos e exporta tudo para o Excel.

O visual está em [`DESIGN.md`](DESIGN.md) e o mockup em [`mockup/`](mockup).

## Como é feito

| Pasta | O que tem |
| --- | --- |
| `comum/` | a conta (divisão, saldos, acerto) e os esquemas, usados pelos dois lados |
| `servidor/` | API em Hono no Cloudflare Workers, com D1 |
| `web/` | as telas, em TypeScript sem framework |
| `e2e/` | testes com vários celulares ao mesmo tempo |

## Rodar no computador

```bash
pnpm install
echo "SEGREDO=$(openssl rand -hex 32)" > .dev.vars
pnpm dev
```

Em outro terminal, crie a viagem:

```bash
cp viagem.exemplo.json viagem.local.json
set -a; . ./.dev.vars; set +a
pnpm preparar
```

Abra http://localhost:8787 e entre com a senha do arquivo. `viagem.local.json` fica fora do git, porque tem os nomes e a senha. Rodar `preparar` de novo muda nomes e senha sem apagar gastos nem PINs, mas desfaz o que foi mudado na tela de admin. Com `--manter-senha`, a senha que está valendo fica como está.

Quem viaja em casal pode ser uma pessoa só no sistema, com `"weight": 2`: entra em cada divisão com duas partes.

Conferir tudo: `pnpm lint && pnpm typecheck && pnpm test && pnpm test:e2e`.

## Segurança

- PIN e senha são guardados com HMAC, com um segredo que só existe no servidor.
- Depois de 10 senhas ou 5 PINs errados, é preciso esperar 15 minutos.
- O primeiro a escolher um personagem cria o PIN dele. O administrador deve entrar antes de mandar o link, e pode zerar o PIN dos outros.
