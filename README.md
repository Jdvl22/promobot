# PromoBot

Painel web e bot para administrar grupos e canais de promoções: organiza por nicho, controla
quais estão abertos e acompanha o número de membros pelo Telegram.

![Lista de grupos no painel, com plataforma, nicho, status e membros](.github/imagens/grupos.png)

<sub>Telas com dados fictícios.</sub>

## O que já funciona

- **Grupos e canais:** cadastro, edição, filtros por plataforma, nicho e status (aberto, fechado, pausado).
- **Nichos:** cada grupo pertence a um nicho, como Games ou Tecnologia.
- **Telegram:** envio de mensagem de teste e contagem de membros, com os erros da API traduzidos para português.
- **Worker:** atualiza os membros de todos os grupos a cada 6 horas e guarda o histórico.
- **Login do dono:** senha com hash bcrypt e sessão em cookie criptografado.
- **Celular:** o painel se adapta a telas pequenas.

<details>
<summary>Ver mais telas</summary>

![Tela inicial com os totais de grupos e membros](.github/imagens/inicio.png)

<img src=".github/imagens/celular.png" alt="Lista de grupos no celular" width="300">

</details>

## Em desenvolvimento

A coleta e a publicação automática de ofertas ainda não existem. O WhatsApp já pode ser
escolhido no cadastro do grupo, mas o envio por ele não foi implementado.

## Tecnologias

| Parte | Ferramentas |
| --- | --- |
| Painel | Next.js 16, React 19, Tailwind CSS 4 |
| Bot e tarefas | Node.js 24, TypeScript, grammY, node-cron |
| Banco | PostgreSQL em produção, PGlite no desenvolvimento, Drizzle ORM |
| Validação e testes | Zod, Vitest |
| Deploy | Docker Compose, Caddy com HTTPS automático |

## Como o código está organizado

```
src/
  app/         telas e server actions do painel
  auth/        senha, sessão e proteção das rotas
  domain/      regras de negócio de grupos e nichos
  db/          esquema, conexão e migrações
  publishers/  integração com o Telegram
  worker/      processo das tarefas agendadas
tests/         testes automatizados
```

O painel e o worker são processos separados que compartilham o domínio e o banco. As
plataformas seguem a mesma interface (`Publisher`), então uma nova pode ser adicionada sem
mudar as regras de negócio.

## Rodar no seu computador

Requer Node 24.

```bash
npm install
cp .env.example .env      # DATABASE_URL já aponta para o PGlite em ./.data/pg
# preencha SESSION_SECRET e ADMIN_PASSWORD_HASH (veja o passo 5 de docs/deploy.md)
npm run db:migrate
npm run dev               # painel em http://localhost:3000
npm run worker            # worker
npm test
```

O PGlite só aceita **um processo por vez**: rode `npm run dev` **ou** `npm run worker`,
não os dois juntos. Para rodar ambos ao mesmo tempo, aponte o `DATABASE_URL` para um
Postgres de verdade (ex.: `postgres://usuario:senha@localhost:5432/promobot`).

## Deploy

O [guia de deploy](docs/deploy.md) mostra como colocar tudo numa VPS, com HTTPS, backup diário e
restauração.
