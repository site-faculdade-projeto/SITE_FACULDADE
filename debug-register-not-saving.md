[OPEN] register-not-saving

## Sintoma
- O cadastro enviado pelo `form` não aparece depois em “Gerenciar Clientes”.

## Esperado
- Após criar um cliente com sucesso, o registro deve persistir e aparecer na listagem de clientes.

## Reproduzir
1. Abrir a tela de cadastro.
2. Enviar o formulário com nome, email, cpf, data de nascimento, gênero, senha e confirmação.
3. Abrir “Gerenciar Clientes”.
4. Verificar se o cliente recém-criado aparece na tabela.

## Hipóteses
| ID | Hipótese | Likelihood | Effort | Evidence |
|----|----------|------------|--------|----------|
| A | A requisição de cadastro falha e a UI não expõe a falha claramente | Alta | Baixa | Pending |
| B | O backend cria o usuário, mas a listagem usa outra fonte/rota/filtro | Alta | Média | Pending |
| C | Um campo do formulário é rejeitado/normalizado incorretamente no backend | Média | Baixa | Pending |
| D | O usuário é criado com status/campo que o oculta em “Gerenciar Clientes” | Média | Média | Pending |
| E | O fluxo quebra após inserir o usuário, em uma etapa secundária | Média | Média | Pending |

## Próximo passo
- Instrumentar frontend e backend do fluxo de cadastro e da listagem de clientes para coletar evidências.

## Evidências coletadas
- `auth.js:/register` registrou `existingCount: 1` para `rg142silva@gmail.com / 35277938877`.
- Na mesma execução, a rota devolveu `duplicate register returned success response`.
- Teste HTTP controlado retornou `201 {"success":true,"message":"Conta criada com sucesso! Verifique seu email."}` para cadastro duplicado.
- Teste com dados únicos registrou `user inserted during register` com `insertId: 23`.
- Consulta direta ao banco confirmou que o usuário único existe em `users` e a rota de admin lista direto de `users ORDER BY created_at DESC`.

## Conclusão atual
- Causa raiz confirmada: o backend mascara duplicidade como sucesso, então o usuário acredita que criou um novo cadastro, mas nenhum novo registro é inserido.
- A listagem de “Gerenciar Clientes” não é o problema primário; ela consulta diretamente a tabela `users`.

## Ajuste aplicado
- A rota [auth.js](file:///d:/Users/Public/SITE_FACUL/SITE-FACUL/server/routes/auth.js) agora responde `409` com `success: false` e a mensagem `Já existe uma conta cadastrada com este e-mail ou CPF.` quando encontra duplicidade.

## Verificação pós-ajuste
- Requisição HTTP controlada de duplicidade passou de `201 success:true` para `409 success:false`.
- Log `post-fix` mostra `existingCount: 1` seguido de `duplicate register detected`.
- Consulta ao banco confirmou `COUNT(*) = 1` para o registro existente, sem criação extra.
