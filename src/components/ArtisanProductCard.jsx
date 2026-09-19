import React, { useMemo, useState } from 'react';
import { Store } from 'lucide-react';
import { resolveMediaUrl } from '@/lib/mediaUrl';
import ArtisanImageLightbox from '@/components/ArtisanImageLightbox';

const socialButtonClass = 'inline-flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-900';

const InstagramBrandIcon = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 64 64" aria-hidden="true" className={className}>
    <defs>
      <linearGradient id="instagramButtonGradient" x1="12%" y1="100%" x2="88%" y2="0%">
        <stop offset="0%" stopColor="#f58529" />
        <stop offset="35%" stopColor="#feda77" />
        <stop offset="55%" stopColor="#dd2a7b" />
        <stop offset="78%" stopColor="#8134af" />
        <stop offset="100%" stopColor="#515bd4" />
      </linearGradient>
    </defs>
    <circle cx="32" cy="32" r="32" fill="url(#instagramButtonGradient)" />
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

const ArtisanProductCard = ({ product, compact = false }) => {
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const imageUrl = resolveMediaUrl(product?.image || '');
  const profileImageUrl = resolveMediaUrl(product?.profile_image || '');
  const name = String(product?.name || 'Produto artesanal');
  const artisanName = String(product?.artisan_name || 'Artesão');
  const description = String(product?.description || '').trim();
  const productLinks = useMemo(
    () => ([
      product?.whatsapp_url ? { label: 'WhatsApp', href: product.whatsapp_url, variant: 'whatsapp' } : null,
      product?.instagram_url ? { label: 'Instagram', href: product.instagram_url, variant: 'instagram' } : null
    ].filter(Boolean)),
    [product?.instagram_url, product?.whatsapp_url]
  );

  const openLightbox = () => {
    if (!imageUrl) return;
    setIsLightboxOpen(true);
  };

  return (
    <>
    <div
      className={`flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition-shadow hover:shadow-md dark:border-gray-800 dark:bg-gray-900 ${compact ? 'p-3' : 'p-4'}`}
      onClick={openLightbox}
      onKeyDown={(event) => {
        if ((event.key === 'Enter' || event.key === ' ') && imageUrl) {
          event.preventDefault();
          openLightbox();
        }
      }}
      role="button"
      tabIndex={imageUrl ? 0 : -1}
      aria-label={`Abrir imagem ampliada de ${name}`}
    >
      <div className={`relative flex items-center justify-center overflow-hidden rounded-xl bg-gray-100 dark:bg-gray-800 ${compact ? 'min-h-[14rem]' : 'min-h-[18rem]'}`}>
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={name}
            className={`max-w-full object-contain ${compact ? 'max-h-[12.5rem] p-3' : 'max-h-[16rem] p-4'}`}
            loading="lazy"
            draggable={false}
            onDragStart={(event) => event.preventDefault()}
          />
        ) : (
          <Store className="h-12 w-12 text-gray-300" />
        )}
      </div>

      <div className="mt-4 flex flex-1 flex-col">
        <h3 className={`font-bold text-gray-900 dark:text-white ${compact ? 'text-base' : 'text-lg'}`}>{name}</h3>
        {description ? (
          <p className={`mt-2 text-gray-600 dark:text-gray-300 ${compact ? 'line-clamp-2 text-sm' : 'line-clamp-3 text-sm'}`}>{description}</p>
        ) : null}

        <div className="mt-4 flex items-center gap-3 rounded-xl bg-gray-50 p-3 dark:bg-gray-800/70">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white dark:bg-gray-900">
            {profileImageUrl ? (
              <img
                src={profileImageUrl}
                alt={artisanName}
                className="h-full w-full object-contain p-1"
                loading="lazy"
                draggable={false}
                onDragStart={(event) => event.preventDefault()}
              />
            ) : (
              <span className="text-sm font-bold text-gray-400">{artisanName.charAt(0) || '?'}</span>
            )}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-gray-900 dark:text-white">{artisanName}</p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {product?.whatsapp_url ? (
            <a
              href={product.whatsapp_url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(event) => event.stopPropagation()}
              className={`${socialButtonClass} bg-[#25D366] hover:bg-[#1fba57] focus-visible:ring-[#25D366]`}
              aria-label="WhatsApp"
              title="WhatsApp"
            >
              <WhatsAppBrandIcon className="h-5 w-5 shrink-0" />
              <span>WhatsApp</span>
            </a>
          ) : null}
          {product?.instagram_url ? (
            <a
              href={product.instagram_url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(event) => event.stopPropagation()}
              className={`${socialButtonClass} bg-[linear-gradient(135deg,#f58529_0%,#dd2a7b_52%,#8134af_78%,#515bd4_100%)] hover:brightness-110 focus-visible:ring-[#dd2a7b]`}
              aria-label="Instagram"
              title="Instagram"
            >
              <InstagramBrandIcon className="h-5 w-5 shrink-0" />
              <span>Instagram</span>
            </a>
          ) : null}
        </div>
      </div>
    </div>
    <ArtisanImageLightbox
      imageSrc={isLightboxOpen ? imageUrl : ''}
      imageAlt={name}
      title={name}
      description={description}
      links={productLinks}
      onClose={() => setIsLightboxOpen(false)}
    />
    </>
  );
};

export default ArtisanProductCard;
