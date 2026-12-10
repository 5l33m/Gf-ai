#!/usr/bin/env bash
set -e
REPO="https://github.com/5l33m/Gf-ai.git"
APP_DIR="/home/admin/Gf-ai"
WEB_DIR="/var/www/gf-ai"
MODEL="${OLLAMA_MODEL:-mistral:7b}"

echo ""
echo "╔══════════════════════════════════════╗"
echo "║   Gf.ai — Full server setup          ║"
echo "╚══════════════════════════════════════╝"
echo ""

# ── 1. System deps ──────────────────────────────────────────────────
echo "[1/7] Installing system packages..."
export DEBIAN_FRONTEND=noninteractive
sudo apt-get update -qq
sudo apt-get install -y -qq curl git nginx rsync

# ── 2. Node 20 ──────────────────────────────────────────────────────
if ! node --version 2>/dev/null | grep -q "v2"; then
  echo "[2/7] Installing Node 20..."
  curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
  sudo apt-get install -y nodejs
else
  echo "[2/7] Node already installed: $(node --version)"
fi

# ── 3. Clone / pull repo ────────────────────────────────────────────
echo "[3/7] Fetching latest code..."
if [ -d "$APP_DIR/.git" ]; then
  cd "$APP_DIR" && git pull
else
  git clone "$REPO" "$APP_DIR"
  cd "$APP_DIR"
fi

# ── 4. Build ────────────────────────────────────────────────────────
echo "[4/7] Building app..."
cd "$APP_DIR"
npm ci --silent
VITE_OLLAMA_PROXY=true npm run build

# ── 5. Deploy to nginx root ─────────────────────────────────────────
echo "[5/7] Deploying to $WEB_DIR..."
sudo mkdir -p "$WEB_DIR"
sudo rsync -a --delete "$APP_DIR/dist/" "$WEB_DIR/"

# ── 6. Nginx config ─────────────────────────────────────────────────
echo "[6/7] Configuring nginx..."
sudo tee /etc/nginx/sites-available/gf-ai > /dev/null << 'NGINX'
server {
    listen 80;
    server_name _;

    root /var/www/gf-ai;
    index index.html;

    gzip on;
    gzip_types text/plain text/css application/javascript application/json image/svg+xml;
    gzip_min_length 1024;

    location /ollama/ {
        proxy_pass http://127.0.0.1:11434/;
        proxy_http_version 1.1;
        proxy_set_header Host localhost;
        proxy_read_timeout 120s;
        add_header Access-Control-Allow-Origin *;
        add_header Access-Control-Allow-Headers "Content-Type,Authorization";
        if ($request_method = OPTIONS) { return 204; }
    }

    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    location / {
        try_files $uri $uri/ /index.html;
    }
}
NGINX

sudo ln -sf /etc/nginx/sites-available/gf-ai /etc/nginx/sites-enabled/gf-ai
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx

# ── 7. Ollama ───────────────────────────────────────────────────────
echo "[7/7] Setting up Ollama..."

if ! command -v ollama &>/dev/null; then
  echo "  Installing Ollama..."
  curl -fsSL https://ollama.com/install.sh | sh
fi

sudo systemctl enable ollama --now 2>/dev/null || true
sleep 3

if ollama list 2>/dev/null | grep -q "${MODEL%%:*}"; then
  echo "  Model $MODEL already present."
else
  echo "  Pulling $MODEL — first run takes a few minutes..."
  ollama pull "$MODEL"
fi

echo ""
echo "✓ Done!"
PUBLIC_IP=$(curl -sf http://checkip.amazonaws.com || echo "YOUR_IP")
echo ""
echo "  App:    http://$PUBLIC_IP"
echo "  Ollama: http://localhost:11434 (internal only)"
echo "  Model:  $MODEL"
echo ""
echo "  To use a different model:  OLLAMA_MODEL=llama3.1:8b bash deploy.sh"
echo "  List installed models:     ollama list"
