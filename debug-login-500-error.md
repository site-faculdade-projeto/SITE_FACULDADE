[OPEN] login-500-error

## Sintoma
- POST /api/auth/login retorna 500 com { success: false, message: "Erro no servidor." }

## Ambiente
- Frontend: http://localhost:3000 (Vite)
- Backend: http://localhost:5000 (Express)

## Hipóteses (falsificáveis)
- A: Falha de conexão/configuração do banco (DB_HOST/DB_USER/DB_PASSWORD/DB_NAME) causando exception em db.query.
- B: Tabela/colunas ausentes (ex: user_sessions, addresses) causando exception SQL.
- C: Falha em bcrypt.compare por password_hash inválido/nulo ou hash incompatível.
- D: Falha no crypto.randomUUID() ou geração de sessão.
- E: Falha no JWT (segredo ausente/ inválido) durante signUserJwt.

## Evidências esperadas
- Se A: erro com code como ECONNREFUSED/ER_ACCESS_DENIED_ERROR/ER_BAD_DB_ERROR no catch.
- Se B: erro ER_NO_SUCH_TABLE / ER_BAD_FIELD_ERROR apontando tabela/coluna.
- Se C: erro relacionado a bcrypt (mensagem/stack) antes do INSERT de sessão.
- Se D: erro referenciando randomUUID.
- Se E: erro referenciando jsonwebtoken/JWT secret/sign.

## Plano de coleta
1) Subir Debug Server (sessão login-500-error)
2) Instrumentar pontos do POST /api/auth/login para reportar para Debug Server
3) Reproduzir 1 tentativa de login
4) Ler logs e concluir hipótese confirmada

## Status
- Aguardando reprodução pós-instrumentação

