import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const CurrencyContext = createContext(null);

export const CURRENCIES = {
  KES: { code: 'KES', symbol: 'KES', name: 'Kenyan Shilling', rateToKES: 1, flag: '🇰🇪' },
  USD: { code: 'USD', symbol: '$', name: 'US Dollar', rateToKES: 129.5, flag: '🇺🇸' },
  GBP: { code: 'GBP', symbol: '£', name: 'British Pound', rateToKES: 168.0, flag: '🇬🇧' },
  EUR: { code: 'EUR', symbol: '€', name: 'Euro', rateToKES: 141.2, flag: '🇪🇺' },
  AED: { code: 'AED', symbol: 'AED', name: 'UAE Dirham', rateToKES: 35.2, flag: '🇦🇪' },
  CAD: { code: 'CAD', symbol: 'CA$', name: 'Canadian Dollar', rateToKES: 95.0, flag: '🇨🇦' },
  UGX: { code: 'UGX', symbol: 'UGX', name: 'Ugandan Shilling', rateToKES: 0.035, flag: '🇺🇬' },
  TZS: { code: 'TZS', symbol: 'TZS', name: 'Tanzanian Shilling', rateToKES: 0.049, flag: '🇹🇿' },
  ZAR: { code: 'ZAR', symbol: 'R', name: 'South African Rand', rateToKES: 7.2, flag: '🇿🇦' }
};

const detectDefaultCurrency = () => {
  try {
    const saved = localStorage.getItem('tenna_currency') || localStorage.getItem('rentchain_currency');
    if (saved && CURRENCIES[saved]) return saved;

    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (tz.includes('Nairobi') || tz.includes('Mombasa') || tz.includes('Africa/Addis_Ababa')) return 'KES';
    if (tz.includes('Kampala')) return 'UGX';
    if (tz.includes('Dar_es_Salaam')) return 'TZS';
    if (tz.includes('London')) return 'GBP';
    if (tz.includes('Paris') || tz.includes('Berlin') || tz.includes('Rome') || tz.includes('Madrid') || tz.includes('Amsterdam') || tz.includes('Brussels') || tz.includes('Europe')) return 'EUR';
    if (tz.includes('Dubai') || tz.includes('Abu_Dhabi') || tz.includes('Muscat')) return 'AED';
    if (tz.includes('Toronto') || tz.includes('Vancouver') || tz.includes('Montreal') || tz.includes('Edmonton') || tz.includes('Winnipeg')) return 'CAD';
    if (tz.includes('Johannesburg')) return 'ZAR';
    if (tz.includes('New_York') || tz.includes('Los_Angeles') || tz.includes('Chicago') || tz.includes('America')) return 'USD';
  } catch {
    // Fallback
  }
  return 'KES';
};

export const useCurrency = () => {
  const context = useContext(CurrencyContext);
  if (!context) throw new Error('useCurrency must be used within CurrencyProvider');
  return context;
};

export const CurrencyProvider = ({ children }) => {
  const [currentCurrency, setCurrentCurrencyState] = useState(detectDefaultCurrency);

  const setCurrency = useCallback((code) => {
    if (CURRENCIES[code]) {
      setCurrentCurrencyState(code);
      localStorage.setItem('tenna_currency', code);
      localStorage.setItem('rentchain_currency', code);
    }
  }, []);

  const convertPrice = useCallback((amountInKES, targetCode = currentCurrency) => {
    const curr = CURRENCIES[targetCode] || CURRENCIES.KES;
    if (!amountInKES || isNaN(amountInKES)) return 0;
    const val = Number(amountInKES);
    if (curr.code === 'KES') return Math.round(val);
    return Math.round((val / curr.rateToKES) * 100) / 100;
  }, [currentCurrency]);

  const formatPrice = useCallback((amountInKES, targetCode = currentCurrency) => {
    const curr = CURRENCIES[targetCode] || CURRENCIES.KES;
    if (!amountInKES || isNaN(amountInKES)) return `${curr.symbol} 0`;
    const converted = convertPrice(amountInKES, curr.code);
    
    if (curr.code === 'KES' || curr.code === 'UGX' || curr.code === 'TZS') {
      return `${curr.symbol} ${Math.round(converted).toLocaleString('en-KE')}`;
    }
    return `${curr.symbol} ${converted.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
  }, [currentCurrency, convertPrice]);

  return (
    <CurrencyContext.Provider value={{
      currentCurrency,
      currencyInfo: CURRENCIES[currentCurrency] || CURRENCIES.KES,
      currencies: CURRENCIES,
      setCurrency,
      convertPrice,
      formatPrice
    }}>
      {children}
    </CurrencyContext.Provider>
  );
};
