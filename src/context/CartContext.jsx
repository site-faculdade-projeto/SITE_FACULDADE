import React, { createContext, useContext, useState, useEffect } from 'react';
import { trackEvent } from '@/lib/analytics';

const CartContext = createContext();

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);

  const getAvailableStock = (product) => {
    const colorStock = Number(product?.selectedColor?.stock);
    if (product?.selectedColor && Number.isFinite(colorStock) && colorStock >= 0) {
      return colorStock;
    }

    const productStock = Number(product?.stock);
    if (Number.isFinite(productStock) && productStock >= 0) {
      return productStock;
    }

    return Number.POSITIVE_INFINITY;
  };

  // Load from localStorage on mount
  useEffect(() => {
    const savedCart = localStorage.getItem('Artesão ConectadoCart');
    if (savedCart) {
      try {
        const parsed = JSON.parse(savedCart);
        if (Array.isArray(parsed)) {
          setCartItems(parsed);
        } else {
          setCartItems([]);
          localStorage.removeItem('Artesão ConectadoCart');
        }
      } catch (e) {
        console.error('Error parsing cart from localStorage', e);
        setCartItems([]);
        localStorage.removeItem('Artesão ConectadoCart');
      }
    }
  }, []);

  // Save to localStorage whenever cartItems changes
  useEffect(() => {
    localStorage.setItem('Artesão ConectadoCart', JSON.stringify(cartItems));
  }, [cartItems]);

  const addToCart = (product, quantity = 1) => {
    setCartItems(prevItems => {
      // Use cartItemId which includes selectedColor.id if present to distinguish color variations
      const cartItemId = product.selectedColor ? `${product.id}-${product.selectedColor.id}` : String(product.id);
      const availableStock = getAvailableStock(product);

      if (availableStock <= 0) {
        return prevItems;
      }
      
      const existingItem = prevItems.find(item => item.cartItemId === cartItemId);
      if (existingItem) {
        return prevItems.map(item =>
          item.cartItemId === cartItemId
            ? { ...item, ...product, cartItemId, quantity: Math.min(item.quantity + quantity, availableStock) }
            : item
        );
      }
      return [...prevItems, { ...product, cartItemId, quantity: Math.min(quantity, availableStock) }];
    });
    setIsCartOpen(true);
    trackEvent('add_to_cart', {
      product_id: product?.id || null,
      color_id: product?.selectedColor?.id || null,
      quantity,
      price: Number(product?.promotionalPrice || product?.price || 0)
    });
  };

  const updateCartQuantity = (cartItemId, quantity) => {
    if (quantity <= 0) {
      removeFromCart(cartItemId);
      return;
    }
    setCartItems(prevItems =>
      prevItems.map(item =>
        item.cartItemId === cartItemId
          ? { ...item, quantity: Math.min(quantity, getAvailableStock(item)) }
          : item
      )
    );
  };

  const removeFromCart = (cartItemId) => {
    setCartItems(prevItems => prevItems.filter(item => item.cartItemId !== cartItemId));
  };

  const clearCart = () => {
    setCartItems([]);
  };

  const cartItemsCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);

  return (
    <CartContext.Provider value={{
      cartItems,
      isCartOpen,
      setIsCartOpen,
      addToCart,
      updateCartQuantity,
      removeFromCart,
      clearCart,
      cartItemsCount
    }}>
      {children}
    </CartContext.Provider>
  );
};
