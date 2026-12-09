# Colocar o PromoBot no ar

[← Voltar ao README](../README.md)

## Colocar no ar numa VPS

Em produção tudo roda com Docker Compose: Postgres, as migrações, o painel (`web`), o
`worker` e o Caddy, que cuida do HTTPS (cadeado) sozinho.

### 1. Contratar a VPS

Qualquer provedor serve (Hetzner, Contabo, DigitalOcean, Hostinger, Magalu Cloud...).
Escolha **Ubuntu 24.04**, **2 GB de RAM** ou mais. Anote o **IP** da máquina e entre nela:

```bash
ssh root@IP_DA_VPS
```

Recomendado em máquinas de 2 GB (dá folga para o build): criar 2 GB de swap.

```bash
fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
echo '/swapfile none swap sw 0 0' >> /etc/fstab
```

### 2. Instalar o Docker

```bash
curl -fsSL https://get.docker.com | sh
docker compose version   # deve mostrar a versão, sem erro
```

### 3. Apontar o domínio

No painel onde você comprou o domínio (Registro.br, Cloudflare, Hostinger...), crie um
**registro A**: nome `promo` (ou `@` para o domínio raiz) → valor `IP_DA_VPS`.
Se usar Cloudflare, deixe a nuvem **cinza** (sem proxy). Pode levar de minutos a algumas
horas para propagar; confira com `ping promo.seudominio.com.br` (tem que responder o IP da VPS).

### 4. Copiar o projeto para a VPS

```bash
git clone URL_DO_REPOSITORIO /opt/promobot
cd /opt/promobot
```

(Sem git: copie a pasta do seu PC com `scp -r promobot root@IP_DA_VPS:/opt/`, sem a
`node_modules`.)

### 5. Criar o `.env`

```bash
cp .env.example .env
nano .env
```

Preencha (salvar no nano: `Ctrl+O`, Enter, `Ctrl+X`):

| Variável | Valor |
| --- | --- |
| `SESSION_SECRET` | saída de `openssl rand -base64 48` |
| `ADMIN_PASSWORD_HASH` | a linha impressa pelo `hash-senha` (abaixo) |
| `TELEGRAM_BOT_TOKEN` | token do @BotFather (pode ficar vazio) |
| `DOMINIO` | ex.: `promo.seudominio.com.br` (sem `https://`) |
| `POSTGRES_PASSWORD` | saída de `openssl rand -hex 24` |
| `DATABASE_URL` | deixe como está: o compose troca pelo Postgres |

**Hash da senha do painel.** No seu PC, dentro da pasta do projeto (com `npm install` já
feito):

```bash
npm run hash-senha -- 'sua senha aqui'
```

Ele imprime a linha pronta, por exemplo:

```
ADMIN_PASSWORD_HASH="\$2b\$12\$abc...xyz"
```

Copie **a linha inteira, do jeito que está**: com as aspas duplas e com `\$` no lugar de
cada `$`. Motivo: o Next e o Docker Compose tratam `$NOME` no `.env` como variável e
apagariam pedaços do hash. Entre aspas duplas, os dois leem `\$` como um `$` literal.
Sem as aspas o Compose recusa o arquivo (`invalid template`); com `$` sem barra o painel
recusa o hash no boot (`Variável de ambiente ausente ou inválida: ADMIN_PASSWORD_HASH`).

Sem Node no PC? Gere na própria VPS: preencha as outras variáveis, rode
`docker compose build` e depois
`docker compose run --rm --no-deps web npm run hash-senha -- 'sua senha aqui'`.

### 6. Subir tudo

```bash
docker compose up -d --build
docker compose ps
```

O primeiro build demora alguns minutos. No `ps`, `postgres`, `web`, `worker` e `caddy`
devem estar `running` e o `migrate` `exited (0)` (ele aplica as migrações e sai — é normal).
Abra `https://promo.seudominio.com.br`: deve aparecer o login, com cadeado.

### 7. Backup diário

O `scripts/backup.sh` salva o banco em `backups/promobot-DATA.sql.gz` e apaga os com mais
de 14 dias. Para rodar todo dia às 03:00:

```bash
chmod +x scripts/backup.sh
crontab -e
```

e acrescente a linha:

```
0 3 * * * cd /opt/promobot && mkdir -p backups && ./scripts/backup.sh >> backups/backup.log 2>&1
```

Teste na hora com `./scripts/backup.sh`. Para conferir se o backup da madrugada rodou:
`tail backups/backup.log` (cada execução boa termina em `Backup salvo em ...`). Os backups ficam na própria VPS: de vez em
quando copie para o seu PC (`scp root@IP_DA_VPS:/opt/promobot/backups/*.gz .`).

## Dia a dia

Sempre dentro de `/opt/promobot`.

**Ver logs**

```bash
docker compose logs -f web       # painel (Ctrl+C para sair)
docker compose logs -f worker    # publicações e tarefas agendadas
docker compose logs migrate      # resultado das migrações
```

**Atualizar para a versão nova**

```bash
git pull
docker compose up -d --build
```

As migrações rodam sozinhas antes de o `web` e o `worker` voltarem.

**Mudou o `.env`?** `docker compose up -d` (recria os serviços com os valores novos).

**Mudou o `POSTGRES_PASSWORD` depois do primeiro `up`?** O Postgres só aplica essa senha
ao criar o volume; trocar no `.env` não muda a senha dentro do banco, e o `migrate` falha com
`password authentication failed`. Troque também lá dentro:
`docker compose exec postgres psql -U promobot -d promobot -c "ALTER USER promobot PASSWORD 'a-senha-nova'"`
e rode `docker compose up -d`. (Se ainda não há dados, dá para recriar o volume com
`docker compose down -v` — isso **apaga o banco inteiro**.)

**Sessões:** o login dura 30 dias, e trocar a senha (`ADMIN_PASSWORD_HASH`) não desconecta
quem já entrou. Para forçar todos a entrar de novo, gere outro `SESSION_SECRET` e rode
`docker compose up -d`.

**Restaurar um backup** (substitui todo o conteúdo do banco pelo do arquivo):

```bash
docker compose stop web worker
gunzip -c backups/promobot-2026-11-27_0300.sql.gz | docker compose exec -T postgres psql -v ON_ERROR_STOP=1 -U promobot -d promobot
docker compose start web worker
```

**Parar tudo:** `docker compose down` (os dados ficam guardados nos volumes; **nunca** use
`down -v`, que apaga o banco).
