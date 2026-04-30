import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Cookie } from 'lucide-react';
import {
  applyCookieConsentSideEffects,
  getDefaultCookiePreferences,
  readCookieConsent,
  writeCookieConsent
} from '@/utils/cookieConsent';

const COOKIE_OPTIONS = [
  {
    key: 'essential',
    title: 'Cookies essenciais',
    description: 'Necessários para o funcionamento do site, login, segurança e carrinho.',
    locked: true
  },
  {
    key: 'functional',
    title: 'Cookies funcionais',
    description: 'Permitem recursos extras, como preferências e personalizações.',
    locked: false
  },
  {
    key: 'analytics',
    title: 'Cookies de análise',
    description: 'Ajudam a medir desempenho e comportamento de navegação.',
    locked: false
  },
  {
    key: 'marketing',
    title: 'Cookies de marketing',
    description: 'Usados para personalização de campanhas e mídia.',
    locked: false
  }
];

const CookieConsentManager = () => {
  const [isReady, setIsReady] = useState(false);
  const [showBanner, setShowBanner] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [preferences, setPreferences] = useState(getDefaultCookiePreferences());
  const [consentExists, setConsentExists] = useState(false);

  useEffect(() => {
    const saved = readCookieConsent();
    if (saved?.preferences) {
      setPreferences(saved.preferences);
      setConsentExists(true);
      applyCookieConsentSideEffects(saved);
      setShowBanner(false);
    } else {
      setShowBanner(true);
    }
    setIsReady(true);
  }, []);

  const saveConsent = (nextPreferences, status) => {
    const payload = writeCookieConsent({
      status,
      preferences: nextPreferences
    });
    applyCookieConsentSideEffects(payload);
    setPreferences(payload.preferences);
    setConsentExists(true);
    setShowBanner(false);
    setShowModal(false);
  };

  const handleAcceptAll = () => {
    saveConsent(
      {
        essential: true,
        functional: true,
        analytics: true,
        marketing: true
      },
      'accepted_all'
    );
  };

  const handleRejectAll = () => {
    saveConsent(
      {
        essential: true,
        functional: false,
        analytics: false,
        marketing: false
      },
      'rejected_all'
    );
  };

  const handleSavePreferences = () => {
    saveConsent(
      {
        ...preferences,
        essential: true
      },
      'custom'
    );
  };

  const canRender = isReady && (showBanner || consentExists);
  const showReopenButton = isReady && consentExists && !showModal;
  const summaryText = useMemo(() => {
    if (!consentExists) return '';
    const enabled = COOKIE_OPTIONS
      .filter((option) => option.key !== 'essential' && preferences[option.key])
      .map((option) => option.title.replace('Cookies ', '').toLowerCase());
    if (enabled.length === 0) return 'Somente essenciais ativos';
    return `Ativos: essenciais e ${enabled.join(', ')}`;
  }, [consentExists, preferences]);

  if (!canRender) return null;

  return (
    <>
      {showBanner && (
        <div className="fixed bottom-0 left-0 right-0 z-[1200] border-t border-gray-200 bg-white/95 px-4 py-4 shadow-[0_-8px_24px_rgba(0,0,0,0.08)] backdrop-blur-sm">
          <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <p className="text-sm leading-relaxed text-gray-700">
              Ao clicar em <strong>&quot;Aceitar todos os cookies&quot;</strong>, você concorda com o uso de cookies para
              melhorar a navegação, analisar o uso do site e apoiar nossas ações de marketing. Saiba mais em{' '}
              <Link to="/privacidade#cookies" className="font-bold text-gray-900 underline hover:text-theme-primary">
                Política de Cookies
              </Link>
              .
            </p>
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => setShowModal(true)}
                className="rounded-md border border-[#1b104a] bg-white px-4 py-2 text-sm font-bold text-[#1b104a] transition hover:bg-[#f7f4ff]"
              >
                Definições de cookies
              </button>
              <button
                type="button"
                onClick={handleRejectAll}
                className="rounded-md border border-[#1b104a] bg-[#1b104a] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#140b3a]"
              >
                Rejeitar Todos
              </button>
              <button
                type="button"
                onClick={handleAcceptAll}
                className="rounded-md border border-[#1b104a] bg-[#1b104a] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#140b3a]"
              >
                Aceitar todos os cookies
              </button>
            </div>
          </div>
        </div>
      )}

      {showReopenButton && (
        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="fixed bottom-5 left-5 z-[1100] inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-gray-700 shadow-md transition hover:bg-gray-50"
          aria-label="Abrir preferências de cookies"
        >
          <Cookie className="h-4 w-4" />
          Cookies
        </button>
      )}

      {showModal && (
        <div
          className="fixed inset-0 z-[1300] flex items-center justify-center bg-black/55 p-4"
          onClick={() => setShowModal(false)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-4">
              <h2 className="text-xl font-black text-gray-900">Central de Preferências de Cookies</h2>
              <p className="mt-1 text-sm text-gray-600">
                Escolha quais categorias de cookies podem ser usadas. Cookies essenciais sempre permanecem ativos.
              </p>
              {consentExists && <p className="mt-2 text-xs font-semibold text-gray-500">{summaryText}</p>}
            </div>

            <div className="space-y-3">
              {COOKIE_OPTIONS.map((option) => (
                <div
                  key={option.key}
                  className="flex items-start justify-between gap-3 rounded-xl border border-gray-200 bg-gray-50 p-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-gray-900">{option.title}</p>
                    <p className="text-xs text-gray-600">{option.description}</p>
                  </div>
                  <label className="relative inline-flex cursor-pointer items-center">
                    <input
                      type="checkbox"
                      className="peer sr-only"
                      checked={option.locked ? true : Boolean(preferences[option.key])}
                      disabled={option.locked}
                      onChange={(event) =>
                        setPreferences((prev) => ({
                          ...prev,
                          [option.key]: event.target.checked
                        }))
                      }
                    />
                    <span className="peer h-6 w-11 rounded-full bg-gray-300 transition peer-checked:bg-theme-primary peer-disabled:cursor-not-allowed peer-disabled:opacity-70" />
                    <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
                  </label>
                </div>
              ))}
            </div>

            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={handleRejectAll}
                className="rounded-md border border-gray-300 px-4 py-2 text-sm font-bold text-gray-700 transition hover:bg-gray-100"
              >
                Rejeitar todos
              </button>
              <button
                type="button"
                onClick={handleAcceptAll}
                className="rounded-md border border-[#1b104a] bg-[#1b104a] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#140b3a]"
              >
                Aceitar todos
              </button>
              <button
                type="button"
                onClick={handleSavePreferences}
                className="rounded-md border border-theme-primary bg-theme-primary px-4 py-2 text-sm font-bold text-white transition hover:brightness-95"
              >
                Salvar preferências
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default CookieConsentManager;
