import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

const socialButtonClass = 'inline-flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-900';

const InstagramBrandIcon = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 64 64" aria-hidden="true" className={className}>
    <defs>
      <linearGradient id="instagramLightboxButtonGradient" x1="12%" y1="100%" x2="88%" y2="0%">
        <stop offset="0%" stopColor="#f58529" />
        <stop offset="35%" stopColor="#feda77" />
        <stop offset="55%" stopColor="#dd2a7b" />
        <stop offset="78%" stopColor="#8134af" />
        <stop offset="100%" stopColor="#515bd4" />
      </linearGradient>
    </defs>
    <circle cx="32" cy="32" r="32" fill="url(#instagramLightboxButtonGradient)" />
    <rect x="17" y="17" width="30" height="30" rx="9" fill="none" stroke="white" strokeWidth="4.5" />
    <circle cx="32" cy="32" r="8" fill="none" stroke="white" strokeWidth="4.5" />
    <circle cx="42.5" cy="21.5" r="3.2" fill="white" />
  </svg>
);

const WhatsAppBrandIcon = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 448 512" aria-hidden="true" className={className} fill="currentColor">
    <path d="M380.9 97.1C339 55.1 283.2 32 223.9 32c-122.4 0-222 99.6-222 222 0 39.1 10.2 77.3 29.6 111L0 480l117.7-30.9c32.4 17.7 68.9 27 106.1 27h.1c122.3 0 224.1-99.6 224.1-222 0-59.3-25.2-115-67.1-157zm-157 341.6c-33.2 0-65.7-8.9-94-25.7l-6.7-4-69.8 18.3L72 359.2l-4.4-7c-18.5-29.4-28.2-63.3-28.2-98.2 0-101.7 82.8-184.5 184.6-184.5 49.3 0 95.6 19.2 130.4 54.1 34.8 34.9 56.2 81.2 56.1 130.5 0 101.8-84.9 184.6-186.6 184.6zm101.2-138.2c-5.5-2.8-32.8-16.2-37.9-18-5.1-1.9-8.8-2.8-12.5 2.8-3.7 5.6-14.3 18-17.6 21.8-3.2 3.7-6.5 4.2-12 1.4-32.6-16.3-54-29.1-75.5-66-5.7-9.8 5.7-9.1 16.3-30.3 1.8-3.7 .9-6.9-.5-9.7-1.4-2.8-12.5-30.1-17.1-41.2-4.5-10.8-9.1-9.3-12.5-9.5-3.2-.2-6.9-.2-10.6-.2-3.7 0-9.7 1.4-14.8 6.9-5.1 5.6-19.4 19-19.4 46.3 0 27.3 19.9 53.7 22.6 57.4 2.8 3.7 39.1 59.7 94.8 83.8 35.2 15.2 49 16.5 66.6 13.9 10.7-1.6 32.8-13.4 37.4-26.4 4.6-13 4.6-24.1 3.2-26.4-1.3-2.5-5-3.9-10.5-6.6z" />
  </svg>
);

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
                    className={`${socialButtonClass} ${link.variant === 'instagram'
                      ? 'bg-[linear-gradient(135deg,#f58529_0%,#dd2a7b_52%,#8134af_78%,#515bd4_100%)] hover:brightness-110 focus-visible:ring-[#dd2a7b]'
                      : 'bg-[#25D366] hover:bg-[#1fba57] focus-visible:ring-[#25D366]'
                    }`}
                  >
                    {link.variant === 'instagram'
                      ? <InstagramBrandIcon className="h-5 w-5 shrink-0" />
                      : <WhatsAppBrandIcon className="h-5 w-5 shrink-0" />}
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
