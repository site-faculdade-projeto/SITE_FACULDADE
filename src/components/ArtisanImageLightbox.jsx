import React, { useEffect } from 'react';
import { X } from 'lucide-react';

const ArtisanImageLightbox = ({ imageSrc, imageAlt, onClose }) => {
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

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Visualização ampliada da imagem"
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute right-4 top-4 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
        aria-label="Fechar imagem ampliada"
      >
        <X className="h-5 w-5" />
      </button>

      <div
        className="flex max-h-[92vh] w-full max-w-6xl items-center justify-center rounded-2xl bg-white/5 p-4 backdrop-blur-sm"
        onClick={(event) => event.stopPropagation()}
      >
        <img
          src={imageSrc}
          alt={imageAlt || 'Imagem ampliada'}
          className="max-h-[86vh] w-auto max-w-full rounded-xl object-contain"
          draggable={false}
          onDragStart={(event) => event.preventDefault()}
        />
      </div>
    </div>
  );
};

export default ArtisanImageLightbox;
