#!/usr/bin/env bash
set -e
echo "==> Starting Postgres + Redis"
docker compose up -d
echo "==> Waiting for Postgres..."
sleep 5
echo "==> API setup"
cd apps/api
cp -n .env.example .env 2>/dev/null || true
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run seed
echo "==> Start API with: cd apps/api && npm run start:dev"
echo "==> Start Web with: cd apps/web && cp -n .env.example .env.local && npm install && npm run dev"
