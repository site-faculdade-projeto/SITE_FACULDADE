import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ProductDetail from '@/components/ProductDetail';
import Cart from '@/components/Cart';
import { Toaster } from '@/components/ui/toaster';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { useCart } from '@/context/CartContext';
import { trackEvent } from '@/lib/analytics';

const ProductPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, logoutUser } = useAuth();
  const { products } = useData();
  const { 
    cartItems, 
    cartItemsCount, 
    isCartOpen, 
    setIsCartOpen, 
    addToCart, 
    updateCartQuantity, 
    removeFromCart, 
    clearCart 
  } = useCart();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {

    const fetchProduct = async () => {
      try {
        setLoading(true);
        const response = await axios.get(`/api/products/${id}`);
        setProduct(response.data);
      } catch (error) {
        console.error('Erro ao buscar produto:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
    window.scrollTo(0, 0);
  }, [id]);

  useEffect(() => {
    if (!product?.id) return;
    trackEvent('product_view', {
      product_id: product.id,
      category: product.category || null,
      price: Number(product.promotionalPrice || product.price || 0)
    });
  }, [product?.id]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-theme-primary"></div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
        <h1 className="text-2xl font-bold text-gray-800 mb-4">Produto não encontrado</h1>
        <button 
          onClick={() => navigate('/')}
          className="bg-theme-primary hover:bg-theme-primary/90 text-white px-6 py-2 rounded-lg font-bold"
        >
          Voltar para Início
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Header 
        cartItemsCount={cartItemsCount}
        onCartClick={() => setIsCartOpen(true)}
        onAuthClick={() => navigate('/login')}
        user={user}
        onLogout={logoutUser}
        onSelectCategory={() => navigate('/')}
        activateLogoEffectWhenOpaque
      />
      
      <main className="overflow-x-hidden pt-0 pb-0">
        <ProductDetail 
          product={product} 
          onClose={() => navigate('/')}
          onAddToCart={addToCart}
          onSelectCategory={(category) => navigate('/', { state: { selectCategory: category } })}
          isCartOpen={isCartOpen}
        />
      </main>

      <Footer />
      
      <Cart 
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cartItems}
        onUpdateQuantity={updateCartQuantity}
        onRemoveItem={removeFromCart}
        onClearCart={clearCart}
      />
      
      <Toaster />
    </div>
  );
};

export default ProductPage;
