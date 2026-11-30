#!/usr/bin/env bash
# NEXORA CREATIVE S.A.C. - Respaldo automatizado de PostgreSQL (Linux / WSL / Git Bash)
# Uso:      DATABASE_URL="postgresql://..." ./scripts/backup.sh
# Cron:     0 2 * * * /ruta/NEXORA_v1/scripts/backup.sh >> /ruta/NEXORA_v1/backups/cron.log 2>&1
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
BACKUP_DIR="${BACKUP_DIR:-$SCRIPT_DIR/../backups}"
RETENTION_DAYS="${RETENTION_DAYS:-28}"
ENV_FILE="${ENV_FILE:-$SCRIPT_DIR/../server/.env}"
LOG_FILE="$BACKUP_DIR/backup.log"
mkdir -p "$BACKUP_DIR"

log() { echo "$(date '+%Y-%m-%d %H:%M:%S') [$1] $2" | tee -a "$LOG_FILE"; }
trap 'log ERROR "El respaldo falló (línea $LINENO)"' ERR

# Cadena de conexión: variable de entorno o server/.env
if [[ -z "${DATABASE_URL:-}" && -f "$ENV_FILE" ]]; then
  DATABASE_URL="$(grep -E '^\s*DATABASE_URL\s*=' "$ENV_FILE" | head -n1 | cut -d= -f2- | tr -d '"'"'"' ')"
fi
[[ -z "${DATABASE_URL:-}" ]] && { log ERROR "DATABASE_URL no definida"; exit 1; }
[[ "$DATABASE_URL" != *sslmode=* ]] && DATABASE_URL="${DATABASE_URL}$([[ "$DATABASE_URL" == *\?* ]] && echo '&' || echo '?')sslmode=require"

STAMP="$(date +%Y%m%d_%H%M)"
FILE="$BACKUP_DIR/nexora_backup_$STAMP.dump"

log INFO "Inicio del respaldo -> $FILE"
START=$(date +%s)
pg_dump --dbname="$DATABASE_URL" --format=custom --no-owner --no-privileges --file="$FILE"

# Verificación del archivo generado
[[ -s "$FILE" ]] || { log ERROR "Archivo vacío"; exit 1; }
OBJETOS=$(pg_restore --list "$FILE" | grep -vc '^;' || true)
log INFO "Respaldo OK: $(du -h "$FILE" | cut -f1), $OBJETOS objetos, $(( $(date +%s) - START )) s"

# Política de retención
find "$BACKUP_DIR" -name 'nexora_backup_*.dump' -type f -mtime +"$RETENTION_DAYS" -print -delete \
  | while read -r f; do log INFO "Eliminado por retención: $(basename "$f")"; done
