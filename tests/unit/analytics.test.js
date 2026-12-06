import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getAnalyticsSessionId, trackEvent } from '@/lib/analytics';

describe('lib/analytics', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
    window.sessionStorage.clear();
    window.history.replaceState({}, '', '/pagina-teste');
  });

  it('gera e reutiliza o id de sessao de analytics', () => {
    const first = getAnalyticsSessionId();
    const second = getAnalyticsSessionId();

    expect(first).toBeTruthy();
    expect(second).toBe(first);
    expect(window.sessionStorage.getItem('BelaAmoriAnalyticsSessionId')).toBe(first);
  });

  it('nao envia requisicao quando o nome do evento e vazio', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({})
    });

    await trackEvent('   ');

    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('envia evento com token e csrf ja armazenados', async () => {
    window.localStorage.setItem('Bela AmoriToken', 'token-admin');
    window.sessionStorage.setItem('Bela AmoriCsrfToken', 'csrf-pronto');

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({})
    });

    await trackEvent('produto_visualizado', { sku: 'ABC123' });

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/analytics/events',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        keepalive: true,
        headers: expect.objectContaining({
          'Content-Type': 'application/json',
          'X-CSRF-Token': 'csrf-pronto',
          'X-Session-Id': expect.any(String),
          Authorization: 'Bearer token-admin'
        })
      })
    );

    const [, request] = fetchSpy.mock.calls[0];
    expect(JSON.parse(request.body)).toEqual({
      event_name: 'produto_visualizado',
      page: '/pagina-teste',
      session_id: window.sessionStorage.getItem('BelaAmoriAnalyticsSessionId'),
      metadata: { sku: 'ABC123' }
    });
  });

  it('busca csrf antes de enviar evento quando necessario', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ csrfToken: 'csrf-novo' })
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({})
      });

    await trackEvent('checkout_iniciado', { total: 10 });

    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(fetchSpy).toHaveBeenNthCalledWith(
      1,
      '/api/auth/csrf',
      expect.objectContaining({
        method: 'GET',
        credentials: 'include'
      })
    );
    expect(fetchSpy).toHaveBeenNthCalledWith(
      2,
      '/api/analytics/events',
      expect.objectContaining({
        headers: expect.objectContaining({
          'X-CSRF-Token': 'csrf-novo'
        })
      })
    );
    expect(window.sessionStorage.getItem('Bela AmoriCsrfToken')).toBe('csrf-novo');
  });

  it('continua enviando o evento mesmo se nao conseguir obter csrf', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
      .mockRejectedValueOnce(new Error('csrf offline'))
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({})
      });

    await trackEvent('banner_click');

    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(fetchSpy).toHaveBeenNthCalledWith(
      2,
      '/api/analytics/events',
      expect.objectContaining({
        headers: expect.not.objectContaining({
          'X-CSRF-Token': expect.anything()
        })
      })
    );
  });

  it('silencia erro de envio do evento', async () => {
    window.sessionStorage.setItem('Bela AmoriCsrfToken', 'csrf-pronto');

    const debugSpy = vi.spyOn(console, 'debug').mockImplementation(() => {});
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('falha-post'));

    await expect(trackEvent('produto_compartilhado')).resolves.toBeUndefined();

    expect(debugSpy).toHaveBeenCalled();
  });
});
