import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useNavigate, useParams } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CustomPageRenderer from '@/components/CustomPageRenderer';
import { useData } from '@/context/DataContext';

const CustomPage = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { settings } = useData();
  const [page, setPage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    const loadPage = async () => {
      setLoading(true);
      setNotFound(false);

      try {
        const response = await axios.get(`/api/custom-pages/public/${encodeURIComponent(String(slug || '').trim())}`);
        setPage(response.data || null);
      } catch (error) {
        if (error?.response?.status === 404) {
          setNotFound(true);
          setPage(null);
        } else {
          console.error('Erro ao carregar página customizada:', error);
          setNotFound(true);
        }
      } finally {
        setLoading(false);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };

    loadPage();
  }, [slug]);

  const pageTitle = page?.seoTitle || page?.title || 'Página';
  const siteName = settings?.siteName || 'SITE';

  return (
    <>
      <Helmet>
        <title>{`${pageTitle} | ${siteName}`}</title>
        {page?.seoDescription ? <meta name="description" content={page.seoDescription} /> : null}
      </Helmet>

      <div className="min-h-screen bg-white dark:bg-gray-950">
        <Header
          onAuthClick={() => navigate('/login')}
          onSelectCategory={() => navigate('/')}
        />

        <main className="mx-auto w-full max-w-7xl px-4 py-10 lg:px-8">
          {loading ? (
            <div className="rounded-3xl border border-gray-200 bg-white p-10 text-center shadow-sm dark:border-gray-800 dark:bg-gray-900">
              <p className="text-sm font-semibold text-gray-500 dark:text-gray-400">Carregando página...</p>
            </div>
          ) : notFound || !page ? (
            <div className="rounded-3xl border border-gray-200 bg-white p-10 text-center shadow-sm dark:border-gray-800 dark:bg-gray-900">
              <h1 className="text-3xl font-black text-gray-900 dark:text-gray-100">Página não encontrada</h1>
              <p className="mt-3 text-gray-600 dark:text-gray-300">A página solicitada não está disponível no momento.</p>
            </div>
          ) : (
            <div className="space-y-8">
              {page.showTitle !== false ? (
                <div className="mx-auto max-w-4xl text-center">
                  <h1 className="text-4xl font-black tracking-tight text-gray-900 dark:text-gray-100">{page.title}</h1>
                </div>
              ) : null}
              <CustomPageRenderer page={page} />
            </div>
          )}
        </main>

        <Footer />
      </div>
    </>
  );
};

export default CustomPage;
