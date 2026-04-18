import { expect, test } from '@playwright/test';
import { mockCommonApi } from './helpers/apiMocks';

test.describe('Central de Ajuda', () => {
  test('filtra FAQs por busca e categoria', async ({ page }) => {
    await mockCommonApi(page);
    await page.goto('/central-de-ajuda');

    await expect(page.getByRole('heading', { name: 'Como podemos ajudar você?' })).toBeVisible();
    await expect(page.getByText('Como rastrear meu pedido?')).toBeVisible();

    await page.getByPlaceholder('Digite sua dúvida aqui (ex: rastreamento, troca, prazo)...').fill('garantia');
    await expect(page.getByText('Os brinquedos possuem garantia?')).toBeVisible();
    await expect(page.getByText('Como rastrear meu pedido?')).not.toBeVisible();

    await page.getByRole('button', { name: 'Entregas' }).click();
    await expect(page.getByText('Qual o prazo de entrega?')).toBeVisible();
  });
});
