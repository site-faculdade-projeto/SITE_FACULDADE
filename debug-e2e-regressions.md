## Status

- Sessão: `e2e-regressions`
- Estado: `OPEN`

## Sintoma

- Os testes unitários e de coverage passam.
- Os testes E2E falham em 5 cenários:
  - login admin
  - central de ajuda
  - fluxo de compra na home
  - redirecionamento de acesso admin sem autenticação
  - redirecionamento com token admin inválido

## Hipóteses

1. Os testes E2E estão desatualizados e continuam procurando textos, placeholders ou rotas antigas.
2. O fluxo de proteção de rota do admin mudou, e agora a página `/entrar-99x-log` renderiza outra tela em vez de redirecionar para `/entrar-99x-log/login`.
3. Os mocks usados nos testes E2E não cobrem mais as chamadas que a UI atual faz, então as páginas renderizam vazias.
4. O login admin de teste usa credenciais antigas (`admin` / `123456`) que não existem mais no ambiente atual.
5. Houve regressão real em rotas ou renderização, mas ela afeta só os cenários cobertos pelos E2E e não os testes unitários.

## Próximos Passos

1. Ler os testes E2E que falharam.
2. Ler as páginas e rotas envolvidas.
3. Reproduzir localmente os cenários para determinar se o problema está nos testes, nos mocks ou na aplicação.
