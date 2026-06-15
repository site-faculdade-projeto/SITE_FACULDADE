## Contexto

- Sintoma: frontend mostra erros "Erro ao buscar banners/regras de cashback/categorias/configurações".
- Objetivo: verificar se o backend está falhando por indisponibilidade do banco.

## Hipóteses

1. O backend está rodando sem as variáveis `DB_*` carregadas.
2. O banco local existe, mas o processo atual não recebeu as credenciais corretas.
3. As últimas alterações de frontend não são a causa raiz.

## Evidências coletadas

- `curl http://localhost:5000/api/health` retornou `{"ok":false,"services":{"database":"down"}}`.
- Não existe `server/.env`.
- O processo na porta `5000` é `node server.js`.
- `server/database.js` depende de `DB_HOST`, `DB_USER`, `DB_PASSWORD` e `DB_NAME`.
- `node server/test-db.js` conecta com sucesso quando executado com:
  - `DB_HOST=localhost`
  - `DB_USER=bibimix_app`
  - `DB_PASSWORD=p7F#2mQ!8vL@3zT^k1`
  - `DB_NAME=bibimix_db`

## Conclusão

- O código e o MySQL local estão funcionando.
- A falha está no processo atual do backend, que foi iniciado sem arquivo `server/.env` e sem as variáveis de ambiente necessárias.

## Próxima ação recomendada

1. Criar `server/.env` com as credenciais válidas.
2. Reiniciar o backend.
3. Validar `GET /api/health` até retornar `database: ok`.
