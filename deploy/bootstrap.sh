#!/usr/bin/env bash
# One-time droplet setup. Run as root on Ubuntu 24.04:
# APP_DOMAIN=cards.example CERTBOT_EMAIL=you@example.com DEPLOY_PUBLIC_KEY='ssh-ed25519 AAAA... card-o-holics-deploy' bash deploy/bootstrap.sh
set -euo pipefail

if [[ "$(id -u)" -ne 0 ]]; then
  echo "Run this script as root on the droplet."
  exit 1
fi

APP_DOMAIN="${APP_DOMAIN:?Set APP_DOMAIN to the hostname in APP_URL.}"
CERTBOT_EMAIL="${CERTBOT_EMAIL:?Set CERTBOT_EMAIL so Lets Encrypt can reach you.}"

if [[ ! "${APP_DOMAIN}" =~ ^[A-Za-z0-9.-]+$ ]]; then
  echo "APP_DOMAIN must be a hostname."
  exit 1
fi

if [[ ! "${CERTBOT_EMAIL}" =~ ^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$ ]]; then
  echo "CERTBOT_EMAIL must be an email address."
  exit 1
fi

export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y ca-certificates curl nginx certbot docker.io docker-compose-v2 rsync python3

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
usermod -aG docker,adm deploy

install -d -o deploy -g deploy -m 755 /opt/card-o-holics
install -d -o deploy -g deploy -m 755 /opt/card-o-holics/app
install -d -m 755 /var/www/certbot

for cmd in /usr/bin/systemctl /usr/sbin/nginx /usr/bin/cp /usr/bin/ln /usr/bin/rm /usr/bin/docker; do
  if [[ ! -x "${cmd}" ]]; then
    echo "Expected ${cmd} to exist after installing packages."
    exit 1
  fi
done

sudoers="$(mktemp)"
cat > "${sudoers}" << 'EOF'
Defaults:deploy !requiretty
deploy ALL=(root) NOPASSWD: /usr/bin/cp /opt/card-o-holics/app/deploy/card-o-holics-api.service /etc/systemd/system/card-o-holics-api.service
deploy ALL=(root) NOPASSWD: /usr/bin/cp /etc/nginx/sites-available/card-o-holics /opt/card-o-holics/card-o-holics.nginx.conf.bak
deploy ALL=(root) NOPASSWD: /usr/bin/cp /opt/card-o-holics/card-o-holics.nginx.conf /etc/nginx/sites-available/card-o-holics
deploy ALL=(root) NOPASSWD: /usr/bin/cp /opt/card-o-holics/card-o-holics.nginx.conf.bak /etc/nginx/sites-available/card-o-holics
deploy ALL=(root) NOPASSWD: /usr/bin/ln -sfn /etc/nginx/sites-available/card-o-holics /etc/nginx/sites-enabled/card-o-holics
deploy ALL=(root) NOPASSWD: /usr/bin/rm -f /etc/nginx/sites-enabled/default
deploy ALL=(root) NOPASSWD: /usr/bin/systemctl daemon-reload
deploy ALL=(root) NOPASSWD: /usr/bin/systemctl enable card-o-holics-api
deploy ALL=(root) NOPASSWD: /usr/bin/systemctl restart card-o-holics-api
deploy ALL=(root) NOPASSWD: /usr/bin/systemctl reload nginx
deploy ALL=(root) NOPASSWD: /usr/sbin/nginx -t
EOF
visudo -cf "${sudoers}"
install -m 440 "${sudoers}" /etc/sudoers.d/card-o-holics-deploy
rm -f "${sudoers}"

install -d -m 700 -o deploy -g deploy /home/deploy/.ssh
auth="/home/deploy/.ssh/authorized_keys"
touch "${auth}"
chown deploy:deploy "${auth}"
chmod 600 "${auth}"

if [[ -n "${DEPLOY_PUBLIC_KEY:-}" ]]; then
  DEPLOY_PUBLIC_KEY="${DEPLOY_PUBLIC_KEY//$'\r'/}"
  DEPLOY_PUBLIC_KEY="${DEPLOY_PUBLIC_KEY%$'\n'}"
  if [[ "${DEPLOY_PUBLIC_KEY}" == *$'\n'* ]]; then
    echo "DEPLOY_PUBLIC_KEY must be a single line."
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
  if ! grep -qxF "${DEPLOY_PUBLIC_KEY}" "${auth}"; then
    printf '%s\n' "${DEPLOY_PUBLIC_KEY}" >> "${auth}"
  fi
else
  echo "Add the deploy public key to ${auth} before the GitHub workflow runs."
fi

systemctl enable --now docker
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

echo "Bootstrap finished for ${APP_DOMAIN}."
echo "Add the GitHub Actions secrets, then push to main."
