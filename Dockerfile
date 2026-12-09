# Imagem única para os serviços migrate, web e worker (só o comando muda no compose).

FROM node:24-slim AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# Dependências completas, para o build.
FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# Build do Next (não precisa de .env: a validação do ambiente pula o build).
FROM base AS build
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build && rm -rf .next/cache

# Só dependências de produção (inclui o tsx, usado pelo worker e pelo migrate).
FROM base AS prod-deps
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund && npm cache clean --force

FROM base AS runtime
ENV NODE_ENV=production
COPY --from=prod-deps /app/node_modules ./node_modules
COPY package.json tsconfig.json next.config.ts ./
COPY src ./src
COPY drizzle ./drizzle
COPY scripts ./scripts
COPY --from=build --chown=node:node /app/.next ./.next
# Volume da sessão do WhatsApp (Fase 3): o diretório já existe com o dono certo.
RUN mkdir -p auth_whatsapp && chown node:node auth_whatsapp
USER node
EXPOSE 3000
CMD ["node_modules/.bin/next", "start"]
