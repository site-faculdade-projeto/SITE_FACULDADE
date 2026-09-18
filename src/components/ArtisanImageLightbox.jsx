import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Instagram, MessageCircle, X } from 'lucide-react';

const actionButtonClass = 'inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-white transition-colors';

const ArtisanImageLightbox = ({
  imageSrc,
  imageAlt,
  title = '',
  description = '',
  links = [],
  onClose
}) => {
  useEffect(() => {
    if (!imageSrc) {
      document.body.style.overflow = '';
      return undefined;
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [imageSrc, onClose]);

  if (!imageSrc) return null;

  const visibleLinks = Array.isArray(links) ? links.filter((link) => link?.href && link?.label) : [];

  const lightboxContent = (
    <div
      className="fixed inset-0 z-[220] flex items-center justify-center bg-black/85 p-4 md:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Visualização ampliada da imagem"
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute right-4 top-4 z-[221] inline-flex h-11 w-11 items-center justify-center rounded-full bg-black/45 text-white transition-colors hover:bg-black/65 md:right-6 md:top-6"
        aria-label="Fechar imagem ampliada"
      >
        <X className="h-5 w-5" />
      </button>

      <div
        className="flex max-h-[calc(100vh-2rem)] w-full max-w-6xl flex-col overflow-auto rounded-2xl bg-white p-4 text-gray-900 shadow-2xl dark:bg-gray-900 dark:text-white md:max-h-[calc(100vh-3rem)] md:flex-row md:items-stretch"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex min-h-[22rem] flex-1 items-center justify-center rounded-xl bg-gray-100 p-4 dark:bg-gray-800">
          <img
            src={imageSrc}
            alt={imageAlt || 'Imagem ampliada'}
            className="max-h-[74vh] w-auto max-w-full rounded-xl object-contain"
            draggable={false}
            onDragStart={(event) => event.preventDefault()}
          />
        </div>

        {(title || description || visibleLinks.length > 0) ? (
          <div className="w-full shrink-0 border-t border-gray-200 p-5 dark:border-gray-800 md:max-w-md md:border-l md:border-t-0">
            {title ? (
              <h2 className="text-2xl font-black leading-tight text-gray-900 dark:text-white">{title}</h2>
            ) : null}

            {description ? (
              <p className="mt-4 whitespace-pre-line text-sm leading-6 text-gray-600 dark:text-gray-300">{description}</p>
            ) : null}

            {visibleLinks.length > 0 ? (
              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {visibleLinks.map((link) => (
                  <a
                    key={`${link.label}-${link.href}`}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${actionButtonClass} ${link.variant === 'instagram' ? 'bg-pink-500 hover:bg-pink-600' : 'bg-green-500 hover:bg-green-600'}`}
                  >
                    {link.variant === 'instagram' ? <Instagram className="h-4 w-4" /> : <MessageCircle className="h-4 w-4" />}
                    {link.label}
                  </a>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );

  if (typeof document === 'undefined') return null;

  return createPortal(lightboxContent, document.body);
};

export default ArtisanImageLightbox;
