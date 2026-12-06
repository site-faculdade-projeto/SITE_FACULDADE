﻿﻿﻿﻿import { expect, test } from '@playwright/test';
import { mockCommonApi } from './helpers/apiMocks';

test.describe('Fluxo de compra', () => {
  test('adiciona produto ao carrinho na home', async ({ page }) => {
    await mockCommonApi(page);
    const mockedProduct = {
      id: 1,
      name: 'Brinquedo Teste',
      description: 'Produto para E2E',
      category: 'brinquedos',
      categoryName: 'Brinquedos',
      brand: 'Bela Amori',
      price: 99.9,
      promotionalPrice: 79.9,
      stock: 10,
      isActive: true,
      sku: 'BRINQ-E2E-1',
      discount: 20,
      image: 'https://via.placeholder.com/300',
      imageThumb: 'https://via.placeholder.com/300',
      images: ['https://via.placeholder.com/300'],
      imageThumbs: ['https://via.placeholder.com/300'],
      colors: [],
      specs: []
    };

    await page.route('**/api/products', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([mockedProduct])
      });
    });

    await page.route('**/api/products/1', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockedProduct)
      });
    });

    await page.goto('/');

    await expect(page.getByText('Brinquedo Teste')).toBeVisible();
    await page.getByText('Brinquedo Teste').click();
    await page.getByRole('button', { name: 'Comprar' }).click();
    await expect(page.getByRole('heading', { name: /Minha sacola \(1 item\)/i })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Finalizar Compra' })).toBeVisible();
  });
});
