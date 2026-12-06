import React from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { toast, useToast } from '@/components/ui/use-toast';

const ToastProbe = () => {
  const { toasts } = useToast();
  return (
    <div>
      <span data-testid="count">{toasts.length}</span>
      <span data-testid="title">{toasts[0]?.title || ''}</span>
    </div>
  );
};

describe('toast store', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('mantem apenas um toast ativo (TOAST_LIMIT=1)', async () => {
    render(<ToastProbe />);

    toast({ title: 'Primeiro', duration: Infinity });
    toast({ title: 'Segundo', duration: Infinity });

    await waitFor(() => {
      expect(screen.getByTestId('count')).toHaveTextContent('1');
      expect(screen.getByTestId('title')).toHaveTextContent('Segundo');
    });
  });

  it('remove toast automaticamente apos duracao', async () => {
    render(<ToastProbe />);

    toast({ title: 'Expira', duration: 20 });
    expect(screen.getByTestId('count')).toHaveTextContent('1');

    await waitFor(() => {
      expect(screen.getByTestId('count')).toHaveTextContent('0');
    });
  });

  it('permite atualizar e dispensar manualmente o toast', async () => {
    render(<ToastProbe />);

    const created = toast({ title: 'Inicial', duration: Infinity });
    created.update({ title: 'Atualizado' });

    await waitFor(() => {
      expect(screen.getByTestId('title')).toHaveTextContent('Atualizado');
    });

    created.dismiss();

    await waitFor(() => {
      expect(screen.getByTestId('count')).toHaveTextContent('0');
    });
  });

});
