import { describe, expect, it } from 'vitest';
import { getApiBaseUrl, resolveMediaUrl } from '@/lib/mediaUrl';
import { isActiveFlag, isCategoryPublic } from '@/lib/categoryVisibility';

describe('lib/mediaUrl', () => {
  it('usa a origem atual como fallback para a api', () => {
    expect(getApiBaseUrl()).toBe(window.location.origin);
  });

  it('retorna string vazia quando a media nao existe', () => {
    expect(resolveMediaUrl('')).toBe('');
    expect(resolveMediaUrl(null)).toBe('');
  });

  it('mantem urls data e blob sem alteracao', () => {
    expect(resolveMediaUrl('data:image/png;base64,abc')).toBe('data:image/png;base64,abc');
    expect(resolveMediaUrl('blob:http://localhost:3000/123')).toBe('blob:http://localhost:3000/123');
  });

  it('resolve urls absolutas e relativas', () => {
    expect(resolveMediaUrl('http://localhost:5000/uploads/produto.webp')).toBe(
      `${window.location.origin}/uploads/produto.webp`
    );
    expect(resolveMediaUrl('/uploads/banner.webp')).toBe(
      `${window.location.origin}/uploads/banner.webp`
    );
    expect(resolveMediaUrl('uploads/banner.webp')).toBe(
      `${window.location.origin}/uploads/banner.webp`
    );
  });

  it('preserva url invalida absoluta sem quebrar', () => {
    expect(resolveMediaUrl('https://cdn.exemplo.com/arquivo.webp')).toBe(
      'https://cdn.exemplo.com/arquivo.webp'
    );
  });
});

describe('lib/categoryVisibility', () => {
  it('considera vazio e nulo como ativo por padrao', () => {
    expect(isActiveFlag(undefined)).toBe(true);
    expect(isActiveFlag(null)).toBe(true);
    expect(isActiveFlag('')).toBe(true);
  });

  it('interpreta booleanos e numeros corretamente', () => {
    expect(isActiveFlag(true)).toBe(true);
    expect(isActiveFlag(false)).toBe(false);
    expect(isActiveFlag(1)).toBe(true);
    expect(isActiveFlag(0)).toBe(false);
    expect(isActiveFlag(7)).toBe(true);
  });

  it('interpreta strings conhecidas de liga e desliga', () => {
    expect(isActiveFlag('true')).toBe(true);
    expect(isActiveFlag('TRUE')).toBe(true);
    expect(isActiveFlag('yes')).toBe(true);
    expect(isActiveFlag('on')).toBe(true);
    expect(isActiveFlag('false')).toBe(false);
    expect(isActiveFlag('0')).toBe(false);
    expect(isActiveFlag('no')).toBe(false);
    expect(isActiveFlag('off')).toBe(false);
  });

  it('faz fallback para coerencia booleana em valores desconhecidos', () => {
    expect(isActiveFlag('qualquer')).toBe(true);
    expect(isCategoryPublic({ is_active: '1' })).toBe(true);
    expect(isCategoryPublic({ is_active: 'false' })).toBe(false);
  });
});
