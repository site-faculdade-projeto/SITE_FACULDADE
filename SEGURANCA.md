# SEGURANCA.md

Guia de seguranca para manutencao e evolucao do sistema.

Objetivo: evitar regressao de seguranca em novas features, garantir consistencia entre frontend/backend e manter o sistema resiliente a ataques comuns.

## 1. Principios Obrigatorios

- Nunca confiar em dados do frontend.
- Toda regra critica de negocio deve ser validada no backend.
- Controle de acesso sempre no servidor (nao apenas na interface).
- Menor privilegio: retornar apenas os campos estritamente necessarios.
- Defender em camadas: autenticacao + autorizacao + validacao + observabilidade + testes.
- Qualquer alteracao de regra de seguranca deve vir acompanhada de teste de regressao.

## 2. Erros Que Devemos Evitar

### 2.1 Autenticacao e autorizacao

- Confiar em flags do frontend (`isAdmin`, `role`, etc.) para liberar acesso real.
- Reutilizar token sem validar sessao ativa no banco.
- Aceitar o mesmo tipo de token para dominios diferentes (usuario/admin).
- Usar "seguranca por obscuridade" (URL escondida) como unica protecao.
- Permitir brute force sem limite de tentativa/rate limit.

### 2.2 Integridade financeira (checkout/pagamento)

- Confiar em `transaction_amount`, `subtotal`, `unit_price` enviados pelo cliente.
- Debitar carteira/saldo sem lock transacional (`FOR UPDATE`) quando houver concorrencia.
- Permitir compra sem autenticacao valida.
- Permitir finalizar pedido com itens/estoque invalidos.

### 2.3 Exposicao de dados (PII)

- Usar `SELECT *` em endpoints publicos.
- Retornar `user_id`, `order_id`, dados de contato ou metadados internos sem necessidade.
- Vazar campos sensiveis em payload de API "porque o frontend nao usa".

### 2.4 Entradas maliciosas

- Persistir texto sem sanitizacao/validacao.
- Nao validar formato minimo de email/telefone/documento.
- Tratar XSS/Injection apenas no frontend.

### 2.5 Logica no cliente

- Implementar bloqueios criticos apenas no frontend (ex.: liberar conteudo, validar pagamento, papel admin).
- Expor segredos/chaves criptograficas no cliente para "proteger" logica critica.

## 3. O Que Ja Foi Implementado Neste Projeto

## 3.1 JWT com separacao por audiencia

Foi implementado hardening para separar dominio de token:

- `Bela Amori:user` para usuario final.
- `Bela Amori:admin` para administracao.
- `issuer` centralizado no JWT.

Funcoes adicionadas:

- `signUserJwt`, `verifyUserJwt`, `verifyUserJwtSync`
- `signAdminJwt`, `verifyAdminJwt`, `verifyAdminJwtSync`

Arquivo:

- `server/jwt.js`

Resultado:

- Rotas admin aceitam apenas token admin.
- Rotas de usuario aceitam apenas token de usuario.

## 3.2 Protecao de sessao

- Validacao de sessao ativa em banco para fluxos protegidos.
- Logout de usuario implementado para invalidar sessao.

Arquivos relevantes:

- `server/routes/auth.js`
- `src/context/AuthContext.jsx`

## 3.3 Hardening do checkout/pagamento

`/api/payment/process` foi endurecido para:

- Exigir autenticacao de usuario.
- Recalcular total no backend:
  - subtotal por preco de catalogo
  - frete
  - cupom
  - cashback
- Ignorar tentativa de manipulacao de preco no frontend.
- Validar itens, quantidade, disponibilidade e estoque.
- Debitar cashback com transacao e lock.

Arquivos relevantes:

- `server/routes/payment.js`
- `src/pages/Checkout.jsx`

## 3.4 Minimizacao de payload e PII

Endpoints publicos ajustados para reduzir exposicao:

- QA publico: remove identificadores e retorna `author_name` mascarado.
- Reviews publicas: remove `user_id` e `order_id`, retorna `author_name`.
- Categorias/marcas: campos minimos.
- Cashback rules: remove metadados desnecessarios (sem `SELECT *`).

Arquivos relevantes:

- `server/routes/qa.js`
- `server/routes/reviews.js`
- `server/routes/products.js`
- `server/routes/cashback.js`

## 3.5 Defesas de acesso admin

- Middleware de autenticacao admin no backend.
- Validacao de sessao admin.
- Rate limit de login e captcha progressivo.

Arquivos relevantes:

- `server/routes/admin.js`
- `server/routes/auth.js`

## 3.6 Testes de seguranca e regressao

Suíte criada para evitar regressao:

- API security tests:
  - auth/authz
  - token invalido
  - logout invalida acesso
  - manipulacao de preco bloqueada
  - validacao de entrada maliciosa
  - nao vazamento de PII em endpoints publicos
- E2E security:
  - acesso admin sem login redireciona
  - token admin invalido perde acesso

Arquivos:

- `tests/security/api-security.test.js`
- `tests/e2e/security-access.spec.ts`

Automacao:

- Script `test:security` em `package.json`
- CI rodando seguranca em `.github/workflows/tests.yml`
- Husky bloqueando commit com testes falhando (via `npm test`)

## 4. Regras Para Novas Features

Todo PR novo deve cumprir:

- Autenticacao:
  - endpoint protegido sem token deve retornar 401.
  - token invalido/expirado deve retornar 403.
- Autorizacao:
  - usuario comum nao acessa rota admin.
  - recurso pertence ao usuario (evitar IDOR).
- Integridade:
  - backend recalcula valores criticos.
  - backend valida ownership e estado de recurso.
- Dados:
  - sem `SELECT *` em rota publica.
  - retorno com DTO explicito e minimo.
- Entrada:
  - validacao + sanitizacao server-side.
- Teste:
  - incluir teste negativo de ataque e teste positivo de fluxo legitimo.

## 5. Checklist Rapido de Seguranca (Antes de Merge)

- O frontend envia somente o necessario (sem confiar para regra critica)?
- O backend recalcula e valida o que importa financeiramente?
- Existe middleware de auth correto para essa rota?
- A rota usa token da audiencia correta (user/admin)?
- Sessao em banco e logout estao coerentes?
- Ha risco de IDOR por `:id` na URL?
- O payload de resposta contem apenas campos minimos?
- Existe teste de regressao para o risco introduzido?
- CI de seguranca esta verde (`npm run test:security`)?

## 6. Padrao de Respostas de Erro (Recomendado)

- 400: entrada invalida.
- 401: autenticacao ausente.
- 403: autenticacao invalida/sem permissao.
- 404: recurso inexistente ou nao acessivel (quando aplicavel para reduzir enumeracao).
- 500: erro interno sem expor stack/sigilo ao cliente.

Evitar retornar detalhes internos de banco, stack trace, segredos ou consultas SQL.

## 7. Politica de Segredos

- Nunca commitar chaves JWT, tokens, senhas SMTP ou credenciais de API.
- Usar variaveis de ambiente.
- Rotacionar segredos periodicamente.
- Se houver suspeita de vazamento:
  - revogar sessoes
  - rotacionar chaves
  - auditar logs
  - abrir incidente

## 8. Divida Tecnica de Seguranca (Backlog Recomendado)

- Adicionar testes explicitos:
  - token admin nao acessa rota de usuario.
  - token usuario nao acessa rota admin (ampliar matriz por modulo).
- Adicionar publicacao de artefatos de falha de seguranca no CI (relatorios).
- Revisar periodicamente endpoints publicos em busca de `SELECT *`.
- Definir revisao de seguranca obrigatoria em mudancas de auth/pagamento.

## 9. Como Usar Este Documento

Para toda nova feature:

1. Ler secoes 1, 2 e 4 antes de codar.
2. Implementar backend primeiro para regra critica.
3. Escrever testes de seguranca/regressao.
4. Validar checklist da secao 5 antes de merge.

Este arquivo deve ser atualizado sempre que uma nova protecao for adicionada ou uma nova classe de risco for identificada.

