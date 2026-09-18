import React, { useMemo, useState } from 'react';
import { Instagram, MessageCircle, Store } from 'lucide-react';
import { resolveMediaUrl } from '@/lib/mediaUrl';
import ArtisanImageLightbox from '@/components/ArtisanImageLightbox';

const linkButtonClass = 'inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-white transition-colors';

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
            <p className="text-xs text-gray-500 dark:text-gray-400">Vitrine do artesão</p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {product?.whatsapp_url ? (
            <a
              href={product.whatsapp_url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(event) => event.stopPropagation()}
              className={`${linkButtonClass} bg-green-500 hover:bg-green-600`}
            >
              <MessageCircle className="h-4 w-4" />
              WhatsApp
            </a>
          ) : null}
          {product?.instagram_url ? (
            <a
              href={product.instagram_url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(event) => event.stopPropagation()}
              className={`${linkButtonClass} bg-pink-500 hover:bg-pink-600`}
            >
              <Instagram className="h-4 w-4" />
              Instagram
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
