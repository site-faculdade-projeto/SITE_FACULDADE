﻿﻿﻿﻿﻿﻿import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { axiosMock, toastSpy } = vi.hoisted(() => ({
  axiosMock: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn()
  },
  toastSpy: vi.fn()
}));

vi.mock('axios', () => ({ default: axiosMock }));
vi.mock('@/components/ui/use-toast', () => ({
  useToast: () => ({ toast: toastSpy })
}));

import { DataProvider, useData } from '@/context/DataContext';

const DataProbe = () => {
  const { banners, updateSettings } = useData();
  return (
    <div>
      <span data-testid="banners-count">{banners.length}</span>
      <button onClick={() => updateSettings({ siteName: 'Novo Nome' })}>
        Salvar Settings
      </button>
    </div>
  );
};

describe('DataContext integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    sessionStorage.clear();

    axiosMock.get.mockImplementation((url) => {
      if (url.includes('/api/banners')) {
        return Promise.reject(new Error('backend offline'));
      }
      if (url.includes(':3001/banners')) {
        return Promise.resolve({ data: [{ id: '1', title: 'Banner local' }] });
      }
      if (url === '/api/settings/public') {
        return Promise.resolve({ data: { siteName: 'Bela Amori' } });
      }
      if (url === '/api/products') {
        return Promise.resolve({ data: [] });
      }
      if (url === '/api/cashback-rules') {
        return Promise.resolve({ data: [] });
      }
      if (url === '/api/products/categories/all') {
        return Promise.resolve({ data: [] });
      }
      return Promise.resolve({ data: [] });
    });
  });

  it('nao usa fallback local de banners quando flag nao esta habilitada', async () => {
    render(
      <DataProvider>
        <DataProbe />
      </DataProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('banners-count')).toHaveTextContent('0');
    });

    expect(axiosMock.get).toHaveBeenCalledWith(expect.stringContaining('/api/banners'));
    expect(axiosMock.get).not.toHaveBeenCalledWith(expect.stringContaining(':3001/banners'));
  });

  it('mostra erro especifico de sessao expirada ao salvar settings sem autorizacao', async () => {
    axiosMock.put.mockRejectedValueOnce({ response: { status: 401 } });

    render(
      <DataProvider>
        <DataProbe />
      </DataProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Salvar Settings' }));

    await waitFor(() => {
      expect(toastSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Erro ao salvar',
          description: 'Sua sessão de administrador expirou. Entre novamente.',
          variant: 'destructive'
        })
      );
    });
  });
});
