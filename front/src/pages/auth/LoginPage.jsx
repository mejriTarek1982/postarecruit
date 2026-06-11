import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const BLUE = '#1B2B7A';
const BLUE_DARK = '#0f1c56';
const YELLOW = '#FFD100';

const LoginPage = () => {
  const { t } = useTranslation();
  const [form, setForm]           = useState({ email: '', password: '' });
  const [showPwd, setShowPwd]     = useState(false);
  const [error, setError]         = useState('');
  const [loading, setLoading]     = useState(false);
  const { login }                 = useAuth();
  const navigate                  = useNavigate();
  const location                  = useLocation();
  const from                      = location.state?.from?.pathname || '/';

  const handleChange = (e) => { setForm(p => ({ ...p, [e.target.name]: e.target.value })); setError(''); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      const result = await login(form);
      if (result.success) {
        const r = result.user.role;
        navigate(from !== '/' ? from : r === 'candidate' ? '/candidate/dashboard' : r === 'recruiter' ? '/recruiter/dashboard' : '/admin/dashboard', { replace: true });
      } else { setError(result.message || 'Identifiants incorrects.'); }
    } catch (err) { setError(err.message || 'Erreur inattendue.'); }
    finally { setLoading(false); }
  };

  

  const inp = 'w-full px-4 py-3 text-sm border-2 rounded-xl transition-all outline-none focus:border-blue-700 bg-gray-50 border-gray-200 text-gray-900';
  const lbl = 'block text-xs font-bold mb-1.5';

  return (
    <div className="min-h-screen flex" style={{ background: `linear-gradient(135deg,${BLUE_DARK} 0%,${BLUE} 60%,#2a3d9e 100%)` }}>

      {/* ── Left branding panel ── */}
      <div className="hidden lg:flex lg:w-5/12 flex-col justify-center items-center px-14 text-white">
        <div className="max-w-xs text-center">
          <div className="w-20 h-20 rounded-2xl mx-auto mb-6 flex items-center justify-center font-black text-3xl shadow-xl"
            style={{ background: YELLOW, color: BLUE_DARK }}>PT</div>
          <h1 className="text-3xl font-extrabold mb-2">{t('auth.login.brandTitle')}</h1>
          <p className="text-lg font-bold mb-4" style={{ color: YELLOW }}>{t('auth.login.brandSubtitle')}</p>
          <p className="text-blue-200 text-sm leading-relaxed mb-8">{t('auth.login.brandDesc')}</p>
          <div className="grid grid-cols-2 gap-3">
            {[['1 200+',t('home.stats.offices')],['8 000+',t('home.stats.employees')],['24',t('home.stats.regions')],['500+',t('home.stats.recruitments')]].map(([v,l]) => (
              <div key={l} className="rounded-xl p-3" style={{ background: 'rgba(255,255,255,.08)' }}>
                <div className="text-xl font-extrabold" style={{ color: YELLOW }}>{v}</div>
                <div className="text-blue-300 text-xs">{l}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Right form panel ── */}
      <div className="w-full lg:w-7/12 flex items-center justify-center p-6 bg-white lg:rounded-l-3xl">
        <div className="w-full max-w-md">

          {/* Mobile logo */}
          <div className="lg:hidden text-center mb-8">
            <div className="w-16 h-16 rounded-2xl mx-auto mb-3 flex items-center justify-center font-black text-2xl"
              style={{ background: BLUE, color: '#fff' }}>PT</div>
            <p className="font-bold text-sm" style={{ color: BLUE }}>Portail de Recrutement</p>
          </div>

          <div className="mb-6">
            <h2 className="text-2xl font-extrabold mb-1" style={{ color: BLUE }}>{t('auth.login.title')}</h2>
            <p className="text-gray-500 text-sm">{t('auth.login.subtitle')}</p>
          </div>

          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className={lbl} style={{ color: BLUE }}>{t('auth.login.email')}</label>
              <input type="email" name="email" value={form.email} onChange={handleChange}
                placeholder={t('auth.login.emailPlaceholder')} required className={inp}/>
            </div>
            <div>
              <label className={lbl} style={{ color: BLUE }}>{t('auth.login.password')}</label>
              <div className="relative">
                <input type={showPwd ? 'text' : 'password'} name="password" value={form.password} onChange={handleChange}
                  placeholder={t('auth.login.passwordPlaceholder')} required className={`${inp} pr-11`}/>
                <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  onClick={() => setShowPwd(!showPwd)}>
                  {showPwd ? <EyeOff className="h-4 w-4"/> : <Eye className="h-4 w-4"/>}
                </button>
              </div>
              <div className="text-right mt-1.5">
                <Link to="/forgot-password" className="text-xs hover:underline" style={{ color: BLUE }}>{t('auth.login.forgotPassword')}</Link>
              </div>
            </div>

            <button type="submit" disabled={loading}
              className="w-full py-3 rounded-xl font-bold text-sm transition-opacity hover:opacity-90 flex items-center justify-center gap-2 disabled:opacity-60 mt-2"
              style={{ background: BLUE, color: '#fff' }}>
              {loading ? <><Loader2 className="h-4 w-4 animate-spin"/>{t('auth.login.submitting')}</> : t('auth.login.submit')}
            </button>
          </form>

          <div className="text-center text-sm text-gray-500 mt-5">
            {t('auth.login.noAccount')}{' '}
            <Link to="/register" className="font-semibold hover:underline" style={{ color: BLUE }}>{t('auth.login.createAccount')}</Link>
          </div>

          {/* Demo accounts */}
         
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
