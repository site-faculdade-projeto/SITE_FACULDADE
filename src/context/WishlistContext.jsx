import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from './AuthContext';
import { useToast } from '@/components/ui/use-toast';

const WishlistContext = createContext();

export const useWishlist = () => useContext(WishlistContext);

export const WishlistProvider = ({ children }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [wishlistItems, setWishlistItems] = useState([]); // Array of Product IDs
  const [loading, setLoading] = useState(false);

  // Load wishlist on mount or user change
  useEffect(() => {
    const loadWishlist = async () => {
      if (user) {
        // Logged in: Fetch from API
        try {
          const token = localStorage.getItem('Artesão ConectadoToken');
          const config = token ? { headers: { Authorization: `Bearer ${token}` } } : {};
          
          const response = await axios.get('/api/wishlist', config);
          if (response.data.success) {
            setWishlistItems(response.data.items);
          }
        } catch (error) {
          // Suppress expected auth errors (401/403) as AuthContext handles logout
          if (error.response && (error.response.status === 401 || error.response.status === 403)) {
             // Optional: Debug log if needed
             // console.debug('Wishlist load skipped: Auth invalid');
          } else {
             console.error('Erro ao carregar wishlist:', error.response?.data || error.message);
          }
        }
      } else {
        // Guest: Fetch from localStorage
        const saved = localStorage.getItem('Artesão ConectadoWishlist');
        if (saved) {
          try {
            const parsed = JSON.parse(saved);
            if (Array.isArray(parsed)) {
              setWishlistItems(parsed);
            } else {
              setWishlistItems([]);
              localStorage.removeItem('Artesão ConectadoWishlist');
            }
          } catch (e) {
            console.error('Error parsing wishlist from localStorage', e);
            setWishlistItems([]);
            localStorage.removeItem('Artesão ConectadoWishlist');
          }
        } else {
            setWishlistItems([]);
        }
      }
    };

    loadWishlist();
  }, [user]);

  // Sync localStorage to state when user logs out
  useEffect(() => {
      if (!user) {
          localStorage.setItem('Artesão ConectadoWishlist', JSON.stringify(wishlistItems));
      }
  }, [wishlistItems, user]);

  const toggleWishlist = async (product) => {
    if (!product || !product.id) return;

    const productId = product.id;
    const isAdded = wishlistItems.includes(productId);
    
    // Optimistic UI Update
    let newItems;
    if (isAdded) {
      newItems = wishlistItems.filter(id => id !== productId);
    } else {
      newItems = [...wishlistItems, productId];
    }
    setWishlistItems(newItems);

    if (user) {
      // API Call
      try {
        await axios.post('/api/wishlist/toggle', { productId });
      } catch (error) {
        console.error('Erro ao sincronizar wishlist:', error);
        // Revert on error
        setWishlistItems(wishlistItems); 
        toast({
            title: "Erro",
            description: "Não foi possível atualizar seus favoritos.",
            variant: "destructive"
        });
      }
    } else {
      // Local Storage Update
      localStorage.setItem('Artesão ConectadoWishlist', JSON.stringify(newItems));
    }
  };

  const isInWishlist = (productId) => {
    return wishlistItems.includes(productId);
  };

  return (
    <WishlistContext.Provider value={{ wishlistItems, toggleWishlist, isInWishlist, loading }}>
      {children}
    </WishlistContext.Provider>
  );
};
