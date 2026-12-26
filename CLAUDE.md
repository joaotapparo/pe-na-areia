# Pé na Areia

Divisão de gastos de viagem. Leia o `README.md` para a estrutura e o `DESIGN.md` antes de mexer em qualquer tela.

- Identificadores em português; campos JSON e colunas em inglês (snake_case). Sem comentários no código. TypeScript estrito, sem `any`.
- Repositório público: nome, apelido, senha e gasto de gente de verdade só em arquivos `*.local.*`, fora do git.
- Dinheiro é sempre inteiro em centavos.
- Item pessoal de quem pagou não sai do servidor para mais ninguém (`podeVer` em `servidor/dados.ts`), e não muda saldo.
- Toda escrita sobe `trip.version`; o celular pergunta por ela a cada 8 s.
- Um Pix só é aceito se estiver no acerto calculado pelo servidor naquele momento.
- Todo bug ganha primeiro um teste que falha. Publicar só com confirmação do dono.
