import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Cookie, X, Check, ShieldCheck } from '@phosphor-icons/react';

export function CookieConsentBanner() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem('tenna_cookie_consent');
    if (!consent) {
      // Small timeout for smooth appearance after page loads
      const timer = setTimeout(() => setIsVisible(true), 1200);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleAcceptAll = () => {
    localStorage.setItem('tenna_cookie_consent', 'all');
    setIsVisible(false);
  };

  const handleNecessaryOnly = () => {
    localStorage.setItem('tenna_cookie_consent', 'necessary');
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 md:left-8 md:right-auto md:max-w-xl z-50 animate-in fade-in slide-in-from-bottom-5 duration-500">
      <div className="glass-card rounded-2xl p-5 border border-border/80 shadow-2xl bg-surface/95 backdrop-blur-xl">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 text-primary">
            <Cookie size={22} weight="duotone" />
          </div>

          <div className="flex-1">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-heading font-black text-text-primary flex items-center gap-1.5">
                Cookie & Privacy Consent
              </h4>
              <button 
                onClick={handleNecessaryOnly}
                className="text-text-secondary/60 hover:text-text-primary transition-colors p-1"
                aria-label="Dismiss cookie banner"
              >
                <X size={16} />
              </button>
            </div>

            <p className="text-xs text-text-secondary mt-1.5 leading-relaxed">
              Tenna uses essential session cookies to secure your rental transactions and authentication under the <strong>Kenya Data Protection Act 2019</strong>. We never use advertising trackers.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 mt-3.5">
              <button
                onClick={handleAcceptAll}
                className="px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-all shadow-md shadow-primary/20 hover:scale-[1.02] active:scale-95 flex items-center gap-1.5"
              >
                <Check size={14} weight="bold" /> Accept All
              </button>

              <button
                onClick={handleNecessaryOnly}
                className="px-3.5 py-2 rounded-xl border border-border hover:bg-surface-hover text-text-secondary hover:text-text-primary text-xs font-semibold transition-all active:scale-95"
              >
                Necessary Only
              </button>

              <Link
                to="/cookie-policy"
                onClick={() => setIsVisible(false)}
                className="text-xs text-primary hover:underline font-semibold ml-auto"
              >
                Cookie Policy &rarr;
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
