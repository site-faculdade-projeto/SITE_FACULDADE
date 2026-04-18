import { expect, test } from '@playwright/test';
import { mockCommonApi } from './helpers/apiMocks';

test.describe('Login admin', () => {
  test('realiza login e redireciona para o dashboard', async ({ page }) => {
    await mockCommonApi(page);
    await page.goto('/entrar-99x-log/login');

    await page.getByPlaceholder('Nome de usuário').fill('admin');
    await page.getByPlaceholder('••••••••').fill('123456');
    await page.getByRole('button', { name: 'Entrar' }).click();

    await expect(page).toHaveURL(/\/entrar-99x-log$/);
    await expect(page.getByRole('heading', { name: 'Visão Geral' })).toBeVisible();
  });
});
