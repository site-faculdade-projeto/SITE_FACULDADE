﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { axiosMock } = vi.hoisted(() => ({
  axiosMock: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    defaults: { headers: { common: {} }, withCredentials: false },
    interceptors: {
      request: {
        use: vi.fn(() => 1),
        eject: vi.fn()
      },
      response: {
        use: vi.fn(() => 1),
        eject: vi.fn()
      }
    }
  }
}));

vi.mock('axios', () => ({ default: axiosMock }));

import { AuthProvider, useAuth } from '@/context/AuthContext';

const AuthProbe = () => {
  const { loginUser, user } = useAuth();

  return (
    <div>
      <button
        onClick={async () => {
          await loginUser('user@email.com', 'senha123');
        }}
      >
        Login Usuario
      </button>
      <span data-testid="user-email">{user?.email || ''}</span>
    </div>
  );
};

describe('AuthContext integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    sessionStorage.clear();
    axiosMock.defaults.headers.common = {};

    axiosMock.get.mockImplementation((url) => {
      if (url === '/api/auth/csrf') {
        return Promise.resolve({ data: { csrfToken: 'csrf-token-test' } });
      }
      if (url === '/api/user/me') {
        return Promise.resolve({ data: { success: false } });
      }
      if (url === '/api/auth/admin/verify') {
        return Promise.resolve({ data: { success: false } });
      }
      return Promise.resolve({ data: {} });
    });
  });

  it('executa login de usuario e persiste token + usuario', async () => {
    axiosMock.post.mockResolvedValueOnce({
      data: {
        success: true,
        token: 'jwt-token-123',
        user: { id: 10, email: 'user@email.com' }
      }
    });

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Login Usuario' }));

    await waitFor(() => {
      expect(localStorage.getItem('Bela AmoriToken')).toBe('jwt-token-123');
      expect(localStorage.getItem('Bela AmoriUser')).toContain('user@email.com');
      expect(screen.getByTestId('user-email')).toHaveTextContent('user@email.com');
    });

    expect(axiosMock.defaults.headers.common.Authorization).toBe('Bearer jwt-token-123');
    expect(axiosMock.post).toHaveBeenCalledWith('/api/auth/login', {
      email: 'user@email.com',
      password: 'senha123'
    });
  });

  it('retorna erro de login com captcha quando API falha', async () => {
    axiosMock.post.mockRejectedValueOnce({
      response: {
        data: {
          message: 'Tentativas excedidas',
          requiresCaptcha: true,
          captchaId: 'cap-1',
          captchaQuestion: '2 + 2 = ?'
        }
      }
    });

    const ProbeError = () => {
      const { loginUser } = useAuth();
      const [result, setResult] = React.useState(null);
      return (
        <div>
          <button
            onClick={async () => {
              setResult(await loginUser('bad@email.com', 'errada'));
            }}
          >
            Login Falha
          </button>
          <pre data-testid="result">{JSON.stringify(result)}</pre>
        </div>
      );
    };

    render(
      <AuthProvider>
        <ProbeError />
      </AuthProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Login Falha' }));

    await waitFor(() => {
      const output = screen.getByTestId('result').textContent || '';
      expect(output).toContain('"success":false');
      expect(output).toContain('"requiresCaptcha":true');
      expect(output).toContain('"captchaId":"cap-1"');
    });
  });
});
