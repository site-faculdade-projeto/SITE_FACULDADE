const escapeHtml = (value) => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

export const renderLegalContentWithPlaceholders = (content, replacements = {}) => {
  const safeSiteName = escapeHtml(replacements.siteName || 'Bela Amori');
  const safeContactEmail = escapeHtml(replacements.contactEmail || 'contato@belaamori.com.br');

  return String(content || '')
    .replace(/Bela Amori/g, safeSiteName)
    .replace(/contato@belaamori\.com\.br/gi, safeContactEmail);
};
