﻿﻿﻿﻿﻿﻿import { expect, test } from '@playwright/test';
import { mockCommonApi } from './helpers/apiMocks';

test.describe('Seguranca de acesso', () => {
  test('redireciona para login ao acessar area admin sem autenticacao', async ({ page }) => {
    await mockCommonApi(page);
    await page.goto('/entrar-99x-log');
    await expect(page).toHaveURL(/\/entrar-99x-log\/login$/);
  });

  test('token admin invalido perde acesso apos validacao', async ({ page }) => {
    await mockCommonApi(page);
    await page.route('**/api/auth/admin/verify', async (route) => {
      await route.fulfill({
        status: 403,
        contentType: 'application/json',
        body: JSON.stringify({ success: false, message: 'Token inválido.' })
      });
    });

    await page.addInitScript(() => {
      sessionStorage.setItem('Bela AmoriAdmin', 'true');
      sessionStorage.setItem('Bela AmoriAdminToken', 'token-invalido');
    });

    await page.goto('/entrar-99x-log');
    await expect(page).toHaveURL(/\/entrar-99x-log\/login$/);
  });
});
