#!/usr/bin/env bash
# Backup do Postgres de produção: ./backups/promobot-AAAA-MM-DD_HHMM.sql.gz, mantém 14 dias.
# Uso (na pasta do projeto ou via cron): ./scripts/backup.sh
set -euo pipefail

cd "$(dirname "$0")/.."
mkdir -p backups

arquivo="backups/promobot-$(date +%Y-%m-%d_%H%M).sql.gz"
# `--clean --if-exists`: o arquivo restaura por cima de um banco já existente.
# Grava num temporário e só renomeia no fim, para nunca deixar um backup pela metade.
docker compose exec -T postgres pg_dump -U promobot -d promobot --clean --if-exists \
  | gzip > "$arquivo.tmp"
mv "$arquivo.tmp" "$arquivo"

find backups -name 'promobot-*.sql.gz' -mtime +14 -delete
find backups -name 'promobot-*.sql.gz.tmp' -mmin +60 -delete
echo "Backup salvo em $arquivo"
