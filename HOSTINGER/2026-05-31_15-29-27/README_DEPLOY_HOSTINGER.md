# Pacote Completo Para Deploy (Hostinger)

Este diretório já foi montado com os arquivos necessários para publicar o e-commerce.

## Estrutura pronta

- `public_html/`: frontend já buildado (`dist`) para site público
- `backend_api/`: API Node.js completa + `uploads/`
- `env_exemplos/`: modelos de variáveis de ambiente

## Checklist rápido

1. Confirmar no hPanel se seu plano suporta **Node.js App**.
2. Publicar `public_html/` no domínio principal.
3. Criar app Node apontando para `backend_api/server.js`.
4. Configurar `.env` do backend usando `env_exemplos/backend.env.example`.
5. Configurar frontend para chamar a URL pública da API (`VITE_API_URL`).
6. Garantir permissão de escrita em `backend_api/uploads/`.
7. Rodar migrações do banco e iniciar a app.

## Importante sobre Plano Básico

Se o plano básico não tiver suporte a Node.js persistente, o frontend abre, mas as funções de e-commerce (login, carrinho persistente, checkout, admin, uploads, pedidos) não funcionarão sem backend externo.

## Publicação recomendada

### Frontend (`public_html`)

- Enviar o conteúdo desta pasta para `public_html` do domínio.
- O arquivo `.htaccess` de SPA já foi incluído.

### Backend (`backend_api`)

- Subir a pasta no servidor em uma área fora de `public_html` (ou em subdomínio da API).
- Instalar dependências:

```bash
npm install --omit=dev
```

- Iniciar:

```bash
node server.js
```

ou via PM2:

```bash
pm2 start server.js --name sitebibimix-api
```

## Banco de dados

- Use o banco MySQL da Hostinger.
- Arquivo de referência do schema: `backend_api/schema.sql`.
- Ajuste variáveis `DB_*` no `.env`.

## Teste final

- Abrir site no domínio.
- Verificar login/cadastro.
- Verificar listagem de produtos e checkout.
- Verificar upload no admin.
- Verificar carregamento de imagens/vídeos.
