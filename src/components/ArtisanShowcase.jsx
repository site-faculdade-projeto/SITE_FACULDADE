import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import { Instagram, MessageCircle, Expand } from 'lucide-react';
import ArtisanImageLightbox from '@/components/ArtisanImageLightbox';

const ArtisanShowcase = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lightboxImage, setLightboxImage] = useState(null);

  useEffect(() => {
    const fetchArtisanProducts = async () => {
      try {
        const response = await axios.get(`${import.meta.env.VITE_API_URL || ''}/api/public/artisan/products`);
        if (response.data.success) {
          setProducts(response.data.products);
        }
      } catch (error) {
        console.error('Erro ao buscar produtos de artesãos:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchArtisanProducts();
  }, []);

  if (loading || products.length === 0) return null;

  return (
    <>
      <div className="max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-8 py-12 border-t border-gray-100 dark:border-gray-800">
        <div className="mb-8">
          <h2 className="text-3xl font-black text-gray-900 dark:text-white uppercase tracking-tight">Vitrine de Artesãos</h2>
          <p className="text-gray-500 dark:text-gray-400 mt-2">Conheça o trabalho de nossos artesãos parceiros</p>
        </div>
      
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {products.map((product) => (
            <motion.div
              key={product.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white dark:bg-gray-900 rounded-2xl overflow-hidden shadow-sm border border-gray-100 dark:border-gray-800 group"
            >
              <div className="relative flex min-h-[22rem] items-center justify-center overflow-hidden bg-gray-100 px-4 py-4 dark:bg-gray-800">
                <img
                  src={import.meta.env.VITE_API_URL + product.image}
                  alt={product.name}
                  className="max-h-[20rem] w-full object-contain transition-transform duration-500 group-hover:scale-[1.02]"
                  draggable={false}
                  onDragStart={(e) => e.preventDefault()}
                />
                <button
                  type="button"
                  onClick={() => setLightboxImage({ src: import.meta.env.VITE_API_URL + product.image, alt: product.name })}
                  className="absolute bottom-3 right-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white transition-colors hover:bg-black/75"
                  aria-label={`Ampliar imagem de ${product.name}`}
                >
                  <Expand className="h-4 w-4" />
                </button>
              </div>
            
              <div className="p-5">
                <h3 className="font-bold text-lg text-gray-900 dark:text-white mb-2">{product.name}</h3>
                {product.description && (
                  <p className="text-gray-600 dark:text-gray-400 text-sm line-clamp-2 mb-4">
                    {product.description}
                  </p>
                )}
              
                <div className="flex items-center gap-3 mb-4 pt-4 border-t border-gray-100 dark:border-gray-800">
                  <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl bg-gray-100 p-1 dark:bg-gray-800 flex-shrink-0">
                    {product.profile_image ? (
                      <img src={import.meta.env.VITE_API_URL + product.profile_image} alt={product.artisan_name} className="h-full w-full object-contain" draggable={false} onDragStart={(e) => e.preventDefault()} />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xl font-bold text-gray-400 bg-gray-200 dark:bg-gray-700 rounded-lg">
                        {String(product.artisan_name || '?').charAt(0)}
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{product.artisan_name || 'Artesão'}</p>
                  </div>
                </div>
              
                <div className="flex gap-2">
                  {product.whatsapp_url && (
                    <a
                      href={product.whatsapp_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 flex items-center justify-center gap-2 bg-green-500 hover:bg-green-600 text-white py-2 rounded-lg text-sm font-medium transition-colors"
                    >
                      <MessageCircle size={16} />
                      WhatsApp
                    </a>
                  )}
                  {product.instagram_url && (
                    <a
                      href={product.instagram_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 flex items-center justify-center gap-2 bg-pink-500 hover:bg-pink-600 text-white py-2 rounded-lg text-sm font-medium transition-colors"
                    >
                      <Instagram size={16} />
                      Instagram
                    </a>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      <ArtisanImageLightbox
        imageSrc={lightboxImage?.src || ''}
        imageAlt={lightboxImage?.alt || ''}
        onClose={() => setLightboxImage(null)}
      />
    </>
  );
};

export default ArtisanShowcase;
