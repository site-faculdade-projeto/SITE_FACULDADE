ESPECIFICAÇÃO TÉCNICA — SISTEMA SEGURO DE UPLOAD E APROVAÇÃO DE PRODUTOS
1. Objetivo

Implementar no Artesão Conectado um sistema seguro para que artesãos possam cadastrar produtos e enviar imagens, porém nenhum produto enviado por um artesão poderá ser publicado imediatamente.

Todo produto enviado deverá:

Ser submetido a autenticação e autorização.
Passar por validações de segurança.
Ter a imagem processada pelo servidor.
Ser armazenado de forma segura.
Receber status pending.
Ficar invisível no catálogo público.
Aparecer em uma fila de moderação no painel administrativo.
Ser analisado por um administrador.
Ser aprovado ou rejeitado.
Somente produtos com status approved poderão aparecer publicamente.
2. Arquitetura desejada

Implementar o seguinte fluxo:

                    ARTESÃO
                       │
                       │ Cadastro do produto
                       │ + imagem
                       ▼
              ┌─────────────────┐
              │ FRONTEND REACT  │
              └────────┬────────┘
                       │
                       │ HTTPS
                       ▼
              ┌─────────────────┐
              │ API NODE/EXPRESS│
              └────────┬────────┘
                       │
             ┌─────────┼─────────┐
             ▼         ▼         ▼
           JWT      Rate Limit  Multer
             │         │         │
             └─────────┼─────────┘
                       ▼
              Validação do arquivo
                       │
                       ▼
                    SHARP
                       │
                       ▼
              Nova imagem WebP
                       │
                       ▼
                 STORAGE
                       │
                       ▼
                    MYSQL
                       │
                  status=pending
                       │
                       ▼
              PAINEL ADMINISTRATIVO
                       │
                 ┌─────┴─────┐
                 ▼           ▼
             APROVAR       REJEITAR
                 │           │
                 ▼           ▼
             approved     rejected
                 │
                 ▼
        CATÁLOGO PÚBLICO
3. Regra principal de segurança

Nunca considerar um arquivo enviado pelo usuário como confiável.

A extensão, nome e MIME type enviados pelo navegador não devem ser utilizados isoladamente para determinar se o arquivo é realmente uma imagem.

O backend deverá validar o arquivo e posteriormente processá-lo com Sharp.

O arquivo original enviado pelo usuário não deverá ser disponibilizado diretamente ao público.

4. Formatos permitidos

Inicialmente aceitar somente:

JPEG
PNG
WebP

Não aceitar:

SVG
GIF
BMP
TIFF
PDF
ZIP
RAR
EXE
JS
HTML
PHP
etc.

A implementação poderá ser expandida posteriormente caso exista necessidade.

5. Limite de tamanho

Definir limite máximo para cada imagem.

Sugestão:

5 MB por imagem

O limite deve ser aplicado no backend, não somente no frontend.

O frontend pode informar:

A imagem deve possuir no máximo 5 MB.

Porém o backend deve obrigatoriamente bloquear arquivos acima do limite.

6. Limitação de dimensões

Também devem ser verificadas as dimensões da imagem.

Sugestão:

Máximo: 6000 × 6000 pixels

Imagens maiores devem ser rejeitadas ou tratadas de maneira segura.

Após validação, redimensionar para uma dimensão adequada ao catálogo.

Sugestão:

máximo de 1600 × 1600 pixels

Preservar proporção.

Não aumentar imagens pequenas desnecessariamente.

7. Processamento com Sharp

Após o upload, utilizar Sharp para:

validar que o arquivo pode ser decodificado;
corrigir orientação EXIF;
redimensionar;
remover/reduzir informações desnecessárias;
converter para WebP;
gerar um novo arquivo.

Exemplo conceitual:

await sharp(input)
  .rotate()
  .resize({
    width: 1600,
    height: 1600,
    fit: 'inside',
    withoutEnlargement: true
  })
  .webp({
    quality: 85
  })
  .toFile(output);

Não disponibilizar o arquivo original enviado pelo usuário.

Depois que o processamento for concluído com sucesso, o arquivo original temporário deverá ser removido.

8. Nome dos arquivos

Nunca utilizar diretamente:

req.file.originalname

como nome do arquivo armazenado.

O servidor deverá gerar um nome aleatório.

Preferencialmente utilizar UUID ou identificador criptograficamente seguro.

Exemplo:

8f7c2d3a-7c42-4f9d-8c22-a123456789.webp

ou equivalente.

O usuário não deve conseguir determinar o caminho final do arquivo.

9. Proteção contra Path Traversal

Nunca permitir que dados enviados pelo usuário determinem diretamente caminhos no filesystem.

Não fazer:

path.join(uploadDir, req.body.filename)

sem validação.

O caminho deverá ser construído exclusivamente pelo servidor.

10. Armazenamento

Separar o armazenamento dos arquivos enviados do código da aplicação sempre que possível.

Estrutura conceitual:

server/
├── server.js
├── database.js
├── routes/
├── middleware/
├── services/
└── ...

storage/
└── products/
    ├── uuid1.webp
    ├── uuid2.webp
    └── uuid3.webp

Se o backend estiver hospedado no Render ou outro serviço com filesystem efêmero, não assumir que arquivos armazenados localmente serão permanentes.

Nesse caso, criar uma camada de armazenamento persistente/externa.

A implementação deverá manter o sistema preparado para trocar o storage posteriormente sem alterar a lógica de produtos.

11. Banco de dados

Adicionar ao sistema de produtos um status de publicação.

Sugestão:

draft
pending
approved
rejected
Significado
draft

Produto ainda sendo preenchido pelo artesão.

Não aparece publicamente.

pending

Produto enviado e aguardando análise administrativa.

Não aparece publicamente.

approved

Produto aprovado pelo administrador.

Pode aparecer no catálogo público.

rejected

Produto rejeitado.

Não aparece publicamente.

12. Estrutura sugerida para produtos

Manter a estrutura atual e adicionar os campos necessários.

Exemplo:

products

id
user_id
name
description
price
category
image
status
created_at
updated_at

Adicionar, se ainda não existirem:

status
rejection_reason
moderated_by
moderated_at

Os nomes devem ser adaptados à estrutura atual do banco.

13. Histórico de moderação

Sempre que um administrador aprovar ou rejeitar um produto, registrar:

moderated_by
moderated_at
status
rejection_reason

Exemplo:

Produto: 8392
Status: rejected
Administrador: 1
Data: 2026-09-16 23:00
Motivo: Imagem não corresponde ao produto anunciado.

Isso proporciona rastreabilidade.

14. Motivo da rejeição

Quando o administrador rejeitar um produto, deverá existir um campo para informar o motivo.

Exemplos:

Imagem inadequada
Imagem não corresponde ao produto
Conteúdo impróprio
Descrição inadequada
Produto não relacionado ao objetivo da plataforma
Informações insuficientes
Outro

Permitir também uma observação personalizada.

15. Autenticação

O endpoint de criação/upload deverá exigir autenticação JWT.

Exemplo conceitual:

POST /api/products
Authorization: Bearer TOKEN

E:

POST /api/products/:id/image
Authorization: Bearer TOKEN

Usuários não autenticados devem receber:

401 Unauthorized
16. Autorização

Não basta verificar se o usuário está autenticado.

O sistema deverá verificar se o produto pertence ao usuário autenticado.

Exemplo:

Usuário 57
     │
     ▼
Produto 8392
     │
     ├── user_id = 57 → PERMITIR
     │
     └── user_id = 91 → BLOQUEAR

Isso deve impedir que um artesão altere, substitua ou envie imagens para produtos pertencentes a outro usuário.

17. Proteção das rotas administrativas

Somente usuários com perfil administrativo poderão:

GET /admin/products/pending
POST /admin/products/:id/approve
POST /admin/products/:id/reject

Um artesão comum tentando acessar essas rotas deverá receber:

403 Forbidden
18. Rate Limit

Criar rate limit específico para endpoints de upload.

O objetivo é impedir que um usuário tente realizar centenas ou milhares de uploads para consumir:

armazenamento;
CPU;
memória;
largura de banda;
recursos do servidor.

O limite deverá ser razoável para o funcionamento normal da plataforma.

Não utilizar somente um rate limit global.

Criar uma proteção específica para upload.

19. Helmet

Manter o Helmet habilitado no Express.

Exemplo:

app.use(helmet());

Adequar as políticas ao funcionamento real do frontend/backend.

20. HTTPS

Todas as operações de autenticação e upload devem ocorrer através de HTTPS em produção.

Nunca enviar JWT ou imagens através de HTTP sem criptografia.

21. Fluxo de cadastro do artesão

O frontend deverá permitir:

Nome do produto
Descrição
Categoria
Preço
Imagem

Ao clicar:

[ ENVIAR PRODUTO ]

o sistema deverá informar:

Produto enviado para análise. Ele será publicado após aprovação da administração.

Não informar que o produto está publicado.

22. Interface do artesão

Após o envio, o artesão deverá conseguir visualizar o status:

MEUS PRODUTOS

┌─────────────────────────────┐
│ Bolsa artesanal             │
│                             │
│ Status: 🟡 Em análise      │
└─────────────────────────────┘

Após aprovação:

Status: 🟢 Aprovado

Após rejeição:

Status: 🔴 Rejeitado

Motivo:
A imagem não corresponde ao produto.

Opcionalmente disponibilizar:

[ EDITAR E REENVIAR ]
23. Painel administrativo

Criar uma área:

Administração
   └── Moderação de produtos

Mostrar:

Produtos pendentes: 12

Lista:

┌─────────────────────────────────────┐
│ [IMAGEM]                            │
│                                     │
│ Bolsa artesanal                     │
│ Artesão: João                       │
│ Categoria: Moda                     │
│ Preço: R$ 89,90                     │
│                                     │
│ [ VISUALIZAR ]                      │
│ [ APROVAR ]   [ REJEITAR ]         │
└─────────────────────────────────────┘
24. Visualização administrativa

Antes de aprovar, o administrador deverá conseguir visualizar:

imagem;
nome;
descrição;
categoria;
preço;
artesão;
data de envio.

Não é necessário permitir que o administrador execute ou baixe o arquivo original.

25. Aprovação

Ao clicar em:

APROVAR

o backend deverá:

verificar autenticação;
verificar se o usuário é administrador;
verificar se o produto existe;
alterar:
status = approved
registrar:
moderated_by
moderated_at
limpar eventual rejection_reason.

O produto então poderá aparecer no catálogo público.

26. Rejeição

Ao clicar:

REJEITAR

solicitar o motivo.

Exemplo:

┌─────────────────────────────┐
│ Rejeitar produto             │
│                              │
│ Motivo:                      │
│ [_________________________]  │
│                              │
│ [ CANCELAR ] [ REJEITAR ]   │
└─────────────────────────────┘

O backend deverá alterar:

status = rejected

e registrar:

rejection_reason
moderated_by
moderated_at
27. Reenvio após rejeição

Se o artesão alterar um produto rejeitado e reenviar para análise:

rejected
   ↓
artesão corrige
   ↓
pending

O produto não deverá automaticamente voltar para approved.

Ele deverá passar novamente pela moderação.

28. Regra fundamental do catálogo público

As consultas públicas de produtos deverão retornar somente produtos aprovados.

Exemplo conceitual:

SELECT *
FROM products
WHERE status = 'approved';

Não utilizar somente filtros no React.

A proteção deve existir no backend.

Mesmo que alguém tente manipular a requisição do frontend, produtos pending e rejected não devem ser retornados pela API pública.

29. Segurança adicional da API pública

Evitar endpoints que retornem todos os produtos independentemente do status.

Errado:

GET /api/products
→ retorna pending + approved + rejected

Correto:

GET /api/products
→ retorna somente approved

O painel administrativo deverá possuir endpoint separado para produtos pendentes.

30. Não confiar no frontend

Todas as regras importantes devem ser implementadas no backend.

O frontend pode impedir:

arquivo > 5 MB

mas o backend também deve impedir.

O frontend pode esconder:

botão Aprovar

de artesãos.

Mas o backend também deve impedir que um artesão faça manualmente:

POST /admin/products/8392/approve

A segurança não pode depender do React.

31. Proteção contra abuso

Implementar também:

limite de tamanho;
limite de dimensões;
rate limit;
autenticação;
autorização;
validação do conteúdo;
processamento com Sharp;
nomes aleatórios;
armazenamento separado;
logs;
tratamento de erros;
limite de quantidade de produtos por usuário, se necessário.
32. Tratamento de erros

Não retornar informações internas do servidor.

Evitar respostas como:

Error: ENOENT /home/user/server/uploads/...

ou stack traces em produção.

Retornar mensagens genéricas:

{
  "success": false,
  "message": "Não foi possível processar a imagem."
}

Os detalhes técnicos devem ficar nos logs do servidor.

33. Logs

Registrar eventos relevantes, por exemplo:

UPLOAD_RECEIVED
UPLOAD_REJECTED
IMAGE_PROCESSED
PRODUCT_CREATED
PRODUCT_APPROVED
PRODUCT_REJECTED

Para moderação:

Administrador 1 aprovou produto 8392.

ou:

Administrador 1 rejeitou produto 8392.
Motivo: imagem não corresponde ao produto.

Não registrar senhas, tokens JWT ou outros dados secretos.

34. Exclusão de imagens

Quando um artesão substituir uma imagem:

imagem antiga
      ↓
nova imagem processada
      ↓
produto atualizado

A imagem antiga que não estiver mais sendo utilizada deverá ser removida do armazenamento, respeitando a necessidade de manter histórico caso o sistema venha a implementá-lo.

Também implementar limpeza de arquivos temporários caso uma operação falhe.

35. Checklist de implementação

Antes de considerar a funcionalidade concluída, verificar:

[ ] Upload exige login
[ ] Upload exige HTTPS
[ ] Multer possui limite de tamanho
[ ] MIME type é validado
[ ] Conteúdo real da imagem é validado
[ ] Sharp processa a imagem
[ ] Imagem é convertida para WebP
[ ] Imagem é redimensionada
[ ] Dimensões máximas são verificadas
[ ] Nome do arquivo é gerado pelo servidor
[ ] Path Traversal é impossível
[ ] Arquivo original não é disponibilizado
[ ] Rate limit específico para upload
[ ] Artesão só altera seus próprios produtos
[ ] Administrador possui rota protegida
[ ] Produto novo recebe status pending
[ ] Pending não aparece no catálogo
[ ] Rejected não aparece no catálogo
[ ] Somente approved aparece publicamente
[ ] Administrador consegue visualizar pendentes
[ ] Administrador consegue aprovar
[ ] Administrador consegue rejeitar
[ ] Rejeição possui motivo
[ ] Histórico de moderação é registrado
[ ] Artesão consegue visualizar o status
[ ] Produto rejeitado pode ser corrigido e reenviado
[ ] Erros internos não são expostos
[ ] Logs são registrados
[ ] Arquivos temporários são removidos
[ ] Storage é compatível com a hospedagem utilizada
36. Regra de ouro da implementação

Não modificar desnecessariamente funcionalidades existentes.

Antes de alterar o código:

analisar a estrutura atual do projeto;
identificar as rotas existentes de produtos;
identificar como o upload já é realizado;
identificar o modelo/tabela atual de produtos;
identificar o middleware JWT existente;
identificar o middleware de administrador existente;
reutilizar componentes existentes quando possível;
realizar alterações incrementais;
preservar compatibilidade com produtos existentes.

Caso a aplicação já possua produtos cadastrados, não apagar nem alterar dados existentes sem necessidade.

37. Resultado esperado

Ao final da implementação, o Artesão Conectado deverá funcionar desta maneira:

ARTESÃO
   │
   │ cria produto
   ▼
UPLOAD SEGURO
   │
   ▼
PROCESSAMENTO DA IMAGEM
   │
   ▼
PRODUTO PENDENTE
   │
   │
   │       ADMIN
   │         │
   │         ▼
   └────► ANÁLISE
             │
       ┌─────┴─────┐
       ▼           ▼
    APROVAR      REJEITAR
       │           │
       ▼           ▼
  PUBLICADO     CORREÇÃO
                   │
                   ▼
                REENVIO
                   │
                   ▼
                PENDENTE

Objetivo final: nenhum conteúdo enviado por artesãos deverá aparecer publicamente sem passar pelo fluxo de segurança técnica e pela aprovação administrativa.

Observação para a IA que vai implementar

Antes de escrever código, faça uma análise do projeto existente e identifique os arquivos responsáveis por:

- criação/edição de produtos
- upload de imagens
- autenticação JWT
- autorização de administrador
- rotas Express
- modelo/tabela de produtos
- painel administrativo
- exibição pública do catálogo
- armazenamento atual de uploads

Depois, apresente um plano de alterações arquivo por arquivo, evitando reescrever componentes que já funcionam. Somente após identificar a estrutura real do projeto, implemente a funcionalidade.