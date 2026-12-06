import React, { useEffect, useMemo, useState } from 'react';
import { Settings, Mail, Phone, Clock4, ExternalLink } from 'lucide-react';

const formatDateTime = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'full',
    timeStyle: 'short'
  }).format(date);
};

const formatCountdown = (target) => {
  if (!target) return '';
  const totalSeconds = Math.max(0, Math.floor((target - Date.now()) / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (days > 0) return `${days}d ${hours}h ${minutes}m ${seconds}s`;
  if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`;
  return `${minutes}m ${seconds}s`;
};

const Maintenance = ({ config = {} }) => {
  const estimatedLabel = useMemo(() => formatDateTime(config.maintenanceEstimatedEnd), [config.maintenanceEstimatedEnd]);
  const estimatedTimestamp = useMemo(() => {
    if (!config.maintenanceEstimatedEnd) return null;
    const ts = new Date(config.maintenanceEstimatedEnd).getTime();
    return Number.isFinite(ts) ? ts : null;
  }, [config.maintenanceEstimatedEnd]);
  const [countdown, setCountdown] = useState('');
  const title = config.maintenanceTitle || 'Estamos em manutenção';
  const message = config.maintenanceMessage || 'Estamos realizando melhorias para deixar sua experiência ainda melhor. Voltaremos em breve.';
  const showContact = config.maintenanceShowContact !== false;

  useEffect(() => {
    if (!estimatedTimestamp) {
      setCountdown('');
      return;
    }
    const update = () => setCountdown(formatCountdown(estimatedTimestamp));
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [estimatedTimestamp]);

  return (
    <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-3xl rounded-3xl border border-slate-800 bg-slate-900/70 backdrop-blur-md shadow-2xl overflow-hidden">
        <div className="h-1 bg-gradient-to-r from-purple-500 via-pink-500 to-amber-400" />
        <div className="p-6 sm:p-10 space-y-8">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-2xl bg-purple-500/20 border border-purple-400/30 grid place-items-center">
              <Settings className="w-7 h-7 text-purple-300 animate-spin [animation-duration:6s]" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight">{title}</h1>
              <p className="text-slate-300 text-sm sm:text-base">Voltaremos em instantes com novidades.</p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-700 bg-slate-950/60 p-5">
            <p className="text-slate-100 leading-relaxed">{message}</p>
            {estimatedLabel && (
              <div className="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-sm text-slate-200">
                <Clock4 className="w-4 h-4 text-amber-300" />
                <span>Previsão de retorno: {estimatedLabel}</span>
              </div>
            )}
            {countdown && (
              <div className="mt-3 inline-flex items-center gap-2 rounded-xl bg-purple-600/20 border border-purple-400/30 px-3 py-2 text-sm text-purple-100">
                <Clock4 className="w-4 h-4 text-purple-200" />
                <span>Contagem regressiva: {countdown}</span>
              </div>
            )}
          </div>

          {showContact && (config.maintenanceContactEmail || config.maintenanceContactPhone) && (
            <div className="grid sm:grid-cols-2 gap-3">
              {config.maintenanceContactEmail && (
                <a
                  href={`mailto:${config.maintenanceContactEmail}`}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-slate-200 hover:border-purple-400/60 transition"
                >
                  <Mail className="w-4 h-4 text-purple-300" />
                  {config.maintenanceContactEmail}
                </a>
              )}
              {config.maintenanceContactPhone && (
                <a
                  href={`tel:${config.maintenanceContactPhone}`}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-slate-200 hover:border-purple-400/60 transition"
                >
                  <Phone className="w-4 h-4 text-purple-300" />
                  {config.maintenanceContactPhone}
                </a>
              )}
            </div>
          )}

          {config.maintenanceCtaLabel && config.maintenanceCtaUrl && (
            <a
              href={config.maintenanceCtaUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-purple-600 hover:bg-purple-500 px-5 py-3 font-bold text-white transition"
            >
              {config.maintenanceCtaLabel}
              <ExternalLink className="w-4 h-4" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
};

export default Maintenance;
