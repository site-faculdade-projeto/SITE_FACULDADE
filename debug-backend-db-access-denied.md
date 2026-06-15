## Status

- Sessão: `backend-db-access-denied`
- Estado: `OPEN`

## Sintoma

- O backend sobe em `5000`, mas falha nas queries com `ER_ACCESS_DENIED_ERROR`.
- O log mostra `Access denied for user 'bibimix_app'@'localhost' (using password: YES)`.

## Hipóteses

1. O `server.js` está carregando um `.env` diferente do arquivo criado em `server/.env`.
2. O processo iniciado por `npm run dev` usa outro diretório de trabalho e por isso lê variáveis erradas ou antigas.
3. Existe um `.env` na raiz do projeto com credenciais incorretas que está sobrescrevendo o `server/.env`.
4. O usuário `bibimix_app` conecta no teste isolado, mas o backend usa host/usuário/banco diferentes em runtime.
5. O backend está reaproveitando variáveis de ambiente já exportadas no terminal e ignorando o arquivo novo.

## Evidências Coletadas

- O log do backend mostra `injecting env (6) from .env`.
- O healthcheck retorna `database: down`.
- O teste isolado com `node server/test-db.js` e credenciais explícitas conecta com sucesso.
- A leitura direta do `.env` mostrou que `DB_PASSWORD` estava sendo interpretada como `p7F`.
- Após alterar para `DB_PASSWORD="p7F#2mQ!8vL@3zT^k1"`, a leitura passou a retornar a senha completa.
- Depois da correção, `node test-db.js` retornou `SUCESSO: Conectado ao banco de dados MySQL!`.

## Próximos Passos

1. Reiniciar o backend já em execução para ele recarregar `server/.env`.
2. Validar `GET /api/health` até retornar `database: ok`.
3. Confirmar com o usuário se as telas que falhavam voltaram a carregar.
