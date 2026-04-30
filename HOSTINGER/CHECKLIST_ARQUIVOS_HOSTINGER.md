# Checklist de Arquivos (Plano Básico)

Use esta lista para não esquecer nada no upload.

## 1) Frontend estático (domínio principal)

Enviar para `public_html`:

- `public_html/index.html`
- `public_html/.htaccess`
- `public_html/assets/*` (todos os CSS/JS/fontes/imagens do build)

## 2) Backend Node (subdomínio/API)

Enviar a pasta `backend_api` completa, incluindo:

- `backend_api/server.js`
- `backend_api/package.json`
- `backend_api/package-lock.json`
- `backend_api/database.js`
- `backend_api/jwt.js`
- `backend_api/emailService.js`
- `backend_api/routes/*`
- `backend_api/services/*`
- `backend_api/uploads/*` (mídias já cadastradas)
- `backend_api/schema.sql`
- `backend_api/migrate*.js` (migrações)

## 3) Arquivos de configuração (criar no servidor)

- Criar `.env` do backend usando `env_exemplos/backend.env.example`
- Rebuildar frontend com `.env.production` baseado em `env_exemplos/frontend.env.production.example`

## 4) NÃO enviar

- `backend_api/node_modules/`
- arquivos `.env` locais do seu computador
- `.git/`

## 5) Pós-upload obrigatório

- Rodar no backend:
  - `npm install --omit=dev`
  - `node server.js` (ou PM2)
- Configurar `FRONTEND_URL` e `VITE_API_URL` com domínio real.
- Validar permissões de escrita em `backend_api/uploads/`.
