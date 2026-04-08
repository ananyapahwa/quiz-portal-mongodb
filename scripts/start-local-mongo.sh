#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
MONGO_HOST="${MONGO_HOST:-127.0.0.1}"
MONGO_PORT="${MONGO_PORT:-27017}"
MONGO_DIR="${ROOT_DIR}/.local/mongodb"
DATA_DIR="${MONGO_DATA_DIR:-${MONGO_DIR}/data}"
LOG_DIR="${MONGO_LOG_DIR:-${MONGO_DIR}/logs}"
PID_FILE="${MONGO_PID_FILE:-${MONGO_DIR}/mongod.pid}"
LOG_FILE="${MONGO_LOG_FILE:-${LOG_DIR}/mongod.log}"

mkdir -p "${DATA_DIR}" "${LOG_DIR}"

if ! command -v mongod >/dev/null 2>&1; then
  echo "mongod is not installed or not on PATH."
  exit 1
fi

if command -v mongosh >/dev/null 2>&1; then
  if mongosh --quiet --host "${MONGO_HOST}" --port "${MONGO_PORT}" --eval "db.adminCommand({ ping: 1 })" >/dev/null 2>&1; then
    echo "MongoDB is already running at mongodb://${MONGO_HOST}:${MONGO_PORT}"
    exit 0
  fi
fi

if command -v lsof >/dev/null 2>&1; then
  if lsof -nP -iTCP:"${MONGO_PORT}" -sTCP:LISTEN >/dev/null 2>&1; then
    echo "Port ${MONGO_PORT} is already in use by another process."
    exit 1
  fi
fi

echo "Starting MongoDB on mongodb://${MONGO_HOST}:${MONGO_PORT}"
nohup mongod \
  --dbpath "${DATA_DIR}" \
  --bind_ip "${MONGO_HOST}" \
  --port "${MONGO_PORT}" \
  --logappend \
  >> "${LOG_FILE}" 2>&1 &

MONGO_PID=$!
echo "${MONGO_PID}" > "${PID_FILE}"

for _ in $(seq 1 20); do
  if command -v mongosh >/dev/null 2>&1; then
    if mongosh --quiet --host "${MONGO_HOST}" --port "${MONGO_PORT}" --eval "db.adminCommand({ ping: 1 })" >/dev/null 2>&1; then
      echo "MongoDB started successfully."
      echo "PID: ${MONGO_PID}"
      echo "Log: ${LOG_FILE}"
      exit 0
    fi
  fi
  sleep 1
done

echo "MongoDB did not become ready in time. Check ${LOG_FILE}"
exit 1
