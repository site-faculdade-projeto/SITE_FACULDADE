# Debug Session: mysql-parameter-warning [OPEN]

## Sintoma
- Aviso persistente com trecho `#problem:Parameter '$MySqlPas...`.
- O problema continua reaparecendo e impede/atrapalha o carregamento normal.

## Hipoteses Iniciais
- H1. Existe uma string de conexão, comando PowerShell ou script com `$MySqlPassword` sendo interpolado de forma incorreta.
- H2. Um arquivo `.env`, script de inicialização ou configuração está sendo lido como PowerShell e o caractere `$` está sendo tratado como parâmetro.
- H3. Algum `RunCommand`/script local usa PowerShell com aspas duplas e uma variável incompleta, gerando o warning de parâmetro.
- H4. O aviso não vem do app React em si, mas de um processo auxiliar de dev server, build ou integração backend.
- H5. Existe um arquivo recente alterado com credencial/nome de variável semelhante a `MySqlPassword` que está quebrando parsing.

## Proximo Passo
- Localizar todas as ocorrencias relacionadas a `MySql`, `Password`, `Parameter`, `PowerShell` e arquivos de script/env para identificar a origem exata antes de instrumentar ou corrigir.

## Evidencia Coletada
- Os arquivos [importar_dump_dados_multilinha.ps1](file:///c:/Users/Ricardo%20Gomes/Desktop/SITEBIBIMIX/SITEBIBIMIX/importar_dump_dados_multilinha.ps1), [restaurar_bibimix_db_do_backup.ps1](file:///c:/Users/Ricardo%20Gomes/Desktop/SITEBIBIMIX/SITEBIBIMIX/restaurar_bibimix_db_do_backup.ps1) e [atualizar_bibimix_db_com_dump.ps1](file:///c:/Users/Ricardo%20Gomes/Desktop/SITEBIBIMIX/SITEBIBIMIX/atualizar_bibimix_db_com_dump.ps1) ainda passavam argumentos do MySQL inline com `--password=$MySqlPassword`.
- O script [importar_banco_local.ps1](file:///c:/Users/Ricardo%20Gomes/Desktop/SITEBIBIMIX/SITEBIBIMIX/importar_banco_local.ps1) ja usava o padrao mais seguro com array de argumentos.
- Os diagnosticos atuais dos arquivos `.ps1` retornaram sem erro de sintaxe, entao o problema mais provavel era o padrao de chamada externa e nao o bloco `param(...)`.
- Depois da troca para arrays, o `PSScriptAnalyzer` ainda emitia warning porque o parametro exposto se chamava `MySqlPassword` e era do tipo `string`.

## Correcao Aplicada
- As chamadas inline de `mysql.exe` e `mysqldump.exe` foram substituidas por arrays de argumentos nos scripts suspeitos.
- As strings interpoladas com variaveis PowerShell foram trocadas por formatacao explicita com `-f`, inclusive para `--password`, `--host`, `--port`, `--user` e `--database`.
- A instrumentacao temporaria em [importar_banco_local.ps1](file:///c:/Users/Ricardo%20Gomes/Desktop/SITEBIBIMIX/SITEBIBIMIX/importar_banco_local.ps1) foi removida porque estava gerando novos avisos com `dbgUrl` e `dbgSession`.
- Os quatro scripts passaram a usar o parametro `MySqlSecret`, com prompt oculto via `Read-Host -AsSecureString`, convertendo para texto apenas no momento de montar os argumentos do cliente MySQL.
- Os diagnosticos atuais ficaram limpos para [importar_banco_local.ps1](file:///c:/Users/Ricardo%20Gomes/Desktop/SITEBIBIMIX/SITEBIBIMIX/importar_banco_local.ps1), [importar_dump_dados_multilinha.ps1](file:///c:/Users/Ricardo%20Gomes/Desktop/SITEBIBIMIX/SITEBIBIMIX/importar_dump_dados_multilinha.ps1), [restaurar_bibimix_db_do_backup.ps1](file:///c:/Users/Ricardo%20Gomes/Desktop/SITEBIBIMIX/SITEBIBIMIX/restaurar_bibimix_db_do_backup.ps1) e [atualizar_bibimix_db_com_dump.ps1](file:///c:/Users/Ricardo%20Gomes/Desktop/SITEBIBIMIX/SITEBIBIMIX/atualizar_bibimix_db_com_dump.ps1).

## Status
- Diagnosticos locais limpos e sem ocorrencias de `dbgUrl`/`dbgSession` nos scripts `.ps1`.
- Aguardando verificacao do usuario no fluxo real para confirmar se o aviso `Parameter '$MySqlPas...` desapareceu no ambiente dele.
