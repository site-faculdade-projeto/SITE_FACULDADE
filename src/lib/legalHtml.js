const escapeHtml = (value) => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

export const renderLegalContentWithPlaceholders = (content, replacements = {}) => {
  const safeSiteName = escapeHtml(replacements.siteName || 'Artesão Conectado');
  const safeContactEmail = escapeHtml(replacements.contactEmail || 'contato@ArtesaoConectado.com.br');

  return String(content || '')
    .replace(/Artesão Conectado/g, safeSiteName)
    .replace(/contato@ArtesaoConectado\.com\.br/gi, safeContactEmail);
};
