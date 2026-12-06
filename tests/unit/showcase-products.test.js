import { describe, expect, it } from 'vitest';
import { normalizeArtisanProductForShowcase } from '@/lib/showcaseProducts';

describe('lib/showcaseProducts', () => {
  it('normaliza o slug da categoria dos produtos de artesãos para a vitrine', () => {
    const normalized = normalizeArtisanProductForShowcase({
      id: 24,
      name: 'Vaso artesanal',
      category_id: 7,
      category_slug: 'ceramica'
    });

    expect(normalized.id).toBe('artisan-24');
    expect(normalized.artisanId).toBe('24');
    expect(normalized.category).toBe('ceramica');
    expect(normalized.categoryId).toBe('7');
    expect(normalized.categorySlug).toBe('ceramica');
    expect(normalized.isArtisanProduct).toBe(true);
  });
});
