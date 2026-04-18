import type { Page, Route } from '@playwright/test';

const json = (route: Route, payload: unknown, status = 200) =>
  route.fulfill({
    status,
    contentType: 'application/json',
    body: JSON.stringify(payload)
  });

export async function mockCommonApi(page: Page) {
  await page.route('**/api/**', async (route) => {
    const url = route.request().url();
    const method = route.request().method();

    if (url.endsWith('/api/auth/csrf') && method === 'GET') {
      return json(route, { csrfToken: 'csrf-e2e-token' });
    }
    if (url.endsWith('/api/auth/admin/verify') && method === 'GET') {
      return json(route, { success: true });
    }
    if (url.endsWith('/api/auth/admin/login') && method === 'POST') {
      return json(route, { success: true, token: 'admin-token-e2e' });
    }
    if (url.includes('/api/settings/public') && method === 'GET') {
      return json(route, { themeColors: {} });
    }
    if (url.includes('/api/products/categories/all') && method === 'GET') {
      return json(route, []);
    }
    if (url.includes('/api/products') && method === 'GET') {
      return json(route, []);
    }
    if (url.includes('/api/cashback-rules') && method === 'GET') {
      return json(route, []);
    }
    if (url.includes('/api/banners') && method === 'GET') {
      return json(route, []);
    }
    if (url.includes('/api/admin/orders/count') && method === 'GET') {
      return json(route, { success: true, count: 0 });
    }
    if (url.includes('/api/admin/contact/messages/count') && method === 'GET') {
      return json(route, { success: true, count: 0 });
    }
    if (url.includes('/api/admin/qa/questions/count') && method === 'GET') {
      return json(route, { success: true, count: 0 });
    }

    return json(route, {});
  });
}
