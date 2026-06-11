import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage, LANGUAGES } from '../contexts/LanguageContext';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import {
  Mail, User, LogOut, Menu, X,
  Home, Search, FileText, Users, BarChart3, Briefcase, Send, Globe
} from 'lucide-react';

const LangDropdown = () => {
  const { currentLang, changeLang, isRTL, languages } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef(null);
  const currentLangObj = LANGUAGES.find(l => l.code === currentLang) || LANGUAGES[0];

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setIsOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setIsOpen(o => !o)}
        className="flex items-center gap-1.5 px-3 py-2 rounded-md text-blue-100 hover:text-white hover:bg-white/10 transition-colors text-sm font-medium"
        title="Change language"
      >
        <Globe className="h-4 w-4" />
        <span>{currentLangObj.flag}</span>
        <span className="hidden sm:inline">{currentLangObj.label}</span>
      </button>
      {isOpen && (
        <div
          className={`absolute ${isRTL ? 'left-0' : 'right-0'} mt-1 w-40 rounded-xl shadow-lg overflow-hidden z-50`}
          style={{ background: '#1B2B7A', border: '1px solid rgba(255,255,255,.15)' }}
        >
          {languages.map(lang => (
            <button
              key={lang.code}
              onClick={() => { changeLang(lang.code); setIsOpen(false); }}
              className={`w-full flex items-center gap-2 px-4 py-2.5 text-sm transition-colors ${
                currentLang === lang.code
                  ? 'font-bold'
                  : 'text-blue-100 hover:text-white hover:bg-white/10'
              }`}
              style={currentLang === lang.code ? { color: '#FFD100' } : {}}
            >
              <span className="text-base">{lang.flag}</span>
              <span>{lang.label}</span>
              {currentLang === lang.code && <span className="ml-auto text-xs">✓</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

const Navigation = () => {
  const { user, logout, isCandidate, isRecruiter, isAdmin } = useAuth();
  const { currentLang, isRTL } = useLanguage();
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
    setIsMobileMenuOpen(false);
  };

  const getNavigationItems = () => {
    if (!user) {
      return [
        { path: '/',     label: t('nav.homePublic'), icon: Home },
        { path: '/jobs', label: t('nav.jobs'),       icon: Search }
      ];
    }
    if (isCandidate()) {
      return [
        { path: '/candidate/dashboard',    label: t('nav.home'),            icon: Home },
        { path: '/jobs',                   label: t('nav.jobs'),            icon: Search },
        { path: '/candidate/applications', label: t('nav.myApplications'), icon: FileText },
        { path: '/candidate/convocations', label: t('nav.myConvocations'), icon: Mail },
        { path: '/candidate/profile',      label: t('nav.myProfile'),      icon: User },
      ];
    }
    if (isRecruiter()) {
      return [
        { path: '/recruiter/dashboard',        label: t('nav.home'),            icon: Home },
        { path: '/recruiter/jobs',             label: t('nav.myOffers'),        icon: Briefcase },
        { path: '/recruiter/applications',     label: t('nav.applications'),    icon: FileText },
        { path: '/recruiter/send-convocations',label: t('nav.convocations'),    icon: Send },
        { path: '/recruiter/profile',          label: t('nav.myProfile'),       icon: User },
      ];
    }
    if (isAdmin()) {
      return [
        { path: '/admin/dashboard',    label: t('nav.home'),        icon: Home },
        { path: '/admin/users',        label: t('nav.users'),       icon: Users },
        { path: '/admin/jobs',         label: t('nav.jobs'),        icon: Briefcase },
        { path: '/admin/convocations', label: t('nav.convocations'),icon: FileText },
        { path: '/admin/stats',        label: t('nav.statistics'),  icon: BarChart3 },
      ];
    }
    return [];
  };

  const navigationItems = getNavigationItems();

  const roleLabel = () => {
    if (!user) return '';
    if (user.role === 'candidate') return t('nav.candidate');
    if (user.role === 'recruiter') return t('nav.recruiter');
    return t('nav.admin');
  };

  return (
    <nav style={{ background: '#1B2B7A' }} className="shadow-lg relative z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">

          {/* Logo */}
          <div className="flex items-center">
            <Link to="/" className="flex items-center space-x-3">
              <img
                src="/logo-poste.svg"
                alt="La Poste Tunisienne"
                className="h-10 w-auto"
                onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex'; }}
              />
              <span style={{ display: 'none' }} className="items-center justify-center bg-yellow-400 text-blue-900 rounded-full p-2">
                <Mail className="h-6 w-6" />
              </span>
              <div className="leading-tight">
                <div className="text-white font-bold text-sm leading-none">البريد التونسي</div>
                <div style={{ color: '#FFD100' }} className="font-bold text-xs tracking-wider">LA POSTE TUNISIENNE</div>
              </div>
            </Link>
          </div>

          {/* Navigation desktop */}
          <div className="hidden md:flex items-center space-x-1">
            {navigationItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium transition-all duration-200 ${
                    isActive ? 'text-blue-900 font-semibold' : 'text-blue-100 hover:text-white hover:bg-white/10'
                  }`}
                  style={isActive ? { backgroundColor: '#FFD100' } : {}}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>

          {/* Right side: lang switcher + user actions */}
          <div className="hidden md:flex items-center space-x-2">
            <LangDropdown />
            {user ? (
              <div className="flex items-center space-x-3">
                <div className={`text-${isRTL ? 'left' : 'right'}`}>
                  <div style={{ color: '#FFD100' }} className="text-xs font-medium">{roleLabel()}</div>
                  <div className="text-white text-sm font-semibold">{user.firstName} {user.lastName}</div>
                </div>
                <button
                  onClick={handleLogout}
                  className="flex items-center space-x-1 text-blue-100 hover:text-white transition-colors px-3 py-2 rounded-md hover:bg-white/10"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="text-sm">{t('nav.logout')}</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <Link to="/login" className="text-blue-100 hover:text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-white/10 transition-all">
                  {t('nav.login')}
                </Link>
                <Link to="/register" style={{ backgroundColor: '#FFD100', color: '#1B2B7A' }} className="px-4 py-2 rounded-md text-sm font-bold hover:opacity-90 transition-all">
                  {t('nav.apply')}
                </Link>
              </div>
            )}
          </div>

          {/* Mobile toggle */}
          <div className="md:hidden flex items-center gap-1">
            <LangDropdown />
            <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="text-white p-2 rounded-md hover:bg-white/10 transition-colors">
              {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {isMobileMenuOpen && (
        <div className="md:hidden" style={{ background: '#162268' }}>
          <div className="px-2 pt-2 pb-3 space-y-1">
            {navigationItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`flex items-center space-x-2 px-3 py-2 rounded-md text-base font-medium transition-all ${
                    isActive ? 'text-blue-900' : 'text-blue-100 hover:text-white hover:bg-white/10'
                  }`}
                  style={isActive ? { backgroundColor: '#FFD100' } : {}}
                >
                  <Icon className="h-5 w-5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
            {user ? (
              <div className="border-t border-white/20 pt-4 mt-4">
                <div className="px-3 py-2">
                  <div style={{ color: '#FFD100' }} className="text-xs">{roleLabel()}</div>
                  <div className="text-white text-sm font-semibold">{user.firstName} {user.lastName}</div>
                </div>
                <button onClick={handleLogout} className="w-full flex items-center px-3 py-2 text-blue-100 hover:text-white hover:bg-white/10 rounded-md transition-colors">
                  <LogOut className="h-4 w-4 mr-2" />
                  {t('nav.logout')}
                </button>
              </div>
            ) : (
              <div className="border-t border-white/20 pt-4 mt-4 space-y-2 px-2">
                <Link to="/login" onClick={() => setIsMobileMenuOpen(false)} className="block text-center py-2 px-4 rounded-md text-blue-100 hover:text-white hover:bg-white/10 transition-colors">
                  {t('nav.login')}
                </Link>
                <Link to="/register" onClick={() => setIsMobileMenuOpen(false)} style={{ backgroundColor: '#FFD100', color: '#1B2B7A' }} className="block text-center py-2 px-4 rounded-md font-bold">
                  {t('nav.apply')}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navigation;
