import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Info, 
  Building2, 
  Store, 
  CheckCircle2, 
  UserCircle, 
  Package, 
  Tag, 
  CreditCard, 
  Truck, 
  RefreshCcw, 
  AlertTriangle, 
  ShieldCheck, 
  Lock, 
  FileEdit, 
  Gavel,
  ChevronRight
} from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import BackToTop from '@/components/BackToTop';
import { useCart } from '@/context/CartContext';
import Cart from '@/components/Cart';
import { useAuth } from '@/context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useData } from '@/context/DataContext';

const TermsPage = () => {
  const [activeSection, setActiveSection] = useState('apresentacao');
  const location = useLocation();
  const navigate = useNavigate();
  const heroRef = useRef(null);
  const { user, logoutUser } = useAuth();
  const { settings } = useData();
  const { 
    cartItems, 
    cartItemsCount, 
    isCartOpen, 
    setIsCartOpen, 
    updateCartQuantity, 
    removeFromCart, 
    clearCart 
  } = useCart();

  useEffect(() => {
    if (location.state?.section) {
      setActiveSection(location.state.section);
      const element = document.getElementById('terms-top');
      if (element) {
        // Ajuste para o scroll não ficar colado no topo devido ao header fixo
        const yOffset = -120; 
        const y = element.getBoundingClientRect().top + window.pageYOffset + yOffset;
        window.scrollTo({ top: y, behavior: 'smooth' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } else if (location.hash === '#terms-top') {
      const element = document.getElementById('terms-top');
      if (element) {
        // Ajuste para o scroll não ficar colado no topo devido ao header fixo
        const yOffset = -120; 
        const y = element.getBoundingClientRect().top + window.pageYOffset + yOffset;
        window.scrollTo({ top: y, behavior: 'smooth' });
      }
    } else if (heroRef.current) {
      heroRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [location]);

  const sections = [
    {
      id: 'apresentacao',
      title: 'Apresentação',
      icon: Info,
      content: (
        <div className="space-y-4">
          <p>A {settings?.siteName || 'Bela Amori'} existe para oferecer uma experiência de compra prática, segura e transparente.</p>
          <p>Aqui explicamos, de forma simples, como nosso site funciona, quais são seus direitos e responsabilidades e como cuidamos das suas informações.</p>
          <p className="font-semibold text-purple-600 italic">Ao navegar, se cadastrar ou comprar na {settings?.siteName || 'Bela Amori'}, você concorda com estes Termos de Serviço.</p>
          <p>Se ficar com qualquer dúvida, é só entrar em contato com a gente 😊</p>
        </div>
      )
    },
    {
      id: 'quem-somos',
      title: 'Quem somos',
      icon: Building2,
      content: (
        <div className="space-y-4">
          <p>A {settings?.siteName || 'Bela Amori'} é o nome fantasia da empresa:</p>
          <div className="bg-purple-50 p-6 rounded-2xl border border-purple-100">
            <p className="font-bold text-gray-800 text-lg">64.502.775 RICARDO GOMES DA SILVA</p>
            <p className="text-gray-600">CNPJ: 64.502.775/0001-48</p>
            <p className="text-gray-600">Sede: Jaú – SP</p>
            <p className="text-purple-600 font-medium mt-2">📧 E-mail de contato: {settings?.contactEmail || 'contato@Bela Amori.com.br'}</p>
          </div>
        </div>
      )
    },
    {
      id: 'funcionamento',
      title: 'Como o site funciona',
      icon: Store,
      content: (
        <div className="space-y-4">
          <p>A {settings?.siteName || 'Bela Amori'} atua como:</p>
          <ul className="list-disc list-inside space-y-2 text-gray-600 ml-4">
            <li>Loja com produtos próprios</li>
            <li>Marketplace, vendendo produtos de parceiros</li>
          </ul>
          <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 text-blue-800 text-sm italic">
            Isso significa que alguns produtos podem ser enviados diretamente por fornecedores parceiros (modelo conhecido como dropshipping).
          </div>
        </div>
      )
    },
    {
      id: 'cadastro',
      title: 'Cadastro do usuário',
      icon: UserCircle,
      content: (
        <div className="space-y-4">
          <p>Para comprar na {settings?.siteName || 'Bela Amori'}, é necessário criar uma conta. Ao se cadastrar, você concorda em:</p>
          <ul className="space-y-3">
            {[
              'Informar dados verdadeiros e atualizados',
              'Manter sua senha em sigilo',
              'Ser responsável por tudo que acontecer na sua conta'
            ].map((item, i) => (
              <li key={i} className="flex items-start gap-3 text-gray-600">
                <CheckCircle2 className="w-5 h-5 text-green-500 mt-0.5 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <p className="text-sm text-red-500 font-medium bg-red-50 p-3 rounded-lg">
            ⚠️ Se identificarmos uso indevido, informações falsas ou tentativa de fraude, a conta poderá ser suspensa ou cancelada.
          </p>
        </div>
      )
    },
    {
      id: 'produtos',
      title: 'Produtos e informações',
      icon: Package,
      content: (
        <div className="space-y-4">
          <ul className="space-y-3 text-gray-600">
            <li className="flex items-center gap-2">• As fotos dos produtos são ilustrativas</li>
            <li className="flex items-center gap-2">• Podem ocorrer pequenas variações de cor, tamanho ou acabamento</li>
            <li className="flex items-center gap-2">• A disponibilidade de estoque pode mudar sem aviso prévio</li>
          </ul>
          <p className="text-gray-700">A {settings?.siteName || 'Bela Amori'} pode limitar a quantidade de produtos por pedido, quando necessário.</p>
        </div>
      )
    },
    {
      id: 'precos',
      title: 'Preços e promoções',
      icon: Tag,
      content: (
        <div className="space-y-4">
          <ul className="space-y-3 text-gray-600">
            <li className="flex items-center gap-2">• Os preços já incluem os impostos aplicáveis</li>
            <li className="flex items-center gap-2">• Promoções podem ser alteradas ou encerradas a qualquer momento</li>
            <li className="flex items-center gap-2">• Pedidos já confirmados não sofrem alteração de valor</li>
          </ul>
        </div>
      )
    },
    {
      id: 'pagamento',
      title: 'Formas de pagamento',
      icon: CreditCard,
      content: (
        <div className="space-y-4">
          <p>Aceitamos:</p>
          <div className="flex flex-wrap gap-3">
            {['Pix', 'Cartão de crédito', 'Boleto bancário'].map((item, i) => (
              <span key={i} className="px-4 py-2 bg-purple-100 text-purple-700 rounded-full font-semibold">
                {item}
              </span>
            ))}
          </div>
          <p className="text-gray-600">Os pagamentos são processados por plataformas terceirizadas e seguras.</p>
          <p className="font-bold text-gray-800">A {settings?.siteName || 'Bela Amori'} não tem acesso aos dados completos do seu cartão ou conta bancária.</p>
        </div>
      )
    },
    {
      id: 'entrega',
      title: 'Entrega e prazos',
      icon: Truck,
      content: (
        <div className="space-y-4">
          <ul className="space-y-3 text-gray-600">
            <li className="flex items-center gap-2">• As entregas são feitas pelos Correios ou transportadoras</li>
            <li className="flex items-center gap-2">• O prazo informado é uma estimativa</li>
            <li className="flex items-center gap-2">• Podem ocorrer atrasos por fatores externos (logística, clima, greves, etc.)</li>
          </ul>
          <div className="bg-amber-50 p-4 rounded-xl border border-amber-100 text-amber-800 text-sm">
            Quando o atraso for responsabilidade da transportadora, a responsabilidade é dela.
          </div>
        </div>
      )
    },
    {
      id: 'trocas',
      title: 'Trocas e devoluções',
      icon: RefreshCcw,
      content: (
        <div className="space-y-4">
          <p className="font-semibold">Seguimos rigorosamente o Código de Defesa do Consumidor.</p>
          <p>Você pode desistir da compra em até <span className="text-purple-600 font-bold text-lg">7 dias corridos</span> após o recebimento do produto.</p>
          <p className="text-gray-600">As regras completas estão detalhadas na nossa Política de Trocas e Devoluções.</p>
        </div>
      )
    },
    {
      id: 'uso-indevido',
      title: 'Uso indevido do site',
      icon: AlertTriangle,
      content: (
        <div className="space-y-6">
          <div>
            <p className="font-bold text-red-600 mb-3">Não é permitido:</p>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {[
                'Usar o site para atividades ilegais',
                'Tentar fraudar pagamentos ou sistemas',
                'Copiar conteúdos sem autorização',
                'Prejudicar o funcionamento da plataforma'
              ].map((item, i) => (
                <li key={i} className="flex items-center gap-2 text-gray-600 bg-red-50/50 p-2 rounded-lg">
                  <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
                  <span className="text-sm">{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="font-bold text-gray-800 mb-3">Se isso acontecer, a {settings?.siteName || 'Bela Amori'} pode:</p>
            <ul className="list-disc list-inside space-y-1 text-gray-600 ml-4">
              <li>Cancelar pedidos</li>
              <li>Bloquear usuários</li>
              <li>Encerrar contas</li>
              <li>Tomar medidas legais, se necessário</li>
            </ul>
          </div>
        </div>
      )
    },
    {
      id: 'propriedade',
      title: 'Propriedade intelectual',
      icon: ShieldCheck,
      content: (
        <div className="space-y-4">
          <p>Tudo que está no site (marca, textos, imagens, vídeos e identidade visual) pertence à {settings?.siteName || 'Bela Amori'} ou aos seus parceiros.</p>
          <p className="font-bold text-red-600 bg-red-50 p-4 rounded-xl border border-red-100 inline-block">
            Não é permitido usar esse conteúdo sem autorização.
          </p>
        </div>
      )
    },
    {
      id: 'privacidade',
      title: 'Privacidade e dados',
      icon: Lock,
      content: (
        <div className="space-y-4">
          <p>Usamos cookies e tecnologias semelhantes para melhorar sua experiência. Seus dados podem ser usados para:</p>
          <ul className="space-y-2 text-gray-600">
            <li>• Processar pedidos</li>
            <li>• Entrar em contato com você</li>
            <li>• Enviar ofertas, novidades e comunicações</li>
          </ul>
          <p className="font-semibold text-purple-600">Tudo isso é feito conforme a Lei Geral de Proteção de Dados (LGPD).</p>
          <p className="text-sm italic">Para mais detalhes, consulte nossa Política de Privacidade.</p>
        </div>
      )
    },
    {
      id: 'alteracoes',
      title: 'Alterações nos termos',
      icon: FileEdit,
      content: (
        <div className="space-y-4">
          <p>Estes Termos podem ser atualizados a qualquer momento.</p>
          <p className="bg-purple-50 p-4 rounded-xl text-purple-800 font-medium">
            Sempre que isso acontecer, a nova versão será publicada no site.
          </p>
        </div>
      )
    },
    {
      id: 'lei',
      title: 'Lei aplicável e foro',
      icon: Gavel,
      content: (
        <div className="space-y-4">
          <p>Estes Termos seguem as leis brasileiras.</p>
          <p>Em caso de disputa, fica eleito o foro da comarca de <span className="font-bold text-purple-600">Jaú – SP</span>.</p>
        </div>
      )
    },
    {
      id: 'aceitacao',
      title: 'Aceitação dos termos',
      icon: CheckCircle2,
      content: (
        <div className="space-y-4">
          <p>Ao realizar as seguintes ações no site, você declara que leu, entendeu e concorda com estes Termos de Serviço:</p>
          <ul className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {['Acessar o site', 'Criar uma conta', 'Finalizar uma compra'].map((item, i) => (
              <li key={i} className="bg-gray-50 p-4 rounded-xl text-center font-medium text-gray-700 border border-gray-100">
                {item}
              </li>
            ))}
          </ul>
        </div>
      )
    }
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans">
      <Header 
        cartItemsCount={cartItemsCount}
        onCartClick={() => setIsCartOpen(true)}
        onAuthClick={() => navigate('/login')}
        user={user}
        onLogout={logoutUser}
        onSelectCategory={() => navigate('/')}
      />
      
      <main ref={heroRef} className="flex-grow pt-32 pb-20">
        <div className="max-w-7xl mx-auto px-4">
          {/* Header da Página */}
          <div id="terms-top" className="text-center mb-12">
            <motion.h1 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-4xl md:text-5xl font-black text-gray-900 mb-4"
            >
              Termos de <span className="text-purple-600">Serviço</span>
            </motion.h1>
            <p className="text-gray-500 font-medium">Última atualização: 01/01/2026</p>
          </div>

          <div className="flex flex-col lg:flex-row gap-8">
            {/* Sidebar de Navegação */}
            <aside className="lg:w-[350px] shrink-0">
              <div className="sticky top-32 space-y-2 bg-white p-4 rounded-3xl shadow-sm border border-gray-100">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest px-4 mb-4">Tópicos</p>
                <div className="max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
                  {sections.map((section) => {
                    const Icon = section.icon;
                    return (
                      <button
                        key={section.id}
                        onClick={() => {
                          if (section.id === 'trocas') {
                            navigate('/central-de-ajuda', { state: { category: 'returns' } });
                          } else {
                            setActiveSection(section.id);
                          }
                        }}
                        className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-all duration-300 group ${
                          activeSection === section.id 
                            ? 'bg-purple-600 text-white shadow-lg shadow-purple-200 translate-x-2' 
                            : 'text-gray-600 hover:bg-purple-50 hover:text-purple-600'
                        }`}
                      >
                        <Icon className={`w-5 h-5 shrink-0 ${
                          activeSection === section.id ? 'text-white' : 'text-gray-400 group-hover:text-purple-500'
                        }`} />
                        <span className="font-bold text-sm text-left">{section.title}</span>
                        <ChevronRight className={`w-4 h-4 ml-auto transition-transform ${
                          activeSection === section.id ? 'opacity-100 rotate-0' : 'opacity-0 -rotate-90'
                        }`} />
                      </button>
                    );
                  })}
                </div>
              </div>
            </aside>

            {/* Conteúdo Principal */}
            <div className="flex-1">
              <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-8 md:p-12 min-h-[500px]">
                <AnimatePresence mode="wait">
                  {sections.map((section) => (
                    activeSection === section.id && (
                      <motion.div
                        key={section.id}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        transition={{ duration: 0.3 }}
                        className="space-y-8"
                      >
                        <div className="flex items-center gap-4 border-b border-gray-100 pb-6">
                          <div className="bg-purple-100 p-3 rounded-2xl">
                            <section.icon className="w-8 h-8 text-purple-600" />
                          </div>
                          <h2 className="text-2xl md:text-3xl font-black text-gray-800">{section.title}</h2>
                        </div>
                        
                        <div className="prose prose-purple max-w-none text-gray-600 leading-relaxed text-lg">
                          {section.content}
                        </div>
                      </motion.div>
                    )
                  ))}
                </AnimatePresence>
              </div>

              {/* Card de Contato Rápido */}
              <div className="mt-8 bg-gradient-to-r from-purple-600 to-indigo-600 rounded-3xl p-8 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl shadow-purple-200">
                <div className="text-center md:text-left">
                  <h3 className="text-xl font-bold mb-2">Ainda tem dúvidas?</h3>
                  <p className="text-purple-100">Nossa equipe está pronta para te ajudar com qualquer questão sobre nossos termos.</p>
                </div>
                <button 
                  onClick={() => navigate('/fale-conosco')}
                  className="bg-white text-purple-600 px-8 py-3 rounded-2xl font-black hover:bg-purple-50 transition-colors shadow-lg"
                >
                  Falar com Suporte
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

      <BackToTop />
      <Footer />
      <Cart 
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cartItems}
        onUpdateQuantity={updateCartQuantity}
        onRemoveItem={removeFromCart}
        onClearCart={clearCart}
      />
    </div>
  );
};

export default TermsPage;
