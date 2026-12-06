import { describe, expect, it } from 'vitest';
import { cn, formatCurrency } from '@/lib/utils';

describe('lib/utils', () => {
  describe('formatCurrency', () => {
    it('formata valor positivo em BRL', () => {
      const result = formatCurrency(1234.56);
      expect(result).toBe('R$ 1.234,56');
    });

    it('formata zero corretamente', () => {
      const result = formatCurrency(0);
      expect(result).toBe('R$ 0,00');
    });

    it('formata valor negativo', () => {
      const result = formatCurrency(-42.3);
      expect(result).toBe('-R$ 42,30');
    });
  });

  describe('cn', () => {
    it('combina classes e resolve conflitos do Tailwind', () => {
      const result = cn('px-2 py-2', 'px-4', false && 'hidden');
      expect(result).toBe('py-2 px-4');
    });

    it('ignora valores falsy', () => {
      const result = cn('text-sm', undefined, null, '', 0 && 'hidden');
      expect(result).toBe('text-sm');
    });
  });
});
