# Reimplantar Node.js na Hostinger Agora

Use este arquivo para reimplantar a aplicacao sem ficar tentando adivinhar o que subir.

## Pasta pronta para usar

Suba esta pasta local para a Hostinger:

`C:\Users\Ricardo Gomes\Desktop\SITEBIBIMIX\SITEBIBIMIX\HOSTINGER\2026-05-31_15-58-28\nodejs`

## Objetivo

Deixar a app Node.js da Hostinger rodando novamente com:

- backend completo
- frontend buildado em `public/`
- arquivos `.env`, `.env.production`, `.env.staging`, `.env.development`
- uploads incluidos

## Passo 1. Fazer backup da pasta atual

No Gerenciador de Arquivos da Hostinger:

1. Entre na pasta atual da app Node.
2. Renomeie `nodejs` para `nodejs_backup_antes_reimplante`.

## Passo 2. Enviar a nova pasta

1. Envie a pasta local pronta:

`C:\Users\Ricardo Gomes\Desktop\SITEBIBIMIX\SITEBIBIMIX\HOSTINGER\2026-05-31_15-58-28\nodejs`

2. Garanta que o nome final no servidor fique exatamente:

`nodejs`

## Passo 3. Conferir a configuracao da app Node

No painel da Hostinger, confirme:

- `Entry file`: `server.js`
- `Node version`: `22.x`
- `NODE_ENV`: `production`

## Passo 4. Instalar dependencias

Abra o terminal da Hostinger dentro da pasta `nodejs` e rode:

```bash
npm install --omit=dev
```

Se quiser forcar uma reinstalacao limpa:

```bash
rm -rf node_modules
npm install --omit=dev
```

## Passo 5. Reiniciar a app

No painel da Hostinger:

1. Pare a app Node.js.
2. Inicie novamente.

## Passo 6. Testar imediatamente

Teste nesta ordem:

1. `https://SEU_DOMINIO/api/health`
2. `https://SEU_DOMINIO/api/settings/public`
3. `https://SEU_DOMINIO/api/products`
4. `https://SEU_DOMINIO/`

## Resultado esperado

### Se `/api/health` abrir com `{"ok":true}`

- a app Node iniciou
- o problema principal nao e mais start da app

### Se `/api/health` falhar

- ainda existe erro de inicializacao
- veja imediatamente o log da app Node na Hostinger

## SQL de emergencia para desligar manutencao

Se a app subir mas o site continuar respondendo `503`, execute este SQL no banco da Hostinger:

```sql
UPDATE site_settings
SET
  maintenance_enabled = 0,
  maintenance_schedule_enabled = 0,
  maintenance_window_start = NULL,
  maintenance_window_end = NULL,
  maintenance_estimated_end = NULL;
```

Depois reinicie a app Node e teste de novo:

- `/api/health`
- `/api/settings/public`
- `/api/products`

## Se ainda der erro

Copie do log da Hostinger:

- a primeira linha do erro
- o stack trace
- se ocorre ao iniciar ou ao acessar `/api/health`

Com isso eu consigo te dizer exatamente o proximo ajuste sem tentativa.
