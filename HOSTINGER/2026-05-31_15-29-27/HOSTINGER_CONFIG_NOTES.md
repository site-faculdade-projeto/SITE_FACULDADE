# Configuracao Validada Hostinger (belamori.com.br)

## Resumo rapido
- A API e o frontend estao rodando pela app Node.js no Hostinger.
- Endpoint de verificacao principal: `/api/health`.
- Em producao, o backend pode subir sem `public/index.html`; nao deve quebrar por `ENOENT`.

## Comportamento observado da Hostinger
- Quando o `public_html/.htaccess` e sobrescrito de forma incorreta, `/api/*` pode cair em `404` da Hostinger.
- A Hostinger gera/usa roteamento proprio para Node.js Web App.
- Se o backend sobe sem frontend em `nodejs/public`, a raiz pode responder fallback do backend.

## Configuracoes que funcionaram
- Node app:
  - `Entry file`: `server.js`
  - `Node`: `22.x`
  - `NODE_ENV=production`
  - `FRONTEND_URL=https://belamori.com.br`
- Endpoint de saude:
  - `GET /api/health` deve retornar `{"ok":true}`.

## Ajustes aplicados no backend
- `server/server.js`:
  - Passou a verificar se `public/index.html` existe antes de servir estaticos.
  - Fallback nao-API nao quebra se frontend nao estiver presente.
  - API continua funcional mesmo sem build frontend no backend.

## Boas praticas de deploy
- Se usar a Node app para servir frontend, incluir build em `nodejs/public`.
- Evitar sobrescrever manualmente `.htaccess` sem necessidade.
- Reimplantar e validar primeiro:
  - `/api/health`
  - `/api/settings/public`
  - `/api/products`
  - `/`
