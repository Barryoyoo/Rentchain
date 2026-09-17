import React, { useState, useRef, useEffect } from 'react';
import { useCurrency } from '../../contexts/CurrencyContext';
import { Globe, CaretDown, Check } from '@phosphor-icons/react';

export const CurrencySwitcher = () => {
  const { currentCurrency, currencyInfo, currencies, setCurrency } = useCurrency();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative inline-block text-left font-sans" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-surface-alt/70 hover:bg-surface-alt text-text-primary text-xs font-bold transition-all shadow-sm active:scale-95"
      >
        <Globe size={14} className="text-primary" />
        <span>{currencyInfo.code} ({currencyInfo.symbol})</span>
        <CaretDown size={12} className={`text-text-secondary transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-52 rounded-2xl bg-card border border-border shadow-2xl z-[999] overflow-hidden py-1 glass-card animate-in fade-in zoom-in-95 duration-150">
          <div className="px-3 py-2 border-b border-border/50 bg-surface-alt/40">
            <p className="text-[10px] font-black uppercase tracking-wider text-text-secondary">Display Currency</p>
          </div>
          <div className="max-h-60 overflow-y-auto py-1">
            {Object.values(currencies).map((curr) => {
              const isSelected = curr.code === currentCurrency;
              return (
                <button
                  key={curr.code}
                  onClick={() => {
                    setCurrency(curr.code);
                    setIsOpen(false);
                  }}
                  className={`w-full text-left px-3.5 py-2.5 text-xs flex items-center justify-between transition-colors ${
                    isSelected
                      ? 'bg-primary/10 text-primary font-bold'
                      : 'text-text-primary hover:bg-surface-alt/70'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-text-secondary">{curr.symbol}</span>
                    <span>{curr.code} - {curr.name}</span>
                  </div>
                  {isSelected && <Check size={14} className="text-primary" weight="bold" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
