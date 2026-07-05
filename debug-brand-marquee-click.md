# [OPEN] Debug Session: brand-marquee-click

## Sintoma
- Clique na marca dentro do `div`/marquee da vitrine não produz efeito visível.

## Objetivo
- Confirmar se o evento de clique chega ao handler.
- Confirmar se os dados da marca/slide existem e são válidos.
- Confirmar se há interferência de drag, renderização duplicada ou dados inconsistentes.

## Hipóteses
- H1. O `pointerdown`/drag do marquee está suprimindo o `click` antes do handler final.
- H2. O clique chega, mas o `toast` não renderiza nessa árvore/composição da página.
- H3. Os `brandSlides` estão vindo com `id`/`alt`/`image` inconsistentes do backend ou da persistência.
- H4. O marquee renderiza elementos duplicados/`aria-hidden` e o item clicado não corresponde ao slide ativo esperado.
- H5. Existe CSS/camada/estado de animação que captura ponteiro no container e impede o `button`/`img`.

## Plano De Evidência
- Instrumentar o clique no componente `CategoryShowcaseBlock.jsx`.
- Expor um script de captura simples para o usuário executar sem teste automatizado de browser.
- Verificar origem de `brandSlides` no frontend e persistência/backend/banco.

## Status
- Aberto; aguardando coleta de evidências por instrumentação.

## Evidência Inicial
- O banco atual em `site_settings.category_showcases` contém uma vitrine ativa com `brandCarousel.enabled = true`.
- Os slides atuais de marca têm `id`, `alt`, `label`, `image` e `productIds` válidos para `Ruby rose` e `Mia make`.
- A instrumentação já registrou eventos `F` (`brand slides snapshot`), confirmando que o frontend recebeu os slides no componente.
- Ainda não há eventos `B/C/D/E`, então ainda falta a reprodução manual do clique após a instrumentação.

## Análise Parcial
- H3 (dados inválidos no banco) está parcialmente rejeitada: os slides persistidos estão consistentes.
- A ausência total de `B/C/D/E` após a tentativa de clique indica que o evento não está chegando ao container/handler instrumentado, ou a interação real está sendo absorvida antes dessa árvore.
- Próxima coleta: script manual no console do navegador para rastrear `pointerdown`, `pointerup` e `click` em captura e bolha no `div`, `button` e `img`.
