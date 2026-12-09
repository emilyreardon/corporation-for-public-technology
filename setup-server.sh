#!/bin/bash
# =====================================================================
#  ONE-TIME SERVER SETUP for Live text, on a fresh Ubuntu 24.04 server.
#
#  Run it on the server, from inside the uploaded folder:
#     bash /opt/live-text/setup-server.sh interfaces.emilyreardon.org
#
#  What it does, in order:
#    1. installs security updates, and turns on automatic security updates
#    2. installs Node.js (official build from nodejs.org, checked against its published checksum)
#    3. installs Caddy, which handles HTTPS: it gets and renews the padlock certificate by itself
#    4. creates a separate user, "livetext", so the program never runs with full control of the server
#    5. asks you for the moderation password and stores it in a file only the system can read
#    6. sets the program to start automatically, and restart if it ever stops
#    7. turns on the firewall: only SSH (for you), and web traffic (80 and 443) get in
#
#  Safe to run again: each step checks or overwrites its own settings.
# =====================================================================
set -euo pipefail

DOMAIN="${1:-}"
if [ -z "$DOMAIN" ]; then
  echo "Please add your address, like:  bash setup-server.sh interfaces.emilyreardon.org"
  exit 1
fi
APP_DIR="$(cd "$(dirname "$0")" && pwd)"
echo "Setting up $DOMAIN, from $APP_DIR"

# ---- 1. updates ----
export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get -y upgrade
apt-get install -y curl xz-utils ufw unattended-upgrades caddy
dpkg-reconfigure -f noninteractive unattended-upgrades

# ---- 2. Node.js 22 (long-term support line), official build ----
case "$(uname -m)" in
  x86_64) ARCH=x64 ;;
  aarch64) ARCH=arm64 ;;
  *) echo "Unexpected processor type: $(uname -m)"; exit 1 ;;
esac
cd /tmp
SUMS=$(curl -fsSL https://nodejs.org/dist/latest-v22.x/SHASUMS256.txt)
FILE=$(echo "$SUMS" | grep -o "node-v[0-9.]*-linux-$ARCH.tar.xz" | head -1)
curl -fsSLO "https://nodejs.org/dist/latest-v22.x/$FILE"
echo "$SUMS" | grep " $FILE\$" | sha256sum -c -        # stops here if the download doesn't match
tar -xJf "$FILE" -C /usr/local --strip-components=1
rm "$FILE"
echo "Node.js $(node --version) installed"

# ---- 3. Caddy: HTTPS in front of the program ----
# No access log is written, so visitors' addresses aren't recorded.
cat > /etc/caddy/Caddyfile <<EOF
$DOMAIN {
	encode gzip
	reverse_proxy 127.0.0.1:3000
}
EOF
systemctl reload caddy || systemctl restart caddy

# ---- 4. a separate user for the program ----
id livetext >/dev/null 2>&1 || useradd --system --home "$APP_DIR" --shell /usr/sbin/nologin livetext
chown -R livetext:livetext "$APP_DIR"

# ---- 5. the moderation password ----
if [ ! -f /etc/live-text.env ] || [ "${CHANGE_PASSWORD:-}" = "yes" ]; then
  read -rsp "Choose the moderation password (letters and hyphens), then press Return: " PW; echo
  [ -n "$PW" ] || { echo "No password given."; exit 1; }
  printf 'ADMIN_PASSWORD=%s\n' "$PW" > /etc/live-text.env
  chmod 600 /etc/live-text.env
fi

# ---- 6. start automatically, restart if it stops ----
cat > /etc/systemd/system/live-text.service <<EOF
[Unit]
Description=Live text
After=network.target

[Service]
User=livetext
WorkingDirectory=$APP_DIR
EnvironmentFile=/etc/live-text.env
Environment=HOST=127.0.0.1
Environment=PORT=3000
ExecStart=/usr/local/bin/node server.js
Restart=always
RestartSec=3
# limits on what the program may touch: only its own folder can be written to
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
PrivateTmp=yes
ReadWritePaths=$APP_DIR

[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable live-text
systemctl restart live-text

# ---- 7. firewall ----
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

sleep 2
if systemctl is-active --quiet live-text; then
  echo ""
  echo "Done. Live text is running."
  echo "Open https://$DOMAIN  (the padlock certificate can take a minute the first time)."
  echo "Moderation: https://$DOMAIN/admin"
else
  echo "The program didn't start. The last lines of its log:"
  journalctl -u live-text -n 20 --no-pager
fi
