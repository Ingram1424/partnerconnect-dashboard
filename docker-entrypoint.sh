#!/bin/sh
set -e

echo "[CPE] Running safe Prisma migrations (migrate deploy)..."
npx prisma migrate deploy

echo "[CPE] Ensuring production essentials (company settings & admin account)..."
npx tsx prisma/seed.ts

echo "[CPE] Starting Chang Pround Engineering Partner Dashboard..."
exec node server.js
