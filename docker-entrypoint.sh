#!/bin/sh
set -e

echo "[CPE] Running safe Prisma migrations (migrate deploy)..."
/opt/tools/node_modules/.bin/prisma migrate deploy

echo "[CPE] Ensuring production essentials..."
NODE_PATH=/app/node_modules:/opt/tools/node_modules /opt/tools/node_modules/.bin/tsx prisma/seed.ts

echo "[CPE] Starting PartnerConnect Dashboard..."
exec node server.js
