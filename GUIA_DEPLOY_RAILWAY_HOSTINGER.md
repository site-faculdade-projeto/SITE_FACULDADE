# Guia de Deploy no Railway (Backend) e Hostinger (Frontend)

Este guia documenta o processo de deploy híbrido: Frontend estático na Hostinger e API Node.js no Railway.

## 1. Ajustes Realizados no Código
Para permitir que o frontend e backend rodem em domínios diferentes (Cross-Origin), as seguintes modificações foram feitas:
1. **Frontend (`VITE_API_URL`)**: 
   - A configuração global do `axios` foi definida no `main.jsx`.
   - Chamadas manuais com `fetch` (ex: checkout, analytics) foram atualizadas para usar `getApiBaseUrl()`.
2. **Backend (CORS & CSRF)**:
   - Configurações de cookies CSRF foram alteradas de `sameSite: 'strict'` para `sameSite: 'none'` e `secure: true`.
   - Isso permite que o frontend na Hostinger envie o cookie de segurança para o backend no Railway.

## 2. Deploy do Backend (Railway)

1. **Conta e Projeto**:
   - Crie uma conta no [Railway.app](https://railway.app/) (plano Hobby - $5/mês).
   - Conecte seu repositório do GitHub.
   - Crie um novo serviço a partir do repositório.

2. **Root Directory**:
   - Como o backend está na pasta `server/`, você precisa ir nas configurações do serviço no Railway:
     - Aba **Settings** -> **Build** -> **Root Directory**: Digite `/server`.

3. **Variáveis de Ambiente (Railway)**:
   - Vá na aba **Variables** e adicione:
     ```env
     NODE_ENV=production
     PORT=3000
     HOST=0.0.0.0
     FRONTEND_URL=https://artesaoconectado.online
     
     # Credenciais do Banco na Hostinger (O banco deve permitir conexão externa)
     DB_HOST=seu_host_da_hostinger
     DB_USER=seu_usuario_mysql
     DB_PASSWORD=sua_senha_mysql
     DB_NAME=seu_banco_mysql
     
     JWT_SECRET=sua_chave_secreta_aqui
     ```

4. **Persistência de Uploads (Volume)**:
   - O Railway tem um sistema de arquivos efêmero (arquivos somem ao reiniciar).
   - Para não perder os banners e imagens de produtos:
     1. Na aba **Settings** do seu serviço Node.js, desça até **Volumes**.
     2. Clique em **Add Volume**.
     3. Em **Mount Path**, digite: `/app/uploads` (ou o caminho absoluto dentro do container onde a pasta `uploads` fica).

5. **Domínio Customizado**:
   - Na aba **Settings** -> **Networking**, clique em **Custom Domain**.
   - Digite `api.artesaoconectado.online`.
   - O Railway vai te dar um registro CNAME. Vá no painel DNS da Hostinger e crie esse registro.

## 3. Deploy do Frontend (Hostinger)

1. No seu ambiente local, garanta que o arquivo `.env.production` (na raiz do projeto) contenha:
   ```env
   VITE_API_URL=https://api.artesaoconectado.online
   ```
2. Rode o comando de build:
   ```bash
   npm run build
   ```
3. Acesse o **Gerenciador de Arquivos** da Hostinger.
4. Entre na pasta `public_html` do domínio `artesaoconectado.online`.
5. Envie **todo o conteúdo** da pasta `dist/` gerada localmente para dentro do `public_html`.
6. Certifique-se de que o arquivo `.htaccess` com a regra do React (SPA) também foi enviado.

## 4. Teste Final
- Acesse `https://artesaoconectado.online`.
- Tente fazer login ou adicionar um produto ao carrinho.
- Inspecione a aba "Network" (Rede) no navegador (F12) e garanta que as requisições estão indo para `https://api.artesaoconectado.online/api/...` e não retornando erro de CORS ou CSRF.
