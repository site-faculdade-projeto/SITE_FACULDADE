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
- Usar exclusivamente variaveis de ambiente (`.env`). NUNCA commitar o arquivo `.env`.
- Nao devem existir senhas, tokens, emails de recuperacao administrativa ou chaves de fallback (ex: `'fallback_secret_key_123'`) "chumbadas" (hardcoded) no codigo fonte. Se a variavel de ambiente falhar, a aplicacao deve falhar com erro critico em vez de adotar uma chave fraca conhecida.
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

## 10. Requisitos Obrigatorios Para Prevenir Falhas Conhecidas

### 10.1 Requisito de integridade de frete

- O backend nunca deve confiar em `shipping.cost`, `shipping.method` ou qualquer valor de frete enviado diretamente pelo cliente como fonte unica de verdade.
- Toda opcao de frete usada no checkout deve ser recalculada, assinada, validada ou reconciliada no servidor antes da cobranca final.
- O backend deve rejeitar finalizacao de pedido com frete ausente, expirado, adulterado, inconsistente ou fora do conjunto de opcoes emitidas pelo servidor.
- O frontend pode apenas transportar referencia de opcao de frete, nunca definir o valor efetivo cobrado.

Criterio de aceite:

- Alterar manualmente o payload do frete no cliente nao pode reduzir o valor cobrado nem permitir concluir pedido com valor inconsistente.

Arquivos de referencia:

- `server/routes/payment.js`
- `src/pages/Checkout.jsx`

### 10.2 Requisito de ownership em avaliacoes

- Toda rota que aceite `product_id`, `order_id` ou referencias cruzadas para criar review deve validar no backend que:
  - o pedido pertence ao usuario autenticado;
  - o pedido esta em estado elegivel para avaliacao;
  - o produto informado realmente faz parte daquele pedido.
- Validar apenas existencia do pedido nao e suficiente.
- Nenhuma review deve receber status de compra verificada sem prova server-side da relacao entre usuario, pedido e item.

Criterio de aceite:

- Um usuario com pedido valido nao pode avaliar produto diferente daquele efetivamente comprado no pedido informado.

Arquivo de referencia:

- `server/routes/reviews.js`

### 10.3 Requisito de controle de acesso em feedback de respostas

- Rotas que operam sobre `answer_id`, `question_id` ou IDs similares devem validar mais do que existencia do registro.
- O backend deve verificar se a resposta ou pergunta esta publicada, acessivel ou legitimamente vinculada ao usuario autenticado antes de permitir interacao.
- Para reduzir enumeracao de recursos, respostas nao acessiveis devem retornar `404` sempre que viavel, em vez de diferenciar claramente entre "existe" e "nao autorizado".

Criterio de aceite:

- Enumerar `answer_id` manualmente nao pode permitir votar, ler ou interagir com resposta oculta, rejeitada ou fora do escopo acessivel ao usuario.

Arquivo de referencia:

- `server/routes/qa.js`

### 10.4 Requisito de identidade confiavel em validacao de cupom

- Endpoints de validacao de cupom, cashback, elegibilidade, limite de uso ou beneficio por usuario nao devem aceitar `userId` do body como base de autorizacao ou regra comercial.
- Quando houver contexto autenticado, o backend deve usar exclusivamente a identidade resolvida do token/sessao.
- Em fluxo anonimo, o endpoint deve operar sem assumir identidade arbitraria fornecida pelo cliente.

Criterio de aceite:

- Alterar `userId` no body da requisicao nao pode mudar permissao, limite de uso, elegibilidade ou resposta funcional do endpoint.

Arquivo de referencia:

- `server/routes/coupons.js`

### 10.5 Requisito de consistencia de schema para pedidos

- Fluxos criticos de checkout, pagamento e criacao de pedidos nao devem depender implicitamente de colunas que podem nao existir em ambientes legados.
- O sistema deve garantir schema compativel por migracao formal, validacao de bootstrap ou protecao explicita antes do ponto de escrita.
- Falhas de schema devem ser detectadas antes da confirmacao do pagamento e tratadas de forma controlada.

Criterio de aceite:

- O pedido nao pode falhar silenciosamente por ausencia de coluna estrutural necessaria ao fluxo financeiro ou operacional.

Arquivo de referencia:

- `server/routes/payment.js`

### 10.6 Requisito de prevencao contra Race Conditions (Condicao de Corrida)

- Operacoes concorrentes criticas (checkout, estoque, cupons, cashback) devem ser tratadas com transacoes de banco de dados e locks adequados (`FOR UPDATE`).
- O sistema nao pode apenas "verificar saldo/estoque" e depois "debitar"; ambas as acoes devem ocorrer dentro do mesmo lock transacional para impedir abusos por requisicoes simultaneas.

Criterio de aceite:

- Disparar 50 requisicoes simultaneas para compra da ultima unidade de um produto deve resultar em apenas 1 compra concluida e 49 rejeitadas por falta de estoque.

### 10.7 Requisito de mitigacao contra Negação de Servico (DoS) e Limite de Payloads

- O backend deve restringir o tamanho maximo de qualquer entrada processada.
- O parser de JSON do express (`express.json()`) deve conter limite explicito e conservador de payload (ex: `limit: '2mb'`).
- Limites maximos (length) para campos especificos devem ser validados em middlewares antes de persistencia ou logica pesada.

Criterio de aceite:

- Enviar um JSON de 50MB para qualquer endpoint do backend deve ser rejeitado imediatamente pelo parser antes de sobrecarregar a aplicacao.

### 10.8 Requisito de inspecao profunda em Uploads (Magic Bytes)

- O sistema nao deve confiar em extensoes de arquivos (`.jpg`, `.mp4`) ou no mimetype informado no cabecalho HTTP pelo cliente.
- Todo upload deve ter sua assinatura binaria real (Magic Bytes) verificada no servidor para garantir que o conteudo condiz com a extensao alegada.
- Essa regra aplica-se especialmente a arquivos que nao sao processados ou "refeitos" por bibliotecas graficas (como videos e SVGs).

Criterio de aceite:

- Enviar um arquivo PHP malicioso renomeado para `video.mp4` deve ser detectado e bloqueado pela inspecao binaria do backend.

### 10.9 Requisito de ofuscacao em enumeracao de usuarios

- Respostas publicas sobre existencia de registros sensiveis (como tentativa de login, recuperacao de senha ou novo cadastro) nao devem revelar se a entidade especifica existe ou nao no banco.
- O cadastro de usuario deve usar abordagens ofuscadas (ex: e-mail de alerta "Tentativa de novo cadastro") em vez de retornar ao frontend "O e-mail X ja esta cadastrado".

Criterio de aceite:

- Submeter um e-mail cadastrado e um nao-cadastrado no endpoint de registro ou login nao pode apresentar diferenca clara na resposta ou no tempo de processamento perceptivel que permita enumeracao.

## 11. Regras Complementares de Implementacao

- Qualquer endpoint que receba `:id`, `order_id`, `product_id`, `user_id`, `address_id`, `answer_id` ou correlatos deve validar ownership, escopo ou acessibilidade real no backend.
- Validacao de existencia isolada nunca deve ser considerada suficiente para autorizacao.
- Em rotas publicas ou parcialmente publicas, o cliente nao deve influenciar decisao de permissao com IDs arbitrarios.
- Toda decisao financeira derivada de frete, desconto, cashback, subtotal, total ou item elegivel deve ser recalculada ou validada exclusivamente no servidor.
- Quando possivel, respostas para recursos nao acessiveis devem usar `404` para reduzir capacidade de enumeracao.
- Toda nova rota que use relacao entre entidades deve validar tambem a integridade do vinculo entre essas entidades, e nao apenas os IDs individualmente.

## 12. Testes Obrigatorios de Regressao Para Essas Classes de Risco

- Deve existir teste negativo para tentativa de manipulacao de `shipping.cost` no checkout.
- Deve existir teste negativo para tentativa de criar review com `order_id` legitimo e `product_id` pertencente a outro contexto.
- Deve existir teste negativo para tentativa de enviar ou remover feedback em `answer_id` nao acessivel.
- Deve existir teste negativo para tentativa de influenciar validacao de cupom via `userId` arbitrario no body.
- Deve existir teste que valide comportamento seguro em ambiente com schema incompleto, legado ou desatualizado quando o fluxo depender de colunas obrigatorias.
- Todo teste positivo legitimo deve ter correspondente teste negativo de abuso para a mesma regra critica.
