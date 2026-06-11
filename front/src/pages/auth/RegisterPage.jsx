import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Eye, EyeOff, Loader2, CheckCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const BLUE = '#1B2B7A';
const BLUE_DARK = '#0f1c56';
const YELLOW = '#FFD100';

const GOUVERNORATS = ['Tunis','Ariana','Ben Arous','Manouba','Nabeul','Zaghouan','Bizerte','Béja','Jendouba','Kef','Siliana','Sousse','Monastir','Mahdia','Sfax','Kairouan','Kasserine','Sidi Bouzid','Gabès','Médenine','Tataouine','Gafsa','Tozeur','Kébili'];
const EDUCATION    = [['Bac','Baccalauréat'],['Bac+2','Bac+2 (BTS, DUT, ISET…)'],['Bac+3','Bac+3 (Licence)'],['Bac+5','Bac+5 (Mastère, Ingénieur)'],['Doctorat','Doctorat']];
const EXPERIENCE   = [['Débutant','Débutant (sans expérience)'],['Junior (1-3 ans)','Junior (1–3 ans)'],['Confirmé (3-5 ans)','Confirmé (3–5 ans)'],['Senior (5+ ans)','Senior (5–10 ans)'],['Expert (10+ ans)','Expert (10+ ans)']];
const DOMAINES     = ['Services postaux & distribution','Services financiers postaux','Informatique & systèmes d\'information','Ressources humaines','Comptabilité & finance','Administration & gestion','Sécurité','Logistique & transport','Communication & marketing','Juridique','Maintenance & technique','Service client'];
const SITUATIONS   = [['etudiant','Étudiant(e)'],['employe','Employé(e)'],['demandeur','Demandeur d\'emploi'],['fonctionnaire','Fonctionnaire'],['autre','Autre']];
const STEP_COUNT = 3;

const INP = 'w-full px-4 py-3 text-sm border-2 rounded-xl transition-all outline-none focus:border-blue-700 bg-gray-50 border-gray-200 text-gray-900';
const SEL = 'w-full px-4 py-3 text-sm border-2 rounded-xl outline-none focus:border-blue-700 bg-white border-gray-200 text-gray-900 appearance-none cursor-pointer';
const LBL = 'block text-xs font-bold mb-1.5';

const RegisterPage = () => {
  const { t } = useTranslation();
  const STEP_LABELS = [t('auth.register.steps.identity'), t('auth.register.steps.contact'), t('auth.register.steps.profile')];
  const [step, setStep]   = useState(1);
  const [form, setForm]   = useState({ firstName:'',lastName:'',nameArabic:'',email:'',password:'',confirmPassword:'',phone:'',cin:'',dateOfBirth:'',gouvernorat:'',ville:'',adresse:'',situationActuelle:'',education:'',annualAverage:'',diplome:'',experience:'',domaine:'',skills:'' });
  const [showPwd, setShowPwd]     = useState(false);
  const [showCPwd, setShowCPwd]   = useState(false);
  const [error, setError]         = useState('');
  const [loading, setLoading]     = useState(false);
  const { register }              = useAuth();
  const navigate                  = useNavigate();

  const set = (e) => { setForm(p => ({ ...p, [e.target.name]: e.target.value })); setError(''); };

  const validateStep1 = () => {
    if (!form.firstName || !form.lastName || !form.email) { setError(t('auth.register.errors.requiredFields')); return false; }
    if (form.password.length < 6) { setError(t('auth.register.errors.passwordLength')); return false; }
    if (form.password !== form.confirmPassword) { setError(t('auth.register.errors.passwordMatch')); return false; }
    return true;
  };

  const next = () => { if (step === 1 && !validateStep1()) return; setError(''); setStep(s => s + 1); };
  const prev = () => { setError(''); setStep(s => s - 1); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (step !== 3) return;
    setLoading(true); setError('');
    try {
      const data = { ...form, role: 'candidate', skills: form.skills.split(',').map(s => s.trim()).filter(Boolean) };
      delete data.confirmPassword;
      const result = await register(data);
      if (result.success) navigate('/candidate/dashboard', { replace: true });
      else setError(result.message || t('auth.register.errors.generic'));
    } catch (err) { setError(err.message || 'Erreur inattendue.'); }
    finally { setLoading(false); }
  };

  const pwdReqs = [
    { text: t('auth.register.pwdReqs.minLength'), met: form.password.length >= 6 },
    { text: t('auth.register.pwdReqs.hasLetters'), met: /[a-zA-Z]/.test(form.password) },
    { text: t('auth.register.pwdReqs.match'),      met: form.password === form.confirmPassword && form.confirmPassword !== '' },
  ];

  const sectionTitle = (text) => (
    <div className="flex items-center gap-2 pb-2 mb-4 border-b-2" style={{ borderColor: YELLOW }}>
      <span className="text-sm font-bold" style={{ color: BLUE }}>{text}</span>
    </div>
  );

  return (
    <div className="min-h-screen flex" style={{ background: `linear-gradient(135deg,${BLUE_DARK} 0%,${BLUE} 60%,#2a3d9e 100%)` }}>

      {/* ── Left panel ── */}
      <div className="hidden lg:flex lg:w-5/12 flex-col justify-center items-center px-12 text-white">
        <div className="max-w-xs w-full">
          <div className="w-16 h-16 rounded-2xl mx-auto mb-5 flex items-center justify-center font-black text-2xl"
            style={{ background: YELLOW, color: BLUE_DARK }}>PT</div>
          <h1 className="text-2xl font-extrabold text-center mb-2">{t('auth.register.title')}</h1>
          <p className="text-center font-bold text-base mb-4" style={{ color: YELLOW }}>{t('auth.register.subtitle')}</p>
          <p className="text-blue-200 text-xs text-center leading-relaxed mb-8">{t('auth.register.description')}</p>
          {/* Step legend */}
          <div className="space-y-2">
            {STEP_LABELS.map((label, i) => {
              const s = i + 1;
              const isActive = step === s;
              const isDone   = step > s;
              return (
                <div key={s} className="flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300"
                  style={{ background: isActive ? 'rgba(255,209,0,.15)' : 'rgba(255,255,255,.05)', borderLeft: `3px solid ${isActive ? YELLOW : 'transparent'}` }}>
                  <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-extrabold flex-shrink-0"
                    style={{ background: isDone ? '#22c55e' : isActive ? YELLOW : 'rgba(255,255,255,.15)', color: (isDone || isActive) ? BLUE_DARK : 'rgba(255,255,255,.4)' }}>
                    {isDone ? '✓' : s}
                  </div>
                  <span className="text-sm" style={{ color: isActive ? '#fff' : 'rgba(255,255,255,.5)', fontWeight: isActive ? 600 : 400 }}>{label}</span>
                </div>
              );
            })}
          </div>
          {/* Stats */}
          <div className="grid grid-cols-2 gap-3 mt-8">
            {[['1 200+','Bureaux'],['8 000+','Agents'],['24','Gouvernorats'],['500+','Recrutements/an']].map(([v,l]) => (
              <div key={l} className="rounded-xl p-3 text-center" style={{ background: 'rgba(255,255,255,.08)' }}>
                <div className="font-extrabold text-base" style={{ color: YELLOW }}>{v}</div>
                <div className="text-blue-300 text-xs">{l}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Right form panel ── */}
      <div className="w-full lg:w-7/12 flex items-start lg:items-center justify-center p-4 sm:p-6 bg-white lg:rounded-l-3xl overflow-y-auto" style={{ maxHeight: '100vh' }}>
        <div className="w-full max-w-lg py-6">

          {/* Mobile logo */}
          <div className="lg:hidden text-center mb-6">
            <div className="w-14 h-14 rounded-xl mx-auto mb-2 flex items-center justify-center font-black text-xl"
              style={{ background: BLUE, color: '#fff' }}>PT</div>
            <p className="font-bold text-sm" style={{ color: BLUE }}>Portail de Recrutement</p>
          </div>

          <div className="mb-5">
            <h2 className="text-xl font-extrabold" style={{ color: BLUE }}>{t('auth.register.title')}</h2>
            <p className="text-gray-400 text-xs mt-1">{t('auth.register.step', { current: step, total: 3 })} — {STEP_LABELS[step - 1]}</p>
          </div>

          {/* Step dots */}
          <div className="flex items-center justify-center gap-0 mb-6">
            {[1,2,3].map(s => (
              <React.Fragment key={s}>
                <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300"
                  style={{
                    background: step > s ? '#22c55e' : step === s ? BLUE : '#e5e7eb',
                    color: step >= s ? '#fff' : '#9ca3af',
                    boxShadow: step === s ? '0 0 0 4px rgba(27,43,122,.15)' : 'none',
                  }}>
                  {step > s ? '✓' : s}
                </div>
                {s < 3 && <div className="w-8 h-0.5 rounded transition-all duration-300" style={{ background: step > s ? BLUE : '#e5e7eb' }}/>}
              </React.Fragment>
            ))}
          </div>

          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleSubmit}>

            {/* ── Step 1 ── */}
            {step === 1 && (
              <div className="space-y-4">
                {sectionTitle(t('auth.register.steps.identity'))}
                <div className="grid grid-cols-2 gap-3">
                  <div><label className={LBL} style={{ color: BLUE }}>{t('auth.register.fields.lastName')} *</label><input name="lastName"  value={form.lastName}  onChange={set} placeholder="Ben Salah" required className={INP}/></div>
                  <div><label className={LBL} style={{ color: BLUE }}>{t('auth.register.fields.firstName')} *</label><input name="firstName" value={form.firstName} onChange={set} placeholder="Mohamed"  required className={INP}/></div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><label className={LBL} style={{ color: BLUE }}>{t('auth.register.fields.cin')}</label><input name="cin" value={form.cin} onChange={set} placeholder="12345678" maxLength={8} className={INP}/></div>
                  <div className="col-span-2">
                    <label className={LBL} style={{ color: BLUE }}>{t('auth.register.fields.nameArabic')}</label>
                    <input name="nameArabic" value={form.nameArabic} onChange={set} dir="rtl"
                      placeholder="كما هو مدوّن في بطاقة التعريف الوطنية" className={INP}
                      style={{ fontFamily: 'Arial, sans-serif' }} />
                    <p className="text-[10px] text-gray-400 mt-1">{t('auth.register.fields.nameArabicHint')}</p>
                  </div>
                  <div><label className={LBL} style={{ color: BLUE }}>{t('auth.register.fields.dateOfBirth')}</label><input type="date" name="dateOfBirth" value={form.dateOfBirth} onChange={set} className={INP}/></div>
                </div>
                {sectionTitle(t('nav.apply'))}
                <div><label className={LBL} style={{ color: BLUE }}>{t('auth.register.fields.email')} *</label><input type="email" name="email" value={form.email} onChange={set} placeholder="mohamed.bensalah@email.com" required className={INP}/></div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={LBL} style={{ color: BLUE }}>{t('auth.register.fields.password')} *</label>
                    <div className="relative"><input type={showPwd ? 'text' : 'password'} name="password" value={form.password} onChange={set} placeholder="••••••••" required className={`${INP} pr-10`} autoComplete="new-password"/>
                      <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" onClick={()=>setShowPwd(!showPwd)}>{showPwd?<EyeOff className="h-4 w-4"/>:<Eye className="h-4 w-4"/>}</button>
                    </div>
                  </div>
                  <div>
                    <label className={LBL} style={{ color: BLUE }}>{t('auth.register.fields.confirmPassword')} *</label>
                    <div className="relative"><input type={showCPwd ? 'text' : 'password'} name="confirmPassword" value={form.confirmPassword} onChange={set} placeholder="••••••••" required className={`${INP} pr-10`} autoComplete="new-password"/>
                      <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" onClick={()=>setShowCPwd(!showCPwd)}>{showCPwd?<EyeOff className="h-4 w-4"/>:<Eye className="h-4 w-4"/>}</button>
                    </div>
                  </div>
                </div>
                {form.password && (
                  <div className="flex flex-wrap gap-4">
                    {pwdReqs.map((r, i) => (
                      <div key={i} className="flex items-center gap-1.5 text-xs">
                        <CheckCircle className={`h-3.5 w-3.5 ${r.met ? 'text-green-500' : 'text-gray-300'}`}/>
                        <span className={r.met ? 'text-green-600' : 'text-gray-400'}>{r.text}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ── Step 2 ── */}
            {step === 2 && (
              <div className="space-y-4">
                {sectionTitle(t('auth.register.steps.contact'))}
                <div>
                  <label className={LBL} style={{ color: BLUE }}>{t('auth.register.fields.phone')}</label>
                  <div className="flex gap-2">
                    <div className="px-3 py-3 border-2 border-gray-200 rounded-xl text-sm font-semibold text-gray-600 bg-gray-50 whitespace-nowrap">🇹🇳 +216</div>
                    <input type="tel" name="phone" value={form.phone} onChange={set} placeholder="XX XXX XXX" className={`${INP} flex-1`}/>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><label className={LBL} style={{ color: BLUE }}>{t('auth.register.fields.region')} *</label>
                    <select name="gouvernorat" value={form.gouvernorat} onChange={set} className={SEL}>
                      <option value="">— Sélectionner —</option>
                      {GOUVERNORATS.map(g => <option key={g}>{g}</option>)}
                    </select>
                  </div>
                  <div><label className={LBL} style={{ color: BLUE }}>{t('auth.register.fields.city')}</label><input name="ville" value={form.ville} onChange={set} placeholder="Ex: La Marsa…" className={INP}/></div>
                </div>
                <div><label className={LBL} style={{ color: BLUE }}>{t('auth.register.fields.postalAddress')}</label><input name="adresse" value={form.adresse} onChange={set} placeholder="Rue, numéro, code postal…" className={INP}/></div>
                <div><label className={LBL} style={{ color: BLUE }}>{t('auth.register.fields.currentSituation')}</label>
                  <select name="situationActuelle" value={form.situationActuelle} onChange={set} className={SEL}>
                    <option value="">— Sélectionner —</option>
                    {SITUATIONS.map(([v,l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                </div>
              </div>
            )}

            {/* ── Step 3 ── */}
            {step === 3 && (
              <div className="space-y-4">
                {sectionTitle(t('auth.register.steps.profile'))}
                <div className="grid grid-cols-2 gap-3">
                  <div><label className={LBL} style={{ color: BLUE }}>{t('auth.register.fields.education')}</label>
                    <select name="education" value={form.education} onChange={set} className={SEL}>
                      <option value="">— Sélectionner —</option>
                      {EDUCATION.map(([v,l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                  </div>
                  <div><label className={LBL} style={{ color: BLUE }}>{t('auth.register.fields.diploma')}</label><input name="diplome" value={form.diplome} onChange={set} placeholder="Ex: Licence informatique…" className={INP}/></div>
                </div>
                {sectionTitle(t('auth.register.fields.experience') + ' & ' + t('auth.register.fields.skills'))}
                <div className="grid grid-cols-2 gap-3">
                  <div><label className={LBL} style={{ color: BLUE }}>{t('auth.register.fields.experience')}</label>
                    <select name="experience" value={form.experience} onChange={set} className={SEL}>
                      <option value="">— Sélectionner —</option>
                      {EXPERIENCE.map(([v,l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                  </div>
                  <div><label className={LBL} style={{ color: BLUE }}>{t('auth.register.fields.domain')}</label>
                    <select name="domaine" value={form.domaine} onChange={set} className={SEL}>
                      <option value="">— Sélectionner —</option>
                      {DOMAINES.map(d => <option key={d}>{d}</option>)}
                    </select>
                  </div>
                </div>
                <div>
                  <label className={LBL} style={{ color: BLUE }}>{t('auth.register.fields.skills')}</label>
                  <input name="skills" value={form.skills} onChange={set} placeholder="Ex: Excel, Python, Service client…" className={INP}/>
                  <p className="text-[11px] text-gray-400 mt-1">{t('auth.register.fields.skillsHint')}</p>
                </div>
                <div className="bg-yellow-50 border border-yellow-200 rounded-xl px-4 py-3 text-xs text-yellow-800">
                  {t('auth.register.disclaimer')}
                </div>
              </div>
            )}

            {/* ── Nav buttons ── */}
            <div className="flex gap-3 mt-6 pt-5 border-t border-gray-100">
              {step > 1 && (
                <button type="button" onClick={prev}
                  className="flex-1 py-3 rounded-xl font-semibold text-sm border-2 transition-all hover:bg-gray-50 flex items-center justify-center"
                  style={{ borderColor: BLUE, color: BLUE }}>
                  {t('common.previous')}
                </button>
              )}
              {step < 3 ? (
                <button key="next-btn" type="button" onClick={next}
                  className="flex-1 py-3 rounded-xl font-bold text-sm transition-opacity hover:opacity-90 flex items-center justify-center"
                  style={{ background: BLUE, color: '#fff' }}>
                  {t('common.next')}
                </button>
              ) : (
                <button key="submit-btn" type="submit" disabled={loading}
                  className="flex-1 py-3 rounded-xl font-extrabold text-sm transition-opacity hover:opacity-90 flex items-center justify-center gap-2 disabled:opacity-60"
                  style={{ background: YELLOW, color: BLUE_DARK }}>
                  {loading ? <><Loader2 className="h-4 w-4 animate-spin"/>{t('auth.register.submitting')}</> : t('auth.register.submit')}
                </button>
              )}
            </div>
          </form>

          <div className="text-center text-sm text-gray-500 mt-5">
            {t('auth.register.alreadyHaveAccount')}{' '}
            <Link to="/login" className="font-semibold hover:underline" style={{ color: BLUE }}>{t('auth.register.login')}</Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
