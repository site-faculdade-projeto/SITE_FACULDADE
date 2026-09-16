﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { formatCurrency } from '@/lib/utils';
import { resolveMediaUrl } from '@/lib/mediaUrl';
import { getCartItemProductImage } from '@/lib/cartItem';
import { matchesSearchText } from '@/lib/searchText';
import BackToTop from '@/components/BackToTop';
import axios from 'axios';
import { trackEvent } from '@/lib/analytics';
import { 
  Truck, 
  MapPin, 
  CreditCard, 
  Package, 
  CheckCircle2, 
  AlertCircle,
  ChevronLeft,
  Box,
  ShieldCheck,
  Copy,
  Lock,
  User,
  Clock,
  Wallet,
  Home
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { initMercadoPago, Payment } from '@mercadopago/sdk-react';

const normalizeDocument = (value) => String(value || '').replace(/\D/g, '');

const isValidCpf = (value) => {
  const cpf = normalizeDocument(value);
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
  let sum = 0;
  for (let i = 0; i < 9; i += 1) sum += Number(cpf[i]) * (10 - i);
  let check = (sum * 10) % 11;
  if (check === 10) check = 0;
  if (check !== Number(cpf[9])) return false;
  sum = 0;
  for (let i = 0; i < 10; i += 1) sum += Number(cpf[i]) * (11 - i);
  check = (sum * 10) % 11;
  if (check === 10) check = 0;
  return check === Number(cpf[10]);
};

const isValidCnpj = (value) => {
  const cnpj = normalizeDocument(value);
  if (cnpj.length !== 14 || /^(\d)\1{13}$/.test(cnpj)) return false;
  const calculateCheckDigit = (base) => {
    const factors = base.length === 12
      ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
      : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const total = base.split('').reduce((acc, digit, index) => acc + Number(digit) * factors[index], 0);
    const remainder = total % 11;
    return remainder < 2 ? 0 : 11 - remainder;
  };
  const base = cnpj.slice(0, 12);
  const firstDigit = calculateCheckDigit(base);
  const secondDigit = calculateCheckDigit(`${base}${firstDigit}`);
  return `${firstDigit}${secondDigit}` === cnpj.slice(12);
};

const isValidBrazilianDocument = (value) => {
  const digits = normalizeDocument(value);
  if (digits.length === 11) return isValidCpf(digits);
  if (digits.length === 14) return isValidCnpj(digits);
  return false;
};

const SimpleHeader = () => {
  const { settings } = useData();
  const navigate = useNavigate();
  const resolveImageUrl = resolveMediaUrl;
  
  return (
    <header className="bg-white border-b border-gray-100 py-2 sticky top-0 z-50">
      <div className="container mx-auto px-4 flex items-center justify-between relative">
        <div className="flex items-center gap-2">
          <button onClick={() => navigate('/')} className="hover:scale-105 transition-transform">
            {resolveImageUrl(settings?.headerLogo) ? (
              <img
                src={resolveImageUrl(settings?.headerLogo)}
                alt={settings?.siteName || 'Artesão Conectado'}
                className="h-16 md:h-20 w-auto object-contain"
                draggable={false}
                onDragStart={(e) => e.preventDefault()}
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            ) : null}
          </button>
        </div>
        <div className="absolute right-4 top-1/2 -translate-y-1/2 hidden sm:flex items-center gap-2 text-green-600 bg-green-50 px-4 py-2 rounded-full border border-green-100 shadow-sm">
           <Lock className="w-4 h-4" />
           <span className="text-sm font-black">SITE SEGURO</span>
         </div>
      </div>
    </header>
  );
};

const Checkout = () => {
  const navigate = useNavigate();
  const { cartItems, cartItemsCount, clearCart } = useCart();
  const { user, logoutUser } = useAuth();
  const { toast } = useToast();
  const { settings } = useData();

  const [step, setStep] = useState(1); // 1: Shipping, 2: Payment
  const [cep, setCep] = useState('');
  const [loadingShipping, setLoadingShipping] = useState(false);
  const [shippingOptions, setShippingOptions] = useState([]);
  const [shippingToken, setShippingToken] = useState(null);
  const [selectedShipping, setSelectedShipping] = useState(null);
  const [address, setAddress] = useState(null);
  const [addressForm, setAddressForm] = useState({
    number: '',
    complement: '',
    recipient: ''
  });
  const [cepLoading, setCepLoading] = useState(false);
  const [cepError, setCepError] = useState('');
  const lastCepLookup = useRef('');
  const [isMercadoPagoReady, setIsMercadoPagoReady] = useState(false);
  const [paymentResult, setPaymentResult] = useState(null);
  const [timeLeft, setTimeLeft] = useState(null);
  const [couponCode, setCouponCode] = useState('');
  const [discount, setDiscount] = useState(0);
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [isValidatingCoupon, setIsValidatingCoupon] = useState(false);
  const [walletBalance, setWalletBalance] = useState(0);
  const [useCashback, setUseCashback] = useState(false);

  useEffect(() => {
    if (user) {
      axios.get(`/api/wallet?user_id=${user.id}`)
        .then(res => {
          if (res.data.success) {
            setWalletBalance(Number(res.data.wallet.balance_available));
          }
        })
        .catch(err => console.error('Error fetching wallet:', err));
    }
  }, [user]);

  // Calculate subtotal
  const subtotal = cartItems.reduce((sum, item) => {
    const currentPrice = item.promotionalPrice || item.price;
    return sum + currentPrice * item.quantity;
  }, 0);
  const addressLine2 = address
    ? [address.neighborhood, address.city, address.state].filter(Boolean).join(' - ')
    : '';

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;

    setIsValidatingCoupon(true);
    setDiscount(0);
    setAppliedCoupon(null);

    try {
      const response = await axios.post('/api/coupons/validate', {
        code: couponCode,
        cartTotal: subtotal,
        userId: user?.id,
        cartItems: cartItems.map(item => ({ id: item.id, quantity: item.quantity, price: item.promotionalPrice || item.price }))
      });

      if (response.data.valid) {
        setDiscount(response.data.coupon.discount);
        setAppliedCoupon(response.data.coupon);
        toast({
          title: "Cupom Aplicado!",
          description: `Desconto de ${formatCurrency(response.data.coupon.discount)} aplicado com sucesso.`,
          className: "bg-green-500 text-white"
        });
      }
    } catch (error) {
      console.error("Erro ao validar cupom:", error);
      const msg = error.response?.data?.message || "Erro ao validar cupom.";
      toast({
        title: "Cupom Inválido",
        description: msg,
        variant: "destructive"
      });
    } finally {
      setIsValidatingCoupon(false);
    }
  };
  useEffect(() => {
    const initializePayment = async () => {
      let publicKey = import.meta.env.VITE_MP_PUBLIC_KEY;
      
      try {
        const response = await axios.get('/api/settings/public');
        if (response.data && response.data.mp_public_key) {
          publicKey = response.data.mp_public_key;
        }
      } catch (error) {
        console.error("Erro ao buscar chave pública do Mercado Pago", error);
      }

      if (publicKey && publicKey !== 'TEST-00000000-0000-0000-0000-000000000000') {
          if (!publicKey.startsWith('TEST-') && !publicKey.startsWith('APP_USR-')) {
             console.error("Formato de chave pública inválido:", publicKey);
          }
          
          try {
            initMercadoPago(publicKey, { locale: 'pt-BR' });
            setIsMercadoPagoReady(true);
          } catch (err) {
            console.error("Falha ao inicializar Mercado Pago SDK:", err);
            toast({
              title: "Erro de Pagamento",
              description: "Não foi possível carregar o sistema de pagamento.",
              variant: "destructive"
            });
          }
      } else {
          console.warn("Mercado Pago Public Key não encontrada. Configure no Painel Admin.");
          toast({
            title: "Erro de Configuração",
            description: "Pagamento indisponível no momento. Contate o suporte.",
            variant: "destructive"
          });
      }
    };

    initializePayment();
  }, [toast]);

  // Calculate subtotal
  // Removed duplicate definition
  
  const shippingCost = selectedShipping ? selectedShipping.price : 0;
  const applicableTotal = Math.max(0, subtotal + shippingCost - discount);
  const cashbackDiscount = useCashback ? Math.min(walletBalance, applicableTotal) : 0;
  const total = applicableTotal - cashbackDiscount;

  useEffect(() => {
    if (cartItems.length === 0 && !paymentResult) {
      navigate('/');
      toast({
        title: "Carrinho vazio",
        description: "Adicione itens ao carrinho antes de finalizar a compra.",
        variant: "destructive"
      });
    }
  }, [cartItems, navigate, toast, paymentResult]);

  // Timer for Pix Expiration
  useEffect(() => {
    if (paymentResult && paymentResult.date_of_expiration) {
      const expirationDate = new Date(paymentResult.date_of_expiration).getTime();
      
      const interval = setInterval(() => {
        const now = new Date().getTime();
        const distance = expirationDate - now;
        
        if (distance < 0) {
          clearInterval(interval);
          setTimeLeft("EXPIRADO");
        } else {
          const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
          const seconds = Math.floor((distance % (1000 * 60)) / 1000);
          setTimeLeft(`${minutes}m ${seconds}s`);
        }
      }, 1000);
      
      return () => clearInterval(interval);
    }
  }, [paymentResult]);

  const initialization = {
    amount: total > 0 ? total : 1, // Garante valor positivo
    payer: {
      email: user?.email || '',
      firstName: user?.name ? user.name.split(' ')[0] : '',
      lastName: user?.surname || (user?.name && user.name.split(' ').length > 1 ? user.name.split(' ').slice(1).join(' ') : ''),
      identification: user?.cpf ? {
        type: 'CPF',
        number: user.cpf.replace(/\D/g, '')
      } : undefined,
      address: user?.address || address ? {
        zip_code: (cep || user?.address?.zipCode || '').replace(/\D/g, ''),
        street_name: address?.street || user?.address?.street || '',
        street_number: address?.number || user?.address?.number || '',
        neighborhood: address?.neighborhood || user?.address?.neighborhood || '',
        city: address?.city || user?.address?.city || '',
        federal_unit: address?.state || user?.address?.state || '',
      } : undefined
    },
  };

  const customization = {
    paymentMethods: {
      ticket: "all",
      bankTransfer: "all",
      creditCard: "all",
      debitCard: "all",
      mercadoPago: "all",
    },
  };

  const onSubmit = async ({ selectedPaymentMethod, formData }) => {
    // Garantir que dados do pagador estejam completos
    const payload = {
      ...formData,
      transaction_amount: total,
      subtotal: subtotal,
      cashback_used: cashbackDiscount
    };
    
    if (user?.email && (!payload.payer || !payload.payer.email)) {
        payload.payer = { ...payload.payer, email: user.email };
    }
    
    if (user?.name) {
        if (!payload.payer) payload.payer = {};
        payload.payer.first_name = payload.payer.first_name || user.name.split(' ')[0];
        payload.payer.last_name = payload.payer.last_name || user.surname || (user.name.split(' ').length > 1 ? user.name.split(' ').slice(1).join(' ') : '');
    } else {
        if (!payload.payer) payload.payer = {};
        payload.payer.first_name = payload.payer.first_name || '';
        payload.payer.last_name = payload.payer.last_name || '';
    }

    if (!payload.payer) payload.payer = {};
    const selectedMethodId = typeof selectedPaymentMethod === 'string'
      ? selectedPaymentMethod
      : selectedPaymentMethod?.id || selectedPaymentMethod?.payment_method_id;
    const isPixPayment = selectedMethodId === 'pix' || formData?.payment_method_id === 'pix';
    const rawDocument = payload.payer?.identification?.number || user?.cpf || '';
    const normalizedDocument = normalizeDocument(rawDocument);
    if (normalizedDocument && isValidBrazilianDocument(normalizedDocument)) {
      payload.payer.identification = {
        type: normalizedDocument.length === 14 ? 'CNPJ' : 'CPF',
        number: normalizedDocument
      };
    } else {
      delete payload.payer.identification;
    }
    if (isPixPayment && !payload.payer.identification?.number) {
      const message = "Para pagar com Pix, informe um CPF ou CNPJ válido.";
      toast({
        title: "Documento inválido",
        description: message,
        variant: "destructive"
      });
      return Promise.reject({ message });
    }

    // Add extra data for order creation
    if (user?.id) {
        payload.userId = user.id;
    }

    if (appliedCoupon) {
      payload.coupon_id = appliedCoupon.id;
      payload.discount = discount;
      payload.coupon_code = appliedCoupon.code;
    }
    
    payload.items = cartItems.map(item => ({
        id: item.id,
        title: item.name,
        quantity: item.quantity,
        unit_price: item.promotionalPrice || item.price,
        image: getCartItemProductImage(item),
        selected_color_id: item.selectedColor?.id,
        selected_color_name: item.selectedColor?.name
    }));

    payload.shipping = {
        cost: selectedShipping ? selectedShipping.price : 0,
        method: selectedShipping ? selectedShipping.name : '',
        option_id: selectedShipping ? selectedShipping.id : null,
        token: shippingToken
    };

    return new Promise((resolve, reject) => {
      const csrfToken = sessionStorage.getItem('Artesão ConectadoCsrfToken');
      const userToken = localStorage.getItem('Artesão ConectadoToken');
      const apiBase = getApiBaseUrl();
      fetch(`${apiBase}/api/payment/process`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(csrfToken ? { "X-CSRF-Token": csrfToken } : {}),
          ...(userToken ? { Authorization: `Bearer ${userToken}` } : {})
        },
        credentials: "include",
        body: JSON.stringify(payload),
      })
        .then((response) => response.json())
        .then((response) => {
          const successStatuses = ['approved', 'pending', 'in_process'];
          if (successStatuses.includes(response.status)) {
             resolve();
             setPaymentResult(response); // Define o resultado primeiro para bloquear o redirect
             trackEvent('checkout_completed', {
               payment_id: response.id || null,
               status: response.status || null,
               payment_method_id: response.payment_method_id || null,
               transaction_amount: Number(total || 0),
               items_count: cartItems.reduce((acc, item) => acc + Number(item.quantity || 0), 0)
             });
             clearCart(); // Depois limpa o carrinho
             toast({
                title: "Pedido realizado com sucesso! 🎉",
                description: `ID do pagamento: ${response.id || 'Processado'}.`,
             });
             window.scrollTo({ top: 0, behavior: 'smooth' });
          } else {
             const highRiskMessage = response.status_detail === 'rejected_high_risk'
               ? "Pagamento recusado pelo antifraude do provedor. Confira CPF/nome/e-mail do pagador e tente novamente."
               : null;
             const backendErrorMessage = typeof response.error === 'string' ? response.error : null;
             const genericBackendMessage = response.message === 'Erro ao processar pagamento' ? null : response.message;
             const errorMsg = highRiskMessage || genericBackendMessage || backendErrorMessage || response.message || "Erro ao processar pagamento";
             const errorObj = { 
                 message: errorMsg, 
                 error: response.error || response 
             };
             reject(errorObj);
             toast({
                title: "Erro no pagamento",
                description: errorMsg,
                variant: "destructive"
             });
          }
        })
        .catch((error) => {
          console.error(error);
          reject({ message: "Erro de comunicação", error: error.message || error });
          toast({
            title: "Erro de comunicação",
            description: "Ocorreu um erro ao conectar com o servidor.",
            variant: "destructive"
          });
        });
    });
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copiado!",
      description: "Código Pix copiado para a área de transferência.",
    });
  };

  const onError = async (error) => {
    console.log('Erro no Brick:', error);
  };

  const onReady = async () => {
    // Brick carregado
  };

  const handleCepChange = (e) => {
    let value = e.target.value.replace(/\D/g, '');
    if (value.length > 8) value = value.slice(0, 8);
    
    if (value.length > 5) {
      value = value.replace(/^(\d{5})(\d)/, '$1-$2');
    }
    
    setCep(value);
    const cleanCep = value.replace(/\D/g, '');
    if (!user?.address) {
      if (cleanCep.length === 8) {
        fetchCepInfo(cleanCep);
      } else {
        setAddress(null);
        setCepError('');
        lastCepLookup.current = '';
      }
    }
  };
  const fetchCepInfo = async (cleanCep) => {
    if (lastCepLookup.current === cleanCep) return;
    lastCepLookup.current = cleanCep;
    setCepLoading(true);
    setCepError('');
    try {
      const response = await fetch(`https://viacep.com.br/ws/${cleanCep}/json/`);
      if (!response.ok) {
        throw new Error('CEP fetch failed');
      }
      const data = await response.json();
      if (!data?.erro) {
        setAddress({
          zipCode: cleanCep,
          street: data.logradouro || '',
          neighborhood: data.bairro || '',
          city: data.localidade || '',
          state: data.uf || ''
        });
        if (cartItems.length > 0) {
          calculateShipping(cleanCep, false);
        }
      } else {
        setAddress(null);
        setCepError('CEP não encontrado.');
      }
    } catch (error) {
      setAddress(null);
      setCepError('Não foi possível buscar o CEP.');
    } finally {
      setCepLoading(false);
    }
  };

  const calculateShipping = async (cepValue, showToast = true) => {
    const cleanCep = cepValue.replace(/\D/g, '');
    if (cleanCep.length < 8) {
      if (showToast) {
        toast({
          title: "CEP inválido",
          description: "Por favor, digite um CEP válido com 8 dígitos.",
          variant: "destructive"
        });
      }
      return;
    }

    setLoadingShipping(true);
    setShippingOptions([]);
    setShippingToken(null);
    setSelectedShipping(null);

    try {
      const response = await axios.post('/api/shipping/calculate', {
        cep: cleanCep,
        items: cartItems
      });

      if (response.data.success) {
        setShippingOptions(response.data.data.options);
        setShippingToken(response.data.data.token);
        
        if (user?.address) {
            setAddress(user.address);
        }

        if (showToast) {
          toast({
            title: "Frete calculado!",
            description: "Escolha a melhor opção de envio para você.",
          });
        }
      }
    } catch (error) {
      console.error('Erro ao calcular frete:', error);
      if (showToast) {
        toast({
          title: "Erro no cálculo",
          description: "Não foi possível calcular o frete. Tente novamente.",
          variant: "destructive"
        });
      }
    } finally {
      setLoadingShipping(false);
    }
  };

  const handleCalculateShipping = async (e) => {
    e.preventDefault();
    calculateShipping(cep);
  };
  const handleSelectShipping = (option) => {
    const isPickup = matchesSearchText(option.name, 'retirada');
    if (!user?.address && !isPickup) {
      if (!addressForm.number.trim() || !addressForm.recipient.trim()) {
        toast({
          title: "Complete o endereço",
          description: "Informe número e destinatário para continuar.",
          variant: "destructive"
        });
        return;
      }
    }
    setSelectedShipping(option);
  };

  // Auto-calculate shipping if user has address
  useEffect(() => {
    if (user?.address?.zipCode) {
      const userCep = user.address.zipCode;
      // Format CEP for display (e.g., 12345-678)
      const formattedCep = userCep.replace(/\D/g, '').replace(/^(\d{5})(\d)/, '$1-$2');
      
      if (!cep) {
          setCep(formattedCep);
          calculateShipping(userCep, false);
      }
    } else if (!user?.address && cep.replace(/\D/g, '').length === 8) {
       fetchCepInfo(cep.replace(/\D/g, ''));
    }
  }, [user]);

  const getShippingIcon = (iconName) => {
    switch (iconName) {
      case 'truck-fast': return <Truck className="w-5 h-5 text-theme-primary" />;
      case 'box': return <Box className="w-5 h-5 text-blue-600" />;
      default: return <Truck className="w-5 h-5 text-gray-600" />;
    }
  };

  // Success View
  if (paymentResult) {
    const isPix = paymentResult.payment_method_id === 'pix' || paymentResult.payment_type_id === 'bank_transfer';
    const qrCode = paymentResult.point_of_interaction?.transaction_data?.qr_code;
    const qrCodeBase64 = paymentResult.point_of_interaction?.transaction_data?.qr_code_base64;

    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <SimpleHeader />
        <main className="flex-1 container mx-auto px-4 py-8 flex items-center justify-center">
          <div className="bg-white p-8 rounded-2xl shadow-lg border border-gray-100 max-w-2xl w-full text-center space-y-6 animate-in fade-in zoom-in duration-300">
             <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto text-green-600 mb-4">
               <CheckCircle2 className="w-10 h-10" />
             </div>
             <h1 className="text-3xl font-black text-gray-800">Pedido Recebido!</h1>
             <p className="text-gray-500">Seu pedido <span className="font-mono font-bold">#{paymentResult.id}</span> foi gerado com sucesso.</p>

             {isPix && qrCode && (
               <div className="bg-gray-50 p-6 rounded-xl border border-gray-200 space-y-4 text-left">
                  <div className="text-center">
                    <h3 className="font-bold text-lg text-gray-800">Pagamento via Pix</h3>
                    <p className="text-sm text-gray-500">Escaneie o QR Code ou copie o código abaixo.</p>
                    {timeLeft && (
                      <div className="mt-2 inline-flex items-center gap-2 px-3 py-1 bg-red-50 text-red-600 rounded-full text-sm font-bold animate-pulse">
                        <Clock className="w-4 h-4" />
                        Expira em: {timeLeft}
                      </div>
                    )}
                  </div>
                  
                  {qrCodeBase64 && (
                    <div className="flex justify-center py-4 bg-white rounded-lg border border-gray-100 shadow-sm">
                      <img src={`data:image/jpeg;base64,${qrCodeBase64}`} alt="QR Code Pix" className="w-48 h-48 mix-blend-multiply" />
                    </div>
                  )}

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-500 uppercase">Pix Copia e Cola</label>
                    <div className="flex items-center gap-2 bg-white border border-gray-300 rounded-lg p-2 shadow-sm">
                        <input 
                        readOnly 
                        value={qrCode} 
                        className="flex-1 text-xs text-gray-600 bg-transparent outline-none font-mono truncate"
                        />
                        <Button size="icon" variant="ghost" onClick={() => copyToClipboard(qrCode)} title="Copiar">
                        <Copy className="w-4 h-4 text-theme-primary" />
                        </Button>
                    </div>
                  </div>
                  
                  <Button onClick={() => copyToClipboard(qrCode)} className="w-full bg-theme-primary hover:bg-theme-primary/90 text-white font-bold h-12">
                    Copiar Código Pix
                  </Button>
               </div>
             )}

             <div className="pt-6 flex flex-col sm:flex-row gap-4 justify-center border-t border-gray-100 mt-6">
               <Button variant="outline" onClick={() => navigate('/')} className="h-12 px-6">
                 Voltar para a Loja
               </Button>
               <Button onClick={() => navigate('/minha-conta')} className="bg-gray-900 text-white hover:bg-gray-800 h-12 px-6">
                 Acompanhar Pedido
               </Button>
             </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <SimpleHeader />
      
      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center gap-2 mb-8">
            <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
              <ChevronLeft className="w-4 h-4 mr-1" /> Voltar
            </Button>
            <h1 className="text-2xl font-black text-gray-800">Finalizar Compra</h1>
          </div>

          <div className="grid lg:grid-cols-12 gap-8">
            {/* Left Column: Steps */}
            <div className="lg:col-span-7 space-y-4">
              
              {/* Step 1: Identification */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="p-6 border-b border-gray-50 bg-gray-50/50 flex justify-between items-center">
                    <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold transition-colors ${user ? 'bg-green-100 text-green-700' : 'bg-theme-primary text-white'}`}>
                            {user ? <CheckCircle2 className="w-5 h-5" /> : '1'}
                        </div>
                        <h2 className="text-lg font-bold text-gray-800">Identificação</h2>
                    </div>
                    {user && (
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                             <User className="w-4 h-4" />
                             <span className="font-medium truncate max-w-[150px]">{user.email}</span>
                        </div>
                    )}
                </div>
                
                {!user && (
                    <div className="p-6">
                        <div className="text-center space-y-4 py-4">
                            <div className="w-16 h-16 bg-theme-primary/10 rounded-full flex items-center justify-center mx-auto text-theme-primary">
                                <User className="w-8 h-8" />
                            </div>
                            <h3 className="text-lg font-bold text-gray-800">Identifique-se para continuar</h3>
                            <p className="text-gray-500 max-w-sm mx-auto">Faça login para usar seus endereços salvos e finalizar sua compra mais rápido.</p>
                            <Button onClick={() => navigate('/login?redirect=/checkout')} className="bg-theme-primary hover:bg-theme-primary/90 w-full max-w-xs h-12 text-lg font-bold">
                                Fazer Login ou Cadastrar
                            </Button>
                        </div>
                    </div>
                )}
              </div>

              {/* Step 2: Shipping */}
              <div className={`bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden transition-all ${!user ? 'opacity-50 pointer-events-none' : ''}`}>
                <div className="p-6 border-b border-gray-50 bg-gray-50/50">
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold transition-colors ${selectedShipping ? 'bg-green-100 text-green-700' : (user ? 'bg-theme-primary text-white' : 'bg-gray-200 text-gray-500')}`}>
                       {selectedShipping ? <CheckCircle2 className="w-5 h-5" /> : '2'}
                    </div>
                    <h2 className="text-lg font-bold text-gray-800">Entrega</h2>
                  </div>
                </div>

                <div className="p-6">
                  {selectedShipping ? (
                      <div className="space-y-4">
                        {!matchesSearchText(selectedShipping.name, 'retirada') && (
                          <div className="text-gray-600 text-sm space-y-1">
                             {user?.address || address?.street ? (
                               <>
                                 <p className="font-medium text-gray-900 text-base">
                                   {address?.street || 'Endereço de entrega'}, {address?.number || addressForm.number || ''}
                                 </p>
                                 <p>
                                   {address?.neighborhood || ''} - {address?.city || ''} - {address?.state || ''}
                                 </p>
                                 <p>{cep || address?.zipCode || ''}</p>
                                 {(address?.complement || addressForm.complement) && <p>{address?.complement || addressForm.complement}</p>}
                                 {(address?.recipient || addressForm.recipient) && <p>Destinatário {address?.recipient || addressForm.recipient}</p>}
                               </>
                             ) : (
                               <>
                                 <p className="font-medium text-gray-900 text-base">CEP {cep}</p>
                                 <p>Número {addressForm.number || '-'}</p>
                                 {addressForm.complement && <p>{addressForm.complement}</p>}
                                 <p>Destinatário {addressForm.recipient || '-'}</p>
                               </>
                             )}
                          </div>
                        )}

                        <div className="flex items-end justify-between border-t border-gray-100 pt-4">
                           <div>
                              {matchesSearchText(selectedShipping.name, 'retirada') ? (
                                <p className="text-sm font-bold text-gray-900">
                                  {selectedShipping.name}
                                </p>
                              ) : (
                                <p className="text-sm text-gray-600">
                                   Entrega até <span className="font-bold text-gray-900">
                                     {(() => {
                                       const addBusinessDays = (startDate, days) => {
                                         let count = 0;
                                         const currentDate = new Date(startDate);
                                         while (count < days) {
                                           currentDate.setDate(currentDate.getDate() + 1);
                                           // 0 = Sunday, 6 = Saturday
                                           if (currentDate.getDay() !== 0 && currentDate.getDay() !== 6) {
                                             count++;
                                           }
                                         }
                                         return currentDate;
                                       };

                                       const deliveryDate = addBusinessDays(new Date(), selectedShipping.days || 5);
                                       return deliveryDate.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'short' });
                                     })()}
                                   </span>
                                 </p>
                              )}
                           </div>
                           <p className="font-bold text-xl text-gray-900">{formatCurrency(selectedShipping.price)}</p>
                        </div>

                        <Button 
                           variant="outline" 
                           className="w-full border-blue-200 text-blue-600 hover:bg-blue-50 mt-2"
                           onClick={() => setSelectedShipping(null)}
                        >
                           Alterar opções de entrega
                        </Button>
                      </div>
                  ) : (
                      <div className="space-y-6">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                            Informe seu CEP para calcular o frete
                            </label>
                            <form onSubmit={handleCalculateShipping} className="flex gap-3 max-w-md">
                            <div className="relative flex-1">
                                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                                <input
                                type="text"
                                value={cep}
                                onChange={handleCepChange}
                                placeholder="00000-000"
                                maxLength={9}
                                className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-theme-primary outline-none transition-all"
                                />
                            </div>
                            <Button 
                                type="submit" 
                                disabled={loadingShipping || cep.replace(/\D/g, '').length < 8}
                                className="bg-theme-primary hover:bg-theme-primary/90 text-white font-bold px-6 rounded-xl"
                            >
                                {loadingShipping ? 'Calculando...' : 'Calcular'}
                            </Button>
                            </form>
                        </div>

                        {!user?.address && (
                          <div className="space-y-3">
                            {cepLoading && (
                              <p className="text-sm text-gray-500">Buscando endereço...</p>
                            )}
                            {!cepLoading && cepError && (
                              <p className="text-sm text-red-500">{cepError}</p>
                            )}
                            {!cepLoading && !cepError && address?.street && (
                              <div className="flex items-start gap-3 border border-gray-100 rounded-xl p-4 bg-gray-50/50">
                                <div className="w-9 h-9 rounded-full bg-theme-primary/10 text-theme-primary flex items-center justify-center">
                                  <Home className="w-4 h-4" />
                                </div>
                                <div className="text-gray-700 text-sm">
                                  <p className="font-medium text-gray-900 text-base">{address.street}</p>
                                  {addressLine2 && <p>{addressLine2}</p>}
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {!user?.address && shippingOptions.length > 0 && (
                          <div className="space-y-4">
                            <div className="flex items-center gap-2 text-gray-700 font-semibold">
                              <MapPin className="w-4 h-4 text-theme-primary" />
                              <span>Complete seu endereço para entrega</span>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Número</label>
                                <input
                                  type="text"
                                  value={addressForm.number}
                                  onChange={(e) => setAddressForm((prev) => ({ ...prev, number: e.target.value }))}
                                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-theme-primary outline-none transition-all"
                                />
                              </div>
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Complemento e referência</label>
                                <input
                                  type="text"
                                  value={addressForm.complement}
                                  onChange={(e) => setAddressForm((prev) => ({ ...prev, complement: e.target.value }))}
                                  placeholder="Opcional"
                                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-theme-primary outline-none transition-all"
                                />
                              </div>
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-2">Destinatário</label>
                              <input
                                type="text"
                                value={addressForm.recipient}
                                onChange={(e) => setAddressForm((prev) => ({ ...prev, recipient: e.target.value }))}
                                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-theme-primary outline-none transition-all"
                              />
                            </div>
                          </div>
                        )}

                        {/* Shipping Options */}
                        <AnimatePresence>
                            {shippingOptions.length > 0 && (
                            <motion.div 
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                className="space-y-3 pt-4"
                            >
                                <h3 className="font-semibold text-gray-700 mb-3">Opções de envio:</h3>
                                {shippingOptions.map((option) => (
                                <div 
                                    key={option.id}
                                    onClick={() => handleSelectShipping(option)}
                                    className={`
                                    relative flex items-center justify-between p-4 rounded-xl border-2 cursor-pointer transition-all
                                    ${selectedShipping?.id === option.id 
                                        ? 'border-theme-primary bg-theme-primary/5' 
                                        : 'border-gray-100 hover:border-theme-primary/30 bg-white'
                                    }
                                    `}
                                >
                                    <div className="flex items-center gap-4">
                                    <div className={`
                                        w-10 h-10 rounded-full flex items-center justify-center
                                        ${selectedShipping?.id === option.id ? 'bg-theme-primary/20 text-theme-primary' : 'bg-gray-100 text-gray-500'}
                                    `}>
                                        {getShippingIcon(option.company?.picture ? 'truck-fast' : 'box')}
                                    </div>
                                    <div>
                                        <p className="font-bold text-gray-800">{option.name}</p>
                                        <p className="text-sm text-gray-500">
                                        {matchesSearchText(option.name, 'retirada') 
                                          ? 'Retirada imediata'
                                          : (option.days 
                                              ? `Chega em até ${option.days} dias úteis`
                                              : 'Entrega padrão')
                                        }
                                        </p>
                                    </div>
                                    </div>
                                    <div className="text-right">
                                    <p className={`font-bold text-lg ${selectedShipping?.id === option.id ? 'text-theme-primary' : 'text-gray-700'}`}>
                                        {formatCurrency(option.price)}
                                    </p>
                                    {selectedShipping?.id === option.id && (
                                        <div className="absolute top-1/2 right-4 -translate-y-1/2 opacity-0">
                                        <CheckCircle2 className="w-6 h-6 text-theme-primary" />
                                        </div>
                                    )}
                                    </div>
                                </div>
                                ))}
                            </motion.div>
                            )}
                        </AnimatePresence>
                      </div>
                  )}
                </div>
              </div>

              {/* Step 3: Payment */}
              <div className={`bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden transition-all ${!selectedShipping ? 'opacity-50 pointer-events-none' : ''}`}>
                  <div className="p-6 border-b border-gray-50 bg-gray-50/50">
                    <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 bg-theme-primary/10 rounded-full flex items-center justify-center text-theme-primary font-bold ${!selectedShipping ? 'bg-gray-200 text-gray-500' : 'bg-theme-primary text-white'}`}>
                        3
                        </div>
                        <h2 className="text-lg font-bold text-gray-800">Pagamento</h2>
                    </div>
                  </div>
                  
                  <div className="p-6">
                    {selectedShipping ? (
                         <div className="w-full">
                         {isMercadoPagoReady ? (
                           <Payment
                           key={`${user?.email || 'guest'}-${(cep || user?.address?.zipCode || '').replace(/\D/g, '')}`}
                           initialization={initialization}
                           customization={customization}
                           onSubmit={onSubmit}
                           onReady={onReady}
                           onError={onError}
                         />
                         ) : (
                           <div className="text-center py-8 text-gray-500 bg-gray-50 rounded-lg border border-dashed">
                             <p>Carregando sistema de pagamento...</p>
                             <p className="text-xs mt-2 text-red-400">Se demorar, verifique a conexão ou as configurações.</p>
                           </div>
                         )}
                       </div>
                    ) : (
                        <p className="text-gray-400 text-center py-4">Selecione o frete acima para liberar o pagamento.</p>
                    )}
                  </div>
              </div>

            </div>

            {/* Right Column: Order Summary */}
            <div className="lg:col-span-5">
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 sticky top-24">
                <div className="flex justify-between items-start mb-6">
                  <h3 className="text-lg font-black text-gray-800 flex items-center gap-2">
                    <Package className="w-5 h-5 text-theme-primary" />
                    Resumo do Pedido
                  </h3>
                  <button 
                    onClick={() => navigate('/', { state: { openCart: true } })} 
                    className="text-xs text-blue-600 hover:text-blue-800 underline font-medium transition-colors"
                  >
                    Voltar para o carrinho
                  </button>
                </div>
                
                <div className="space-y-4 mb-6 max-h-[400px] overflow-y-auto custom-scrollbar pr-2">
                  {cartItems.map((item) => (
                    <div key={item.cartItemId || item.id} className="flex gap-4 py-3 border-b border-gray-50 last:border-0 items-center">
                      <div className="w-20 h-20 bg-gray-50 rounded-xl flex items-center justify-center p-2 shrink-0 border border-gray-100 shadow-sm">
                        <img 
                          src={getCartItemProductImage(item)} 
                          alt={item.name} 
                          className="w-full h-full object-contain mix-blend-multiply"
                          draggable={false}
                          onDragStart={(e) => e.preventDefault()}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-gray-800 line-clamp-2 leading-tight">{item.name}</p>
                        {item.selectedColor?.name && (
                          <p className="text-xs text-gray-500 mt-1">Cor: {item.selectedColor.name}</p>
                        )}
                        <p className="text-xs text-gray-500 mt-1">Qtd: {item.quantity}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-bold text-theme-primary">
                          {formatCurrency((item.promotionalPrice || item.price) * item.quantity)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mb-6">
                  {user && walletBalance > 0 && (
                    <div className="bg-theme-primary/5 p-4 rounded-xl border border-theme-primary/20 mb-4">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 bg-theme-primary/10 rounded-full flex items-center justify-center shrink-0">
                          <Wallet className="w-5 h-5 text-theme-primary" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-theme-primary">Cashback disponível</p>
                          <p className="text-lg font-bold text-theme-primary">{formatCurrency(walletBalance)}</p>
                        </div>
                      </div>
                      
                      <label className="flex items-center gap-3 p-3 bg-white rounded-lg border border-theme-primary/20 cursor-pointer hover:bg-theme-primary/5 transition-colors">
                        <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${useCashback ? 'bg-theme-primary border-theme-primary' : 'border-gray-300 bg-white'}`}>
                          {useCashback && <CheckCircle2 className="w-3.5 h-3.5 text-white" />}
                        </div>
                        <input 
                          type="checkbox" 
                          className="hidden"
                          checked={useCashback}
                          onChange={(e) => setUseCashback(e.target.checked)}
                        />
                        <span className="text-sm font-medium text-gray-700">Usar saldo para abater do valor</span>
                      </label>
                    </div>
                  )}

                  <div className="flex gap-2">
                    <input 
                      type="text" 
                      placeholder="Código" 
                      className="flex-1 border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-theme-primary"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleApplyCoupon()}
                    />
                    <Button 
                      variant="outline" 
                      className="text-blue-600 border-blue-600 hover:bg-blue-50"
                      onClick={handleApplyCoupon}
                      disabled={isValidatingCoupon}
                    >
                      {isValidatingCoupon ? 'Validando...' : 'Adicionar'}
                    </Button>
                  </div>
                </div>

                <div className="space-y-3 border-t border-gray-100 pt-4 bg-gray-50/50 p-4 rounded-xl">
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>Subtotal</span>
                    <span className="font-semibold">{formatCurrency(subtotal)}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-sm text-green-600">
                      <span>Descontos</span>
                      <span className="font-semibold">- {formatCurrency(discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>Frete</span>
                    {selectedShipping ? (
                      <span className="font-semibold text-gray-800">{formatCurrency(selectedShipping.price)}</span>
                    ) : (
                      <span className="text-xs text-gray-400 italic">Calculando...</span>
                    )}
                  </div>
                  <div className="flex justify-between items-center pt-2 border-t border-gray-200 mt-2">
                    <span className="font-bold text-gray-800">Total</span>
                    <span className="text-2xl font-black text-theme-primary">{formatCurrency(total)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
      
      {/* Simplified Footer */}
      <footer className="bg-white border-t border-gray-100 py-8 mt-auto">
         <div className="container mx-auto px-4 text-center">
            <p className="text-sm text-gray-400">© {new Date().getFullYear()} {settings?.siteName || 'Artesão Conectado'}. Todos os direitos reservados.</p>
         </div>
      </footer>
      <BackToTop />
    </div>
  );
};

export default Checkout;
