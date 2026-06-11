import React, { createContext, useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

const LanguageContext = createContext(null);

export const LANGUAGES = [
  { code: 'fr', label: 'Français', flag: '🇫🇷', dir: 'ltr' },
  { code: 'ar', label: 'العربية',  flag: '🇹🇳', dir: 'rtl' },
  { code: 'en', label: 'English',  flag: '🇬🇧', dir: 'ltr' },
];

export const LanguageProvider = ({ children }) => {
  const { i18n } = useTranslation();
  const [currentLang, setCurrentLang] = useState(
    localStorage.getItem('i18n-lang') || 'fr'
  );

  const changeLang = (code) => {
    i18n.changeLanguage(code);
    localStorage.setItem('i18n-lang', code);
    setCurrentLang(code);
  };

  // Apply RTL/LTR direction on language change
  useEffect(() => {
    const lang = LANGUAGES.find(l => l.code === currentLang) || LANGUAGES[0];
    document.documentElement.dir = lang.dir;
    document.documentElement.lang = currentLang;
    // Add/remove RTL class for Tailwind RTL support
    if (lang.dir === 'rtl') {
      document.documentElement.classList.add('rtl');
    } else {
      document.documentElement.classList.remove('rtl');
    }
  }, [currentLang]);

  const isRTL = LANGUAGES.find(l => l.code === currentLang)?.dir === 'rtl';

  return (
    <LanguageContext.Provider value={{ currentLang, changeLang, isRTL, languages: LANGUAGES }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider');
  return ctx;
};

export default LanguageContext;
