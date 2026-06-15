[OPEN] Debug Session: data-fetch-errors

Context
- Symptom: frontend mostra erros ao buscar banners, regras de cashback, categorias e configurações.
- Expected: chamadas de carregamento inicial devem retornar dados sem erro.

Initial Hypotheses
- H1: a API/backend não está em execução, então o frontend falha em todas as requisições iniciais.
- H2: a URL base da API está incorreta no frontend, apontando para host/porta errados.
- H3: o backend está rodando, mas a conexão com banco/variáveis de ambiente falha e as rotas retornam erro.
- H4: existe problema de CORS/proxy e o navegador bloqueia as chamadas antes de chegar ao backend.
- H5: as rotas existem, mas responderam com 401/404/500 por regressão recente de servidor ou contexto de dados.

Plan
- Inspecionar `DataContext` para identificar endpoints e estratégia de fetch.
- Verificar configuração de ambiente/proxy do frontend.
- Verificar se o servidor backend está em execução e respondendo.
- Coletar evidências de runtime e confirmar/rejeitar hipóteses.
