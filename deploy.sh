#!/bin/bash
set -e

REPO="https://github.com/5l33m/Gf-ai"
APP_DIR="/var/www/gf-ai"
NGINX_CONF="/etc/nginx/sites-available/gf-ai"

echo "==> Installing Node.js (if needed)..."
if ! command -v node &>/dev/null; then
  curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi

echo "==> Installing nginx (if needed)..."
if ! command -v nginx &>/dev/null; then
  sudo apt-get update && sudo apt-get install -y nginx
fi

echo "==> Cloning / updating repo..."
if [ -d "$APP_DIR/.git" ]; then
  cd "$APP_DIR" && git pull
else
  sudo mkdir -p "$APP_DIR"
  sudo chown "$USER:$USER" "$APP_DIR"
  git clone "$REPO" "$APP_DIR"
  cd "$APP_DIR"
fi

echo "==> Installing dependencies..."
npm ci

echo "==> Building..."
npm run build

echo "==> Copying build to web root..."
sudo cp -r dist/* "$APP_DIR/"

echo "==> Configuring nginx..."
sudo cp nginx.conf "$NGINX_CONF"
sudo ln -sf "$NGINX_CONF" /etc/nginx/sites-enabled/gf-ai
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx

echo ""
echo "✅ Done! Your app is live."
echo "   Visit: http://$(curl -s ifconfig.me)"
