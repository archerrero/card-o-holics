#!/usr/bin/env bash
# Runs on the droplet after GitHub Actions has synced the app and the env file.
set -euo pipefail

APP_ROOT=/opt/card-o-holics/app
ENV_FILE=/opt/card-o-holics/.env
COMPOSE_FILE="${APP_ROOT}/deploy/docker-compose.yml"
NGINX_AVAILABLE=/etc/nginx/sites-available/card-o-holics
NGINX_ENABLED=/etc/nginx/sites-enabled/card-o-holics
RENDERED=/opt/card-o-holics/card-o-holics.nginx.conf
BACKUP=/opt/card-o-holics/card-o-holics.nginx.conf.bak

if [[ ! -f "${ENV_FILE}" ]]; then
  echo "Missing ${ENV_FILE}. The deploy workflow writes this file from GitHub secrets."
  exit 1
fi

if ! command -v docker >/dev/null 2>&1 || [[ ! -x /usr/bin/node ]]; then
  echo "Docker or Node.js is missing. Run deploy/bootstrap.sh as root on the droplet."
  exit 1
fi

compose() {
  docker compose --env-file "${ENV_FILE}" --project-directory "${APP_ROOT}/deploy" -f "${COMPOSE_FILE}" "$@"
}

compose up -d

postgres_ready=0
for _ in $(seq 1 30); do
  if compose exec -T postgres pg_isready -U cardoholics -d cardoholics >/dev/null 2>&1; then
    postgres_ready=1
    break
  fi
  sleep 2
done

if [[ "${postgres_ready}" -ne 1 ]]; then
  echo "Postgres did not become ready."
  compose logs --tail 40 postgres || true
  exit 1
fi

if [[ -f "${APP_ROOT}/node_modules/drizzle-kit/bin.cjs" ]]; then
  drizzle_kit="${APP_ROOT}/node_modules/drizzle-kit/bin.cjs"
elif [[ -f "${APP_ROOT}/apps/api/node_modules/drizzle-kit/bin.cjs" ]]; then
  drizzle_kit="${APP_ROOT}/apps/api/node_modules/drizzle-kit/bin.cjs"
else
  echo "drizzle-kit is missing from the synced app."
  exit 1
fi

cd "${APP_ROOT}/apps/api"
node --env-file="${ENV_FILE}" "${drizzle_kit}" migrate

sudo -n /usr/bin/cp "${APP_ROOT}/deploy/card-o-holics-api.service" /etc/systemd/system/card-o-holics-api.service
sudo -n /usr/bin/systemctl daemon-reload
sudo -n /usr/bin/systemctl enable card-o-holics-api
sudo -n /usr/bin/systemctl restart card-o-holics-api

python3 "${APP_ROOT}/deploy/render-nginx.py" \
  "${ENV_FILE}" \
  "${APP_ROOT}/deploy/nginx/card-o-holics.conf.template" \
  "${RENDERED}"

if [[ -f "${NGINX_AVAILABLE}" ]]; then
  sudo -n /usr/bin/cp "${NGINX_AVAILABLE}" "${BACKUP}"
fi

sudo -n /usr/bin/cp "${RENDERED}" "${NGINX_AVAILABLE}"
sudo -n /usr/bin/ln -sfn "${NGINX_AVAILABLE}" "${NGINX_ENABLED}"
sudo -n /usr/bin/rm -f /etc/nginx/sites-enabled/default

if sudo -n /usr/sbin/nginx -t; then
  sudo -n /usr/bin/systemctl reload nginx
else
  echo "nginx rejected the new site. Confirm the certificate exists for the APP_URL hostname."
  if [[ -f "${BACKUP}" ]]; then
    sudo -n /usr/bin/cp "${BACKUP}" "${NGINX_AVAILABLE}"
    sudo -n /usr/sbin/nginx -t
    sudo -n /usr/bin/systemctl reload nginx
  fi
  exit 1
fi

api_ready=0
http_code=""
for _ in $(seq 1 30); do
  http_code="$(curl -s -o /dev/null -w "%{http_code}" --max-time 2 http://127.0.0.1:3000/graphql || true)"
  if [[ -n "${http_code}" && "${http_code}" != "000" ]]; then
    api_ready=1
    break
  fi
  sleep 1
done

if [[ "${api_ready}" -ne 1 ]]; then
  echo "The API did not answer on port 3000."
  systemctl status card-o-holics-api --no-pager || true
  journalctl -u card-o-holics-api -n 50 --no-pager || true
  exit 1
fi

echo "Deploy finished. The API answered HTTP ${http_code}."
