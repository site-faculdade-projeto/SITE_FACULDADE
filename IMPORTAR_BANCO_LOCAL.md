# Importar `banco.sql` no banco local

Use este arquivo para importar o dump `banco.sql` no MySQL/MariaDB local.

## Arquivos

- Script: `C:\Users\Ricardo Gomes\Desktop\SITEBIBIMIX\SITEBIBIMIX\importar_banco_local.ps1`
- Dump: `C:\Users\Ricardo Gomes\Desktop\SITEBIBIMIX\SITEBIBIMIX\banco.sql`

## Banco padrao

O script usa por padrao o banco:

`u773840637_BelAmori_DB`

## Como executar

Abra o PowerShell na pasta do projeto e rode:

```powershell
powershell -ExecutionPolicy Bypass -File .\importar_banco_local.ps1
```

Ele vai:

- localizar o `mysql.exe`
- pedir a senha do MySQL local
- criar o banco se nao existir
- importar o `banco.sql`

## Exemplo com parametros

```powershell
powershell -ExecutionPolicy Bypass -File .\importar_banco_local.ps1 -MySqlHost 127.0.0.1 -MySqlPort 3306 -MySqlUser root -DatabaseName u773840637_BelAmori_DB
```

## Se quiser importar para outro banco

```powershell
powershell -ExecutionPolicy Bypass -File .\importar_banco_local.ps1 -DatabaseName sitebibimix_local
```

## Observacao

Se o `mysql.exe` nao estiver instalado ou nao for encontrado, ajuste o script com o caminho correto do cliente MySQL/MariaDB local.
