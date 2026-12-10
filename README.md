# Gf-ai

AI companion platform — candy.ai style.

## Deploy to Lightsail (Ubuntu + nginx)

```bash
ssh ubuntu@YOUR_LIGHTSAIL_IP
bash <(curl -fsSL https://raw.githubusercontent.com/5l33m/Gf-ai/main/deploy.sh)
```

## Local development

```bash
npm install
npm run dev
```

## Add live AI chat

Add your Anthropic API key to `.env`:

```
VITE_ANTHROPIC_KEY=sk-ant-...
```
