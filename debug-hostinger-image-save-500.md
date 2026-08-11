# Debug Session: hostinger-image-save-500
- **Status**: [OPEN]
- **Issue**: Erro 500 ao salvar imagem de produto no site hospedado na Hostinger, enquanto no ambiente local o salvamento funciona normalmente.
- **Debug Server**: Pending
- **Log File**: .dbg/trae-debug-log-hostinger-image-save-500.ndjson

## Reproduction Steps
1. Abrir o painel administrativo no ambiente hospedado.
2. Editar um produto com imagens.
3. Acionar o botão "Salvar Alterações".
4. Observar o erro HTTP 500 na requisição relacionada ao salvamento/upload.

## Hypotheses & Verification
| ID | Hypothesis | Likelihood | Effort | Evidence |
|----|------------|------------|--------|----------|
| A | O banco da Hostinger está com schema desatualizado em colunas usadas no update do produto/imagens. | High | Low | Strong static evidence |
| B | A rota de upload/salvamento passou a depender de validação de arquivo ou pacote que está diferente em produção. | Medium | Low | Weakened by code inspection |
| C | O payload de imagens/cores está chegando em formato aceito localmente, mas quebra parsing ou serialização no backend hospedado. | Medium | Low | Pending |
| D | A Hostinger está falhando em permissão/caminho de escrita de arquivos, e o 500 aparece na etapa de persistência de imagem. | Medium | Medium | Pending |
| E | O erro vem de alguma validação nova de segurança no backend que só é acionada no fluxo hospedado por diferença de env/dependências. | Low | Medium | Weakened by code inspection |

## Log Evidence
- `server/routes/products.js`: a rotina `ensureProductDisplaySupport()` adiciona apenas parte das colunas de display/paleta (`description_style`, `content_sections`, `copy_image_path`, `palette_lid_*`, `palette_colors_gap`, `palette_padding`), mas nao cria `palette_name`, `palette_case_style`, `show_palette_color_names`, `palette_preview_rows`, `palette_preview_columns`, `palette_colors`, nem as colunas `virtual_try_on_*`.
- `server/routes/products.js`: a rota `PUT /:id` atualiza `products` usando todas essas colunas no `UPDATE products SET ...`.
- `server/schema.sql`: o schema principal local ja contem essas colunas na tabela `products`, o que explica por que local funciona e producao pode falhar se o banco estiver legado.
- `server/routes/upload.js`: a funcao `isValidMagicBytes()` atualmente retorna `true`, e a rota `POST /products` grava arquivo com `sharp`/`fs` sem tocar no banco. Isso enfraquece a hipotese de que a ultima mudanca de seguranca de upload seja a causa principal do 500 no clique de salvar.

## Verification Conclusion
- Principal suspeito atual: mismatch de schema no banco da Hostinger, especialmente na tabela `products`.
- Proximo passo recomendado: confirmar no Network se o 500 ocorre em `PUT /api/products/:id` ou em `POST /api/upload/products`, e checar no MySQL hospedado a existencia das colunas usadas no `UPDATE`.
