#!/usr/bin/env bash# Сборка фронта в nginx/html (том nginx монтирует эту папку с хоста).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
docker run --rm \
  -v "${ROOT}:/project" \
  -w /project/frontend \
  node:20-alpine \
  sh -c "npm ci && npm run build"
echo "Готово: ${ROOT}/nginx/html"
