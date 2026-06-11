import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useTranslation } from 'react-i18next';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Search, MapPin, Clock, Users, Briefcase, TrendingUp,
  Shield, ArrowRight, Award, Globe, ChevronRight, Phone, Mail, Building2
} from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const BLUE = '#1B2B7A';
const BLUE_DARK = '#0f1c56';
const YELLOW = '#FFD100';

const HomePage = () => {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [location, setLocation] = useState('');
  const [featuredJobs, setFeaturedJobs] = useState([]);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    fetch(`${API_BASE_URL}/jobs?limit=3&sortBy=createdAt&sortOrder=desc`)
      .then(r => r.json())
      .then(d => setFeaturedJobs(Array.isArray(d.data) ? d.data.slice(0, 3) : []))
      .catch(() => setFeaturedJobs([]))
      .finally(() => setLoadingJobs(false));
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (search)   params.set('q', search);
    if (location) params.set('location', location);
    navigate(`/jobs?${params.toString()}`);
  };

  const stats = [
    { icon: Users,      value: '8 000+', label: t('home.stats.employees') },
    { icon: Building2,  value: '1 200+', label: t('home.stats.offices') },
    { icon: Globe,      value: '24',      label: t('home.stats.regions') },
    { icon: TrendingUp, value: '500+',    label: t('home.stats.recruitments') },
  ];

  const features = [
    { icon: Search, title: t('home.features.easySearch.title'), desc: t('home.features.easySearch.desc') },
    { icon: Shield, title: t('home.features.stability.title'), desc: t('home.features.stability.desc') },
    { icon: Award,  title: t('home.features.training.title'),  desc: t('home.features.training.desc') },
  ];

  const contractTypes = ['Titulaire', 'Contractuel', 'CDD', 'Stage PFE', 'Stage Professionnel'];
  const gouvernorats  = ['Tunis', 'Sfax', 'Sousse', 'Bizerte', 'Gabès', 'Kairouan', 'Monastir', 'Nabeul'];

  return (
    <div className="min-h-screen bg-white">

      {/* ── HERO ─────────────────────────────────── */}
      <section className="hero-gradient text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 rounded-full opacity-10 pointer-events-none" style={{ background: YELLOW, transform: 'translate(35%,-35%)' }}/>
        <div className="absolute bottom-0 left-0 w-56 h-56 rounded-full opacity-10 pointer-events-none" style={{ background: YELLOW, transform: 'translate(-35%,35%)' }}/>

        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
          {/* Badge officiel */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border mb-6 text-sm font-semibold"
            style={{ borderColor: 'rgba(255,209,0,.35)', background: 'rgba(255,209,0,.1)', color: YELLOW }}>
            🏛️ Portail Officiel de Recrutement
          </div>

          <h1 className="text-4xl md:text-5xl font-extrabold leading-tight mb-4">
            {t('home.hero.joinVerb')}{' '}<span style={{ color: YELLOW }}>La Poste<br/>Tunisienne</span>
          </h1>
          <p className="text-blue-200 text-lg mb-2">{t('home.hero.subtitle')}</p>
          <p className="text-blue-300 text-sm mb-10 max-w-xl mx-auto">{t('home.hero.description')}</p>

          {/* Search bar */}
          <form onSubmit={handleSearch} className="max-w-3xl mx-auto mb-6">
            <div className="bg-white rounded-2xl shadow-2xl p-3 flex flex-col sm:flex-row gap-3">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400"/>
                <Input value={search} onChange={e=>setSearch(e.target.value)}
                  placeholder={t('home.hero.searchPlaceholder')}
                  className="pl-9 h-11 border-0 bg-gray-50 rounded-xl text-gray-900 focus-visible:ring-1 focus-visible:ring-blue-700"/>
              </div>
              <div className="flex-1 relative">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400"/>
                <Input value={location} onChange={e=>setLocation(e.target.value)}
                  placeholder={t('home.hero.locationPlaceholder')}
                  className="pl-9 h-11 border-0 bg-gray-50 rounded-xl text-gray-900 focus-visible:ring-1 focus-visible:ring-blue-700"/>
              </div>
              <button type="submit" className="h-11 px-7 rounded-xl font-bold text-sm flex items-center gap-2 transition-opacity hover:opacity-90"
                style={{ background: YELLOW, color: BLUE_DARK }}>
                <Search className="h-4 w-4"/><span>{t('home.hero.searchBtn')}</span>
              </button>
            </div>
          </form>

          {/* Quick tags */}
          <div className="flex flex-wrap justify-center gap-2 mb-10">
            {contractTypes.map(ct => (
              <button key={ct} onClick={() => navigate(`/jobs?type=${encodeURIComponent(ct)}`)}
                className="px-3 py-1 rounded-full border text-sm text-blue-200 transition-all hover:border-yellow-400 hover:text-yellow-400"
                style={{ borderColor: 'rgba(255,255,255,.25)' }}>
                {ct}
              </button>
            ))}
          </div>

          {/* CTA */}
          {!user && (
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/register" className="inline-flex items-center justify-center px-8 py-3 rounded-xl font-bold text-sm transition-opacity hover:opacity-90 shadow-lg"
                style={{ background: YELLOW, color: BLUE_DARK }}>
                {t('home.cta.btn')} <ArrowRight className="ml-2 h-4 w-4"/>
              </Link>
              <Link to="/jobs" className="inline-flex items-center justify-center px-8 py-3 rounded-xl font-bold text-sm border-2 text-white transition-all hover:bg-white hover:text-blue-900"
                style={{ borderColor: 'rgba(255,255,255,.4)' }}>
                {t('home.featured.viewAll')}
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* ── STATS ──────────────────────────────────── */}
      <section className="bg-gray-50 border-b border-gray-100">
        <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4">
          {stats.map((s, i) => {
            const Icon = s.icon;
            return (
              <div key={i} className="text-center py-8 px-4 border-r border-gray-100 last:border-r-0">
                <div className="w-12 h-12 rounded-full mx-auto mb-3 flex items-center justify-center" style={{ background: 'rgba(27,43,122,.08)' }}>
                  <Icon className="h-6 w-6" style={{ color: BLUE }}/>
                </div>
                <div className="text-2xl font-extrabold mb-0.5" style={{ color: BLUE }}>{s.value}</div>
                <div className="text-xs text-gray-500">{s.label}</div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── OFFRES EN VEDETTE ──────────────────────── */}
      <section className="py-16 bg-white">
        <div className="max-w-5xl mx-auto px-4">
          <div className="text-center mb-10">
            <span className="inline-block px-3 py-1 rounded-full text-xs font-bold mb-3" style={{ background: 'rgba(255,209,0,.2)', color: BLUE }}>
              Nos opportunités
            </span>
            <h2 className="text-3xl font-extrabold mb-2" style={{ color: BLUE }}>{t('home.featured.title')}</h2>
            <p className="text-gray-500">{t('home.hero.description')}</p>
          </div>

          {loadingJobs ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
              {[1,2,3].map(i => <div key={i} className="rounded-2xl h-44 bg-gray-100 animate-pulse"/>)}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
              {featuredJobs.length > 0 ? featuredJobs.map(job => (
                <Link key={job._id} to={`/jobs/${job._id}`} className="card-hover block rounded-2xl border border-gray-100 bg-white p-5 hover:border-blue-200 transition-all">
                  <div className="flex items-center justify-between mb-3">
                    <span className="badge-poste">{job.type}</span>
                    {job.urgent && <span className="text-xs text-red-600 font-semibold bg-red-50 px-2 py-0.5 rounded-full">{t('jobs.card.urgent')}</span>}
                  </div>
                  <h3 className="font-bold text-gray-900 text-sm mb-1 line-clamp-2">{job.title}</h3>
                  <p className="text-xs text-gray-500 mb-2 flex items-center gap-1">
                    <Building2 className="h-3 w-3"/>{job.company || 'La Poste Tunisienne'}
                  </p>
                  <div className="flex items-center gap-1 text-xs text-gray-400 mb-1">
                    <MapPin className="h-3 w-3" style={{ color: BLUE }}/>{job.location}
                  </div>
                  <div className="flex items-center gap-1 text-xs text-gray-400">
                    <Clock className="h-3 w-3" style={{ color: BLUE }}/>
                    {job.createdAt ? new Date(job.createdAt).toLocaleDateString('fr-TN') : '—'}
                  </div>
                  <div className="mt-3 flex items-center text-xs font-semibold" style={{ color: BLUE }}>
                    {t('jobs.card.viewDetails')} <ChevronRight className="h-3 w-3 ml-0.5"/>
                  </div>
                </Link>
              )) : (
                <div className="col-span-3 text-center py-10 text-gray-400">{t('home.featured.noJobs')}</div>
              )}
            </div>
          )}

          <div className="text-center">
            <Link to="/jobs" className="inline-flex items-center px-8 py-3 rounded-xl font-bold text-sm transition-opacity hover:opacity-90"
              style={{ background: BLUE, color: '#fff' }}>
              {t('home.featured.viewAll')} <ArrowRight className="ml-2 h-4 w-4"/>
            </Link>
          </div>
        </div>
      </section>

      {/* ── GOUVERNORATS ─────────────────────────── */}
      <section className="py-14 bg-gray-50">
        <div className="max-w-5xl mx-auto px-4 text-center">
          <h2 className="text-2xl font-extrabold mb-2" style={{ color: BLUE }}>{t('home.regions')}</h2>
          <p className="text-gray-500 mb-8 text-sm">{t('home.hero.description')}</p>
          <div className="flex flex-wrap justify-center gap-3">
            {gouvernorats.map(gov => (
              <button key={gov} onClick={() => navigate(`/jobs?location=${encodeURIComponent(gov)}`)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl border-2 font-medium text-sm transition-all"
                style={{ borderColor: BLUE, color: BLUE }}
                onMouseEnter={e => { e.currentTarget.style.background = BLUE; e.currentTarget.style.color = '#fff'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = BLUE; }}>
                <MapPin className="h-3.5 w-3.5"/>{gov}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ── AVANTAGES ────────────────────────────── */}
      <section className="py-16 bg-white">
        <div className="max-w-5xl mx-auto px-4">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-extrabold mb-2" style={{ color: BLUE }}>{t('home.features.title')}</h2>
            <p className="text-gray-500">{t('home.hero.description')}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {features.map((f, i) => {
              const Icon = f.icon;
              return (
                <div key={i} className="card-hover text-center p-8 rounded-2xl border border-gray-100 bg-white">
                  <div className="w-16 h-16 rounded-full mx-auto mb-5 flex items-center justify-center" style={{ background: 'rgba(255,209,0,.15)' }}>
                    <Icon className="h-8 w-8" style={{ color: BLUE }}/>
                  </div>
                  <h3 className="text-lg font-bold mb-2" style={{ color: BLUE }}>{f.title}</h3>
                  <p className="text-gray-500 text-sm leading-relaxed">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── CTA SECTION ──────────────────────────── */}
      {!user && (
        <section className="hero-gradient py-20 text-white text-center relative overflow-hidden">
          <div className="absolute inset-0 opacity-5 pointer-events-none"
            style={{ backgroundImage: 'repeating-linear-gradient(45deg,#FFD100 0,#FFD100 1px,transparent 0,transparent 50%)', backgroundSize: '24px 24px' }}/>
          <div className="relative max-w-2xl mx-auto px-4">
            <h2 className="text-3xl font-extrabold mb-3">{t('home.cta.title')}</h2>
            <p className="text-blue-200 mb-8">{t('home.cta.subtitle')}</p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/register" className="inline-flex items-center justify-center px-10 py-3.5 rounded-xl font-bold text-sm transition-opacity hover:opacity-90 shadow-lg"
                style={{ background: YELLOW, color: BLUE_DARK }}>
                {t('home.cta.btn')} <ArrowRight className="ml-2 h-4 w-4"/>
              </Link>
              <Link to="/jobs" className="inline-flex items-center justify-center px-10 py-3.5 rounded-xl font-bold text-sm border-2 text-white transition-all hover:bg-white hover:text-blue-900"
                style={{ borderColor: 'rgba(255,255,255,.4)' }}>
                {t('home.featured.viewAll')}
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* ── FOOTER ───────────────────────────────── */}
      <footer style={{ background: '#0a1240' }} className="text-white py-12">
        <div className="max-w-5xl mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-base" style={{ background: YELLOW, color: BLUE_DARK }}>PT</div>
                <div>
                  <div className="font-bold text-sm text-white">البريد التونسي</div>
                  <div className="text-xs font-bold tracking-wider" style={{ color: YELLOW }}>LA POSTE TUNISIENNE</div>
                </div>
              </div>
              <p className="text-blue-300 text-xs leading-relaxed">
                Établissement public au service de tous les Tunisiens, présent dans l'ensemble des gouvernorats du pays.
              </p>
            </div>
            <div>
              <h4 className="font-bold text-xs uppercase tracking-wider mb-3" style={{ color: YELLOW }}>{t('nav.candidate')}</h4>
              <ul className="space-y-2 text-blue-300 text-sm">
                <li><Link to="/jobs" className="hover:text-white transition-colors">{t('nav.jobs')}</Link></li>
                <li><Link to="/register" className="hover:text-white transition-colors">{t('home.cta.btn')}</Link></li>
                <li><Link to="/login" className="hover:text-white transition-colors">{t('nav.login')}</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold text-xs uppercase tracking-wider mb-3" style={{ color: YELLOW }}>{t('home.contact.title')}</h4>
              <ul className="space-y-2 text-blue-300 text-xs">
                <li className="flex items-start gap-2"><MapPin className="h-4 w-4 flex-shrink-0 mt-0.5" style={{ color: YELLOW }}/>Rue Hédi Karray, Tunis 1080, Tunisie</li>
                <li className="flex items-center gap-2"><Phone className="h-4 w-4 flex-shrink-0" style={{ color: YELLOW }}/>+216 71 799 000</li>
                <li className="flex items-center gap-2"><Mail className="h-4 w-4 flex-shrink-0" style={{ color: YELLOW }}/>recrutement@poste.tn</li>
              </ul>
            </div>
          </div>
          <div className="border-t border-white/10 pt-5 flex flex-col md:flex-row justify-between items-center text-blue-400 text-xs">
            <span>© 2025 La Poste Tunisienne — البريد التونسي. Tous droits réservés.</span>
            <span className="mt-2 md:mt-0">Portail officiel de recrutement</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default HomePage;
