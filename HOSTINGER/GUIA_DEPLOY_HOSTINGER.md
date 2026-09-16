# Guia de Deploy na Hostinger (Frontend e Backend Separados)

Este guia explica como a estrutura deste projeto é configurada na Hostinger, separando os arquivos públicos (React/Vite) dos arquivos do servidor (Node.js) para garantir segurança e organização. 

Siga este passo a passo para replicar a configuração em outro projeto ou domínio na Hostinger.

## 📁 1. Estrutura de Pastas no Servidor (Hostinger)

No "Gerenciador de Arquivos" da Hostinger, a estrutura deve ficar da seguinte forma na raiz do seu domínio principal:

```text
/ (Raiz do servidor Hostinger)
├── public_html/       <-- Frontend (Arquivos de interface gerados pelo build)
├── nodejs/            <-- Backend (Arquivos da API e banco de dados)
└── .trash/            <-- Lixeira padrão da Hostinger
```

> **Importante:** A pasta `nodejs` fica **fora** da `public_html`. Isso impede que visitantes consigam acessar os arquivos de código-fonte do seu servidor diretamente pelo navegador.

---

## 🌐 2. Publicando o Frontend (`public_html`)

O frontend é a interface com a qual o usuário interage.

1. **Build do projeto local:**
   No seu computador, abra o terminal na pasta raiz do projeto e execute:
   ```bash
   npm run build
   ```
2. **Transferência de arquivos:**
   Isso vai gerar uma pasta chamada `dist`. Pegue **todo o conteúdo de dentro da pasta `dist`** (não a pasta em si, mas os arquivos dentro dela) e faça o upload para dentro da pasta `public_html` na Hostinger.
3. **Configuração de rotas (SPA):**
   Como o React usa um sistema de rotas interno, você precisa garantir que todas as URLs apontem para o `index.html`. Para isso, crie um arquivo chamado `.htaccess` dentro da `public_html` com o seguinte código (caso não exista):
   ```apache
   <IfModule mod_rewrite.c>
     RewriteEngine On
     RewriteBase /
     RewriteRule ^index\.html$ - [L]
     RewriteCond %{REQUEST_FILENAME} !-f
     RewriteCond %{REQUEST_FILENAME} !-d
     RewriteRule . /index.html [L]
   </IfModule>
   ```

---

## ⚙️ 3. Publicando o Backend (`nodejs`)

O backend é responsável pela lógica de negócios, banco de dados e APIs.

1. **Criando a pasta:**
   No Gerenciador de Arquivos da Hostinger, volte para a raiz e crie uma pasta chamada `nodejs` (no mesmo nível que a `public_html`).
2. **Transferência de arquivos:**
   Faça o upload de todos os arquivos do seu backend (geralmente localizados na pasta `server/` ou que incluam `server.js`, `database.js`, rotas, etc.) para dentro da pasta `nodejs` na Hostinger.
3. **Ignorar `node_modules`:**
   **Não** faça upload da pasta `node_modules`. Nós a instalaremos diretamente no servidor.
4. **Criando o arquivo de ambiente (`.env`):**
   Dentro da pasta `nodejs` na Hostinger, crie um arquivo chamado `.env` e adicione as configurações de banco de dados e portas:
   ```env
   PORT=3000
   DB_HOST=localhost
   DB_USER=u123456789_seu_usuario
   DB_PASS=SuaSenhaForte123!
   DB_NAME=u123456789_nome_do_banco
   JWT_SECRET=sua_chave_secreta_aqui
   ```
   *(Ajuste com as credenciais reais do banco MySQL criado no painel da Hostinger).*

---

## 🚀 4. Configurando o App Node.js no hPanel (Hostinger)

Como a Hostinger é uma hospedagem compartilhada/VPS, você precisa informar a eles que existe um aplicativo Node.js rodando.

1. No painel de controle (hPanel) da Hostinger, vá em **Avançado > Node.js**.
2. Clique em **Criar Aplicativo**.
3. Preencha as configurações:
   - **Versão do Node.js:** Escolha a versão mais recente recomendada (ex: 18.x ou 20.x).
   - **Modo de Aplicação:** `Production`.
   - **Raiz da Aplicação:** `nodejs` *(nome da pasta que criamos)*.
   - **Arquivo de Inicialização:** `server.js` *(ou o nome do seu arquivo principal)*.
   - **URL da Aplicação:** Escolha o domínio ou um subdomínio (ex: `api.seudominio.com.br`).
4. Clique em **Salvar / Criar**.
5. Após criado, pare o aplicativo e instale as dependências:
   - Procure o botão **NPM Install** no painel da Hostinger para instalar as dependências baseadas no seu `package.json`.
6. Após o término da instalação, clique em **Iniciar (Start)** o aplicativo.

---

## 🔌 5. Conectando Frontend com Backend

Para que o seu frontend (na `public_html`) consiga se comunicar com o backend (na pasta `nodejs`), o frontend precisa saber a URL correta.

1. Se você configurou o App Node.js para rodar em um subdomínio (ex: `api.seudominio.com.br`), você deve atualizar a variável de ambiente do frontend ANTES do build.
2. No seu computador, edite o `.env` do frontend (ex: `.env.production`):
   ```env
   VITE_API_URL=https://api.seudominio.com.br
   ```
3. Refaça o passo 2 (`npm run build`) e envie os novos arquivos para a `public_html`.

---

## 🛡️ Dicas Finais

- **Permissões de Upload:** Se o seu backend salva imagens (ex: pasta `nodejs/uploads/`), certifique-se de que essa pasta tem permissão de escrita (`CHMOD 755` ou `775`).
- **Banco de Dados:** Lembre-se de ir no hPanel em **Bancos de Dados > Gerenciamento**, criar o banco MySQL e usar o "phpMyAdmin" para importar o seu arquivo `.sql` de estrutura.
- **Logs de Erro:** Se o backend não iniciar, verifique os logs de erro diretamente na página do Node.js App no hPanel da Hostinger.
