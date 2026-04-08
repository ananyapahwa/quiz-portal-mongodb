#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
MONGO_DIR="${ROOT_DIR}/.local/mongodb"
DATA_DIR="${MONGO_DIR}/data"
LOG_DIR="${MONGO_DIR}/logs"

mkdir -p "${DATA_DIR}" "${LOG_DIR}"

if [ ! -f "${ROOT_DIR}/backend/.env" ]; then
  cp "${ROOT_DIR}/backend/.env.example" "${ROOT_DIR}/backend/.env"
fi

if [ ! -f "${ROOT_DIR}/frontend/.env.local" ]; then
  cp "${ROOT_DIR}/frontend/.env.example" "${ROOT_DIR}/frontend/.env.local"
fi

echo "Installing backend dependencies..."
npm --prefix "${ROOT_DIR}/backend" install

echo "Installing frontend dependencies..."
npm --prefix "${ROOT_DIR}/frontend" install

cat <<EOF

Local setup is ready.

MongoDB data directory:
${DATA_DIR}

Next steps:
1. npm run mongo:start
2. npm run seed:local
3. npm run dev:backend
4. npm run dev:frontend
EOF
