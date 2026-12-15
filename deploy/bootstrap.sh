#!/usr/bin/env bash
# One-time droplet setup. Run as root on Ubuntu 24.04 from this directory:
# APP_DOMAIN=cards.example CERTBOT_EMAIL=you@example.com DEPLOY_PUBLIC_KEY='ssh-ed25519 AAAA... card-o-holics-deploy' bash deploy/bootstrap.sh
set -euo pipefail

if [[ "$(id -u)" -ne 0 ]]; then
  echo "Run this script as root on the droplet."
  exit 1
fi

APP_DOMAIN="${APP_DOMAIN:?Set APP_DOMAIN to the public hostname.}"
CERTBOT_EMAIL="${CERTBOT_EMAIL:?Set CERTBOT_EMAIL so Lets Encrypt can reach you.}"

if [[ ! "${APP_DOMAIN}" =~ ^[A-Za-z0-9.-]+$ || "${APP_DOMAIN}" != *.* ]]; then
  echo "APP_DOMAIN must be a hostname."
  exit 1
fi

if [[ ! "${CERTBOT_EMAIL}" =~ ^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$ ]]; then
  echo "CERTBOT_EMAIL must be an email address."
  exit 1
fi

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
for path in \
  "${script_dir}/accept_release.py" \
  "${script_dir}/card-o-holics-api.sh" \
  "${script_dir}/card-o-holics-api.service" \
  "${script_dir}/docker-compose.yml" \
  "${script_dir}/install_server_env.py" \
  "${script_dir}/render-nginx.py" \
  "${script_dir}/nginx/card-o-holics.conf.template"
do
  if [[ ! -f "${path}" ]]; then
    echo "Missing ${path}. Copy the deploy directory to the server and run this script from there."
    exit 1
  fi
  if [[ -n "$(find "${path}" -perm /022 -print -quit)" ]]; then
    echo "Refusing to install ${path} because group or others can write it."
    exit 1
  fi
done

export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y ca-certificates curl nginx certbot docker.io docker-compose-v2 python3 openssl

need_node=1
if command -v node >/dev/null 2>&1; then
  node_major="$(node -p 'process.versions.node.split(".")[0]')"
  if [[ "${node_major}" -ge 22 ]]; then
    need_node=0
  fi
fi
if [[ "${need_node}" -eq 1 ]]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi

if ! id deploy >/dev/null 2>&1; then
  adduser --disabled-password --gecos "" deploy
fi
usermod -s /bin/bash deploy
if ! id api >/dev/null 2>&1; then
  adduser --system --group --no-create-home --shell /usr/sbin/nologin api
fi
gpasswd -d deploy docker >/dev/null 2>&1 || true
gpasswd -d deploy adm >/dev/null 2>&1 || true

install -d -o root -g root -m 755 /etc/card-o-holics
install -d -o deploy -g deploy -m 755 /opt/card-o-holics
install -d -o deploy -g deploy -m 755 /opt/card-o-holics/releases
install -d -o root -g root -m 755 /usr/local/sbin
install -d -m 755 /var/www/certbot

for cmd in /usr/bin/systemctl /usr/sbin/nginx /usr/bin/docker /usr/bin/node; do
  if [[ ! -x "${cmd}" ]]; then
    echo "Expected ${cmd} to exist after installing packages."
    exit 1
  fi
done

sudoers="$(mktemp)"
cat > "${sudoers}" << 'EOF'
Defaults:deploy !requiretty
deploy ALL=(root) NOPASSWD: /usr/bin/systemctl restart card-o-holics-api
EOF
visudo -cf "${sudoers}"
install -m 440 "${sudoers}" /etc/sudoers.d/card-o-holics-deploy
rm -f "${sudoers}"

install -o root -g root -m 755 "${script_dir}/accept_release.py" /usr/local/sbin/card-o-holics-accept-release
install -o root -g root -m 755 "${script_dir}/card-o-holics-api.sh" /usr/local/sbin/card-o-holics-api
install -o root -g root -m 644 "${script_dir}/docker-compose.yml" /etc/card-o-holics/docker-compose.yml
install -o root -g root -m 644 "${script_dir}/card-o-holics-api.service" /etc/systemd/system/card-o-holics-api.service

install -d -m 700 -o deploy -g deploy /home/deploy/.ssh
auth="/home/deploy/.ssh/authorized_keys"
if [[ -n "${DEPLOY_PUBLIC_KEY:-}" ]]; then
  DEPLOY_PUBLIC_KEY="${DEPLOY_PUBLIC_KEY//$'\r'/}"
  DEPLOY_PUBLIC_KEY="${DEPLOY_PUBLIC_KEY%$'\n'}"
  if [[ "${DEPLOY_PUBLIC_KEY}" == *$'\n'* || "${DEPLOY_PUBLIC_KEY}" == *command=* ]]; then
    echo "DEPLOY_PUBLIC_KEY must be one plain OpenSSH public key line."
    exit 1
  fi
  key_prefix="${DEPLOY_PUBLIC_KEY%% *}"
  case "${key_prefix}" in
    ssh-ed25519 | ssh-rsa | ecdsa-sha2-nistp256 | ecdsa-sha2-nistp384 | ecdsa-sha2-nistp521 | sk-ssh-ed25519@openssh.com | sk-ecdsa-sha2-nistp256@openssh.com) ;;
    *)
      echo "DEPLOY_PUBLIC_KEY must be one OpenSSH public key line."
      exit 1
      ;;
  esac
  if [[ "${DEPLOY_PUBLIC_KEY}" != *" "* ]]; then
    echo "DEPLOY_PUBLIC_KEY must include the key type and the key material."
    exit 1
  fi
  {
    printf '%s' 'restrict,command="/usr/local/sbin/card-o-holics-accept-release" '
    printf '%s\n' "${DEPLOY_PUBLIC_KEY}"
  } > "${auth}"
  chown deploy:deploy "${auth}"
  chmod 600 "${auth}"
elif [[ ! -f "${auth}" ]]; then
  echo "Set DEPLOY_PUBLIC_KEY to the deploy public key before GitHub Actions can connect."
fi

systemctl enable --now docker
systemctl daemon-reload
systemctl enable card-o-holics-api

google_id=""
google_secret=""
if [[ ! -f /etc/card-o-holics/api.env && ! -f /opt/card-o-holics/.env ]]; then
  if [[ ! -r /dev/tty ]]; then
    echo "Run bootstrap from an interactive root shell so it can ask for the Google client secret."
    exit 1
  fi
  read -r -p "Google client id (leave empty to skip): " google_id </dev/tty
  read -rs -p "Google client secret (leave empty to skip): " google_secret </dev/tty
  printf '\n' >/dev/tty
  if [[ -n "${google_secret}" ]]; then
    google_secret_again=""
    read -rs -p "Repeat the Google client secret: " google_secret_again </dev/tty
    printf '\n' >/dev/tty
    if [[ "${google_secret}" != "${google_secret_again}" ]]; then
      echo "Google client secrets did not match."
      exit 1
    fi
    unset google_secret_again
  fi
fi

password="$(openssl rand -hex 24)"
APP_DOMAIN="${APP_DOMAIN}" \
POSTGRES_PASSWORD="${password}" \
GOOGLE_CLIENT_ID="${google_id}" \
GOOGLE_CLIENT_SECRET="${google_secret}" \
python3 "${script_dir}/install_server_env.py" /etc/card-o-holics /opt/card-o-holics/.env
unset password google_secret google_id

docker compose --env-file /etc/card-o-holics/postgres.env \
  --project-directory /etc/card-o-holics \
  -f /etc/card-o-holics/docker-compose.yml up -d

postgres_ready=0
for _ in $(seq 1 30); do
  if docker compose --env-file /etc/card-o-holics/postgres.env \
    --project-directory /etc/card-o-holics \
    -f /etc/card-o-holics/docker-compose.yml \
    exec -T postgres pg_isready -U cardoholics -d cardoholics >/dev/null 2>&1
  then
    postgres_ready=1
    break
  fi
  sleep 2
done
if [[ "${postgres_ready}" -ne 1 ]]; then
  echo "Postgres did not become ready."
  exit 1
fi

systemctl enable --now nginx
cert_path="/etc/letsencrypt/live/${APP_DOMAIN}/fullchain.pem"
if [[ ! -e "${cert_path}" ]]; then
  cat > /etc/nginx/sites-available/card-o-holics << EOF
server {
    listen 80;
    listen [::]:80;
    server_name ${APP_DOMAIN};

    location /.well-known/acme-challenge/ {
        root /var/www/certbot;
    }

    location / {
        default_type text/plain;
        return 200 "card-o-holics";
    }
}
EOF
  ln -sfn /etc/nginx/sites-available/card-o-holics /etc/nginx/sites-enabled/card-o-holics
  rm -f /etc/nginx/sites-enabled/default
  nginx -t
  systemctl reload nginx
  certbot certonly --webroot -w /var/www/certbot \
    -d "${APP_DOMAIN}" \
    --agree-tos --non-interactive \
    --email "${CERTBOT_EMAIL}"
fi

python3 "${script_dir}/render-nginx.py" \
  /etc/card-o-holics/api.env \
  "${script_dir}/nginx/card-o-holics.conf.template" \
  /etc/nginx/sites-available/card-o-holics
ln -sfn /etc/nginx/sites-available/card-o-holics /etc/nginx/sites-enabled/card-o-holics
rm -f /etc/nginx/sites-enabled/default
nginx -t
systemctl reload nginx

echo "Bootstrap finished for ${APP_DOMAIN}."
echo "Database and Google secrets are in /etc/card-o-holics and are not for GitHub."
echo "The deploy key can only upload a release. It cannot open a shell or use Docker."
if [[ -f /etc/ssh/ssh_host_ed25519_key.pub ]]; then
  read -r key_type key_data _ < /etc/ssh/ssh_host_ed25519_key.pub
  echo "Paste one of these lines as the SSH_KNOWN_HOSTS secret. The first field must match DROPLET_HOST."
  metadata_ip="$(curl -fsS --max-time 2 http://169.254.169.254/metadata/v1/interfaces/public/0/ipv4/address || true)"
  if [[ -n "${metadata_ip}" ]]; then
    echo "${metadata_ip} ${key_type} ${key_data}"
  fi
  echo "ssh-keygen fingerprint: $(ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub)"
fi
