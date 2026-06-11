/**
 * JobCreationPage.jsx — Formulaire Création Bلاغ مناظرة
 * Portail Recrutement — الديوان الوطني للبريد التونسي
 * Adapté au vrai processus de مناظرة خارجية بالملفات
 */
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { jobService } from '../../services/api';
import {
  ArrowLeft, Save, Send, Plus, X,
  FileText, MapPin, Users, GraduationCap,
  Calendar, AlertCircle, CheckCircle, Loader2,
  Briefcase, Banknote, Info, Star, Tag
} from 'lucide-react';
import { toast } from 'sonner';

const BLUE   = '#1B2B7A';
const YELLOW = '#FFD100';

// ── Données البريد التونسي (issues des vrais bلاغات) ──────────────────────
const GOUVERNORATS = [
  'Tunis','Ariana','Ben Arous','Manouba','Nabeul','Zaghouan','Bizerte',
  'Béja','Jendouba','Kef','Siliana','Sousse','Monastir','Mahdia','Sfax',
  'Kairouan','Kasserine','Sidi Bouzid','Gabès','Médenine','Tataouine',
  'Gafsa','Tozeur','Kébili','كامل تراب الجمهورية'
];

const CONTRACT_TYPES = [
  { val:'Titulaire',           label:'رسمي (Titulaire)',               desc:'منصب دائم في الوظيفة العمومية' },
  { val:'Contractuel',         label:'متعاقد (Contractuel)',            desc:'عقد عمل محدد الشروط' },
  { val:'CDD',                 label:'عقد محدد المدة (CDD)',            desc:'عقد لمدة محددة' },
  { val:'Stage PFE',           label:'تربص إجازة (Stage PFE)',          desc:'تربص نهاية الدراسة' },
  { val:'Stage Professionnel', label:'تربص مهني (Stage Professionnel)', desc:'تربص في إطار تكوين مهني' },
  { val:'Temps partiel',       label:'وقت جزئي (Temps partiel)',        desc:'عمل بدوام جزئي' },
];

const EDUCATION_LEVELS = [
  { val:'Bac',              label:'بكالوريا (4ème secondaire)',           min:'Bac' },
  { val:'Bac',              label:'سنة ثالثة ثانوي (3ème secondaire)',    min:'Bac' },
  { val:'Bac+2',            label:'Bac+2 (ISET, BTS)',                    min:'Bac+2' },
  { val:'Bac+3',            label:'إجازة / Licence (Bac+3)',              min:'Bac+3' },
  { val:'Bac+5',            label:'ماجستير / مهندس (Bac+5)',             min:'Bac+5' },
  { val:'Doctorat',         label:'دكتوراه (Doctorat)',                   min:'Doctorat' },
];

const SPECIALIZATIONS = [
  'علوم التصرف وإدارة الأعمال',
  'قانون خاص',
  'محاسبة ومالية',
  'تسويق',
  'موارد بشرية',
  'إعلامية وأنظمة المعلومات',
  'شبكات واتصالات',
  'هندسة صناعية',
  'صيانة إعلامية',
  'خدمات بريدية وتوزيع',
  'سياقة وتوزيع (مع رخصة السياقة)',
  'أمن وحراسة',
  'اتصال وعلاقات عامة',
  'تدقيق ورقابة',
  'إحصاء وتحليل بيانات',
];

const EXPERIENCE_LEVELS = [
  { val:'Débutant',        label:'بدون خبرة (Débutant)' },
  { val:'Junior (1-3 ans)',label:'Junior — 1 إلى 3 سنوات' },
  { val:'Confirmé (3-5 ans)',label:'Confirmé — 3 إلى 5 سنوات' },
  { val:'Senior (5+ ans)', label:'Senior — أكثر من 5 سنوات' },
];

// ── Component ──────────────────────────────────────────────────────────────────
const LBL = ({ children, required }) => (
  <label className="block text-xs font-bold mb-1.5" style={{ color: BLUE }}>
    {children}{required && <span className="text-red-500 ml-1">*</span>}
  </label>
);

const INP  = "w-full px-3 py-2.5 text-sm border-2 border-gray-200 rounded-xl outline-none focus:border-blue-700 bg-gray-50 text-gray-900 transition-all";
const SEL  = "w-full px-3 py-2.5 text-sm border-2 border-gray-200 rounded-xl outline-none focus:border-blue-700 bg-white text-gray-900 appearance-none transition-all";
const AREA = "w-full px-3 py-2.5 text-sm border-2 border-gray-200 rounded-xl outline-none focus:border-blue-700 bg-gray-50 text-gray-900 resize-none transition-all";

const Section = ({ num, title, subtitle, children }) => (
  <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
    <div className="px-5 py-4 border-b border-gray-100" style={{ background:'rgba(27,43,122,.04)' }}>
      <div className="flex items-center gap-3">
        <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-black"
          style={{ background: YELLOW, color: BLUE }}>{num}</div>
        <div>
          <h2 className="font-extrabold text-sm" style={{ color: BLUE }}>{title}</h2>
          {subtitle && <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>}
        </div>
      </div>
    </div>
    <div className="p-5 space-y-4">{children}</div>
  </div>
);

const DocCheck = ({ id, label, subLabel, checked, onChange, required }) => (
  <label className={`flex items-start gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all ${
    checked ? 'border-blue-400 bg-blue-50' : 'border-gray-200 bg-gray-50 hover:border-blue-300'
  }`}>
    <input type="checkbox" checked={checked} onChange={e => onChange(id, e.target.checked)}
      className="mt-0.5 h-4 w-4 accent-blue-700 flex-shrink-0" />
    <div>
      <p className="text-sm font-semibold text-gray-800">
        {label}
        {required && <span className="ml-1 text-[10px] bg-red-100 text-red-700 px-1.5 rounded-full">إلزامي</span>}
      </p>
      {subLabel && <p className="text-xs text-gray-400 mt-0.5">{subLabel}</p>}
    </div>
  </label>
);

// ── Main Component ─────────────────────────────────────────────────────────────
const JobCreationPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [errors,     setErrors]     = useState({});

  const [form, setForm] = useState({
    // ── Section 1: Identité du poste ──
    title:           '',
    referenceNumber: '',
    company:         user?.company || 'الديوان الوطني للبريد التونسي',
    contestType:     'Dossiers + Écrit + Oral',
    isUrgent:        false,

    // ── Section 2: Conditions de participation ──
    type:             'Titulaire',
    education:        'Bac+3',
    specialization:   '',
    experience:       'Débutant',
    ageLimit:         35,
    numberOfPositions: 1,

    // ── Section 3: Localisation ──
    location:           'Tunis',
    targetGovernorates: [],

    // ── Section 4: Rémunération ──
    salaryMin: '',
    salaryMax: '',

    // ── Section 5: Description & conditions ──
    description:  '',
    requirements: '',
    skills:       [],

    // ── Section 6: Documents requis ──
    requiredDocuments: {
      cin:           true,
      gradeReport:   true,
      schoolCert:    true,
      drivingLicense:false,
      cv:            false,
      criminalRecord:false,
      birthCert:     false,
    },

    // ── Section 7: Dates ──
    applicationDeadline: '',
    startDate:           '',
  });

  const [skillInput, setSkillInput] = useState('');

  // ── Helpers ───────────────────────────────────────────────────────────────
  const set = (key, val) => {
    setForm(p => ({ ...p, [key]: val }));
    if (errors[key]) setErrors(p => ({ ...p, [key]: null }));
  };

  const setDoc = (docKey, val) => {
    setForm(p => ({
      ...p,
      requiredDocuments: { ...p.requiredDocuments, [docKey]: val }
    }));
  };

  const toggleGov = (g) => {
    setForm(p => {
      const arr = p.targetGovernorates.includes(g)
        ? p.targetGovernorates.filter(x => x !== g)
        : [...p.targetGovernorates, g];
      return { ...p, targetGovernorates: arr };
    });
  };

  const addSkill = () => {
    const s = skillInput.trim();
    if (s && !form.skills.includes(s)) {
      set('skills', [...form.skills, s]);
      setSkillInput('');
    }
  };

  const rmSkill = (s) => set('skills', form.skills.filter(x => x !== s));

  // ── Validation ───────────────────────────────────────────────────────────
  const validate = () => {
    const e = {};
    if (!form.title.trim())       e.title       = 'عنوان المنصب إلزامي';
    if (!form.type)               e.type        = 'نوع الانتداب إلزامي';
    if (!form.education)          e.education   = 'المستوى التعليمي إلزامي';
    if (!form.location)           e.location    = 'الموقع إلزامي';
    if (!form.description.trim()) e.description = 'وصف المنصب إلزامي';
    if (form.description.trim().length < 50) e.description = 'الوصف يجب أن يحتوي على 50 حرفاً على الأقل';
    if (!form.applicationDeadline) e.applicationDeadline = 'آخر أجل للتسجيل إلزامي';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  // ── Submit ────────────────────────────────────────────────────────────────
  const handleSubmit = async (asDraft = false) => {
    if (!asDraft && !validate()) {
      toast.error('يرجى تصحيح الأخطاء قبل النشر');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title:            form.title,
        company:          form.company,
        location:         form.location,
        type:             form.type,
        education:        form.education,
        experience:       form.experience,
        description:      form.description,
        requirements:     form.requirements,
        skills:           form.skills,
        salaryMin:        form.salaryMin ? Number(form.salaryMin) : undefined,
        salaryMax:        form.salaryMax ? Number(form.salaryMax) : undefined,
        currency:         'TND',
        salary:           form.salaryMin && form.salaryMax
                            ? `${form.salaryMin}–${form.salaryMax} TND/mois`
                            : undefined,
        applicationDeadline: form.applicationDeadline || undefined,
        startDate:        form.startDate || undefined,
        urgent:           form.isUrgent,
        status:           asDraft ? 'draft' : 'active',
        remote:           'Non',
        // Champs البريد التونسي
        referenceNumber:   form.referenceNumber || undefined,
        numberOfPositions: Number(form.numberOfPositions) || 1,
        ageLimit:          Number(form.ageLimit) || 35,
        specialization:    form.specialization || undefined,
        targetGovernorates:form.targetGovernorates,
        requiredDocuments: form.requiredDocuments,
        contestType:       form.contestType,
        tags:              [form.type, form.education, form.location].filter(Boolean),
      };

      const res = await jobService.createJob(payload);
      if (res.success) {
        toast.success(asDraft ? 'البلاغ محفوظ كمسودة' : 'تم نشر البلاغ — في انتظار مراجعة الإدارة');
        navigate('/recruiter/jobs');
      } else {
        toast.error(res.message || 'خطأ في الحفظ');
      }
    } catch (err) {
      toast.error(err.message || 'خطأ غير متوقع');
    } finally {
      setSubmitting(false);
    }
  };

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-50">

      {/* Header */}
      <div style={{ background:`linear-gradient(135deg,#0f1c56,${BLUE})` }} className="py-6 px-4">
        <div className="max-w-3xl mx-auto">
          <button onClick={() => navigate('/recruiter/jobs')}
            className="flex items-center gap-2 text-blue-200 hover:text-white mb-4 text-sm transition-colors">
            <ArrowLeft className="h-4 w-4" />العودة لقائمة البلاغات
          </button>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center font-black text-lg"
              style={{ background: YELLOW, color: BLUE }}>PT</div>
            <div>
              <h1 className="text-xl font-extrabold text-white">نشر بلاغ مناظرة جديد</h1>
              <p className="text-blue-200 text-xs mt-0.5">
                الديوان الوطني للبريد — مناظرة خارجية بالملفات
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Moderation notice */}
      <div className="bg-yellow-50 border-b border-yellow-200 px-4 py-2.5">
        <div className="max-w-3xl mx-auto flex items-center gap-2 text-xs text-yellow-800">
          <Info className="h-4 w-4 flex-shrink-0" />
          <span>البلاغ بعد نشره سيخضع لمراجعة الإدارة قبل ظهوره للعموم. يمكن حفظه كمسودة في انتظار الاكتمال.</span>
        </div>
      </div>

      <form onSubmit={e => { e.preventDefault(); handleSubmit(false); }}
        className="max-w-3xl mx-auto px-4 py-6 space-y-5">

        {/* ══ 1 — هوية البلاغ ══ */}
        <Section num="1" title="هوية البلاغ — Identité du poste"
          subtitle="المعلومات الأساسية للبلاغ الرسمي">

          <div>
            <LBL required>عنوان المنصب / Titre du poste</LBL>
            <input value={form.title} onChange={e => set('title', e.target.value)} dir="rtl"
              placeholder="مثال: عون بريد — نافذة وخدمة الزبائن"
              className={`${INP} ${errors.title ? 'border-red-400' : ''}`} />
            {errors.title && <p className="text-xs text-red-500 mt-1">{errors.title}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <LBL>رقم البلاغ (Référence)</LBL>
              <input value={form.referenceNumber} onChange={e => set('referenceNumber', e.target.value)}
                placeholder="Poste/2025/01" className={INP} />
              <p className="text-[10px] text-gray-400 mt-1">مرجع البلاغ الرسمي (اختياري)</p>
            </div>
            <div>
              <LBL required>المؤسسة</LBL>
              <input value={form.company} onChange={e => set('company', e.target.value)} dir="rtl"
                className={INP} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <LBL>نوع المناظرة</LBL>
              <select value={form.contestType} onChange={e => set('contestType', e.target.value)} className={SEL}>
                <option value="Dossiers + Écrit + Oral">ملفات + كتابي + شفاهي</option>
                <option value="Dossiers + Oral">ملفات + شفاهي فقط</option>
                <option value="Dossiers seulement">ملفات فقط</option>
              </select>
            </div>
            <div className="flex items-end">
              <label className="flex items-center gap-3 p-3 rounded-xl border-2 border-gray-200 cursor-pointer hover:border-yellow-400 w-full transition-all">
                <input type="checkbox" checked={form.isUrgent} onChange={e => set('isUrgent', e.target.checked)}
                  className="h-4 w-4 accent-red-600" />
                <div>
                  <p className="text-sm font-bold text-red-600">⚡ بلاغ عاجل</p>
                  <p className="text-[10px] text-gray-400">يظهر في أعلى نتائج البحث</p>
                </div>
              </label>
            </div>
          </div>
        </Section>

        {/* ══ 2 — شروط الترشح ══ */}
        <Section num="2" title="شروط الترشح — Conditions de candidature"
          subtitle="المستوى المطلوب، الاختصاص، عدد الخطط والسن الأقصى">

          <div className="grid grid-cols-2 gap-3">
            <div>
              <LBL required>نوع الانتداب</LBL>
              <select value={form.type} onChange={e => set('type', e.target.value)}
                className={`${SEL} ${errors.type ? 'border-red-400' : ''}`}>
                <option value="">اختر نوع الانتداب...</option>
                {CONTRACT_TYPES.map(t => (
                  <option key={t.val} value={t.val}>{t.label}</option>
                ))}
              </select>
              {form.type && (
                <p className="text-[10px] text-gray-400 mt-1">
                  {CONTRACT_TYPES.find(t => t.val === form.type)?.desc}
                </p>
              )}
            </div>
            <div>
              <LBL required>المستوى التعليمي المطلوب</LBL>
              <select value={form.education} onChange={e => set('education', e.target.value)}
                className={`${SEL} ${errors.education ? 'border-red-400' : ''}`}>
                {EDUCATION_LEVELS.map((e, i) => (
                  <option key={i} value={e.val}>{e.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <LBL>الاختصاص المطلوب (Spécialisation)</LBL>
            <select value={form.specialization} onChange={e => set('specialization', e.target.value)} className={SEL}>
              <option value="">كامل الاختصاصات / غير محدد</option>
              {SPECIALIZATIONS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <div className="mt-2">
              <input value={form.specialization} onChange={e => set('specialization', e.target.value)}
                placeholder="أو اكتب الاختصاص يدوياً..." className={INP} dir="rtl" />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <LBL>مستوى الخبرة</LBL>
              <select value={form.experience} onChange={e => set('experience', e.target.value)} className={SEL}>
                {EXPERIENCE_LEVELS.map(l => (
                  <option key={l.val} value={l.val}>{l.label}</option>
                ))}
              </select>
            </div>
            <div>
              <LBL required>عدد الخطط المعروضة</LBL>
              <input type="number" min="1" max="9999"
                value={form.numberOfPositions} onChange={e => set('numberOfPositions', e.target.value)}
                className={INP} />
              <p className="text-[10px] text-gray-400 mt-1">عدد المناصب المُنتدبة</p>
            </div>
            <div>
              <LBL>الحد الأقصى للسن</LBL>
              <input type="number" min="18" max="65"
                value={form.ageLimit} onChange={e => set('ageLimit', e.target.value)}
                className={INP} />
              <p className="text-[10px] text-gray-400 mt-1">سنة كاملة في غرة جانفي</p>
            </div>
          </div>
        </Section>

        {/* ══ 3 — الجهة الجغرافية ══ */}
        <Section num="3" title="الجهة الجغرافية — Localisation"
          subtitle="الولاية الرئيسية ومراكز الترشح المستهدفة">

          <div>
            <LBL required>الولاية الرئيسية</LBL>
            <select value={form.location} onChange={e => set('location', e.target.value)}
              className={`${SEL} ${errors.location ? 'border-red-400' : ''}`}>
              <option value="كامل تراب الجمهورية">كامل تراب الجمهورية</option>
              {GOUVERNORATS.filter(g => g !== 'كامل تراب الجمهورية').map(g => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>

          <div>
            <LBL>مراكز الترشح / الولايات المستهدفة (اختياري)</LBL>
            <p className="text-xs text-gray-500 mb-2">اختر الولايات التي يُستهدف بها هذا البلاغ</p>
            <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto p-2 border-2 border-gray-200 rounded-xl bg-gray-50">
              {GOUVERNORATS.map(g => (
                <button key={g} type="button"
                  onClick={() => toggleGov(g)}
                  className={`text-xs px-2.5 py-1 rounded-full border font-medium transition-all ${
                    form.targetGovernorates.includes(g)
                      ? 'text-white border-transparent'
                      : 'bg-white text-gray-600 border-gray-200 hover:border-blue-400'
                  }`}
                  style={form.targetGovernorates.includes(g) ? { background: BLUE } : {}}>
                  {g}
                </button>
              ))}
            </div>
            {form.targetGovernorates.length > 0 && (
              <p className="text-xs text-blue-700 mt-1">{form.targetGovernorates.length} ولاية مختارة</p>
            )}
          </div>
        </Section>

        {/* ══ 4 — الأجر ══ */}
        <Section num="4" title="الأجر — Rémunération (TND)"
          subtitle="يُعبَّر عنه بالدينار التونسي شهرياً">

          <div className="grid grid-cols-2 gap-3">
            <div>
              <LBL>الحد الأدنى (TND/شهر)</LBL>
              <input type="number" min="0" value={form.salaryMin}
                onChange={e => set('salaryMin', e.target.value)}
                placeholder="800" className={INP} />
            </div>
            <div>
              <LBL>الحد الأقصى (TND/شهر)</LBL>
              <input type="number" min="0" value={form.salaryMax}
                onChange={e => set('salaryMax', e.target.value)}
                placeholder="1200" className={INP} />
            </div>
          </div>
          <p className="text-xs text-gray-400">اتركه فارغاً إذا كان الأجر حسب سلم الوظيفة العمومية</p>
        </Section>

        {/* ══ 5 — وصف المنصب والشروط ══ */}
        <Section num="5" title="وصف المنصب والشروط — Description"
          subtitle="المهام، شروط المشاركة، المعطيات التفصيلية">

          <div>
            <LBL required>وصف المنصب والمهام</LBL>
            <textarea rows={5} value={form.description}
              onChange={e => set('description', e.target.value)} dir="rtl"
              placeholder="صف المهام الرئيسية للمنصب، الأنشطة اليومية، والمسؤوليات..."
              className={`${AREA} ${errors.description ? 'border-red-400' : ''}`} />
            <div className="flex justify-between mt-1">
              {errors.description && <p className="text-xs text-red-500">{errors.description}</p>}
              <p className="text-[10px] text-gray-400 ml-auto">{form.description.length}/5000</p>
            </div>
          </div>

          <div>
            <LBL>شروط المشاركة التفصيلية</LBL>
            <textarea rows={4} value={form.requirements}
              onChange={e => set('requirements', e.target.value)} dir="rtl"
              placeholder={"مثال:\n- أن يكون المترشح تونسي الجنسية متمتعاً بحقوقه المدنية\n- أن لا يتجاوز السن 35 سنة\n- حامل شهادة الإجازة في الاختصاص المطلوب"}
              className={AREA} />
            <p className="text-[10px] text-gray-400 mt-1">سطر جديد لكل شرط — ستظهر كقائمة منقطة</p>
          </div>

          <div>
            <LBL>الكفاءات والمهارات المطلوبة</LBL>
            <div className="flex gap-2 mb-2">
              <input value={skillInput} onChange={e => setSkillInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addSkill())}
                placeholder="اكتب مهارة ثم Enter..." dir="rtl"
                className={`${INP} flex-1`} />
              <button type="button" onClick={addSkill}
                className="px-4 py-2 rounded-xl text-sm font-bold text-white transition-opacity hover:opacity-90"
                style={{ background: BLUE }}>
                <Plus className="h-4 w-4" />
              </button>
            </div>
            {form.skills.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {form.skills.map(s => (
                  <span key={s} className="flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-medium"
                    style={{ background:'rgba(27,43,122,.1)', color: BLUE }}>
                    {s}
                    <button type="button" onClick={() => rmSkill(s)} className="hover:opacity-60">
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </Section>

        {/* ══ 6 — الوثائق المطلوبة ══ */}
        <Section num="6" title="الوثائق المطلوبة من المترشح"
          subtitle="حدّد الوثائق التي يجب على المترشح رفعها إلكترونياً">

          <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-xs text-blue-800">
            📋 وثائق الملف الرسمية للمناظرة الخارجية بالديوان الوطني للبريد
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <DocCheck id="cin"    label="بطاقة التعريف الوطنية" subLabel="الواجهة الأمامية فقط (PNG/JPG/PDF)"
              checked={form.requiredDocuments.cin}    onChange={setDoc} required />
            <DocCheck id="gradeReport" label="بطاقة أعداد المعدل السنوي" subLabel="في المستوى المطلوب للمناظرة"
              checked={form.requiredDocuments.gradeReport} onChange={setDoc} required />
            <DocCheck id="schoolCert" label="الشهادة المدرسية" subLabel="نسخة من الشهادة في المستوى المطلوب"
              checked={form.requiredDocuments.schoolCert} onChange={setDoc} required />
            <DocCheck id="drivingLicense" label="رخصة السياقة" subLabel="الواجهة الأمامية فقط (مطلوبة لخطط التوزيع)"
              checked={form.requiredDocuments.drivingLicense} onChange={setDoc} />
            <DocCheck id="cv" label="السيرة الذاتية (CV)" subLabel="PDF أو Word — ينصح بها"
              checked={form.requiredDocuments.cv} onChange={setDoc} />
            <DocCheck id="criminalRecord" label="السوابق العدلية" subLabel="عدد 3 — لا يتجاوز 3 أشهر"
              checked={form.requiredDocuments.criminalRecord} onChange={setDoc} />
            <DocCheck id="birthCert" label="مضمون الولادة" subLabel="لا يتجاوز تاريخ تسلمه 3 أشهر"
              checked={form.requiredDocuments.birthCert} onChange={setDoc} />
          </div>
        </Section>

        {/* ══ 7 — التواريخ ══ */}
        <Section num="7" title="التواريخ المهمة — Dates clés"
          subtitle="آخر أجل للتسجيل وتاريخ الالتحاق بالعمل">

          <div className="grid grid-cols-2 gap-3">
            <div>
              <LBL required>آخر أجل قبول الترشحات</LBL>
              <input type="date" value={form.applicationDeadline}
                min={new Date().toISOString().split('T')[0]}
                onChange={e => set('applicationDeadline', e.target.value)}
                className={`${INP} ${errors.applicationDeadline ? 'border-red-400' : ''}`} />
              {errors.applicationDeadline && (
                <p className="text-xs text-red-500 mt-1">{errors.applicationDeadline}</p>
              )}
            </div>
            <div>
              <LBL>تاريخ الالتحاق بالعمل (تقديري)</LBL>
              <input type="date" value={form.startDate}
                min={new Date().toISOString().split('T')[0]}
                onChange={e => set('startDate', e.target.value)}
                className={INP} />
            </div>
          </div>
        </Section>

        {/* ══ Résumé avant soumission ══ */}
        {form.title && (
          <div className="bg-white rounded-2xl border-2 border-blue-100 p-5">
            <h3 className="font-extrabold text-sm mb-4 flex items-center gap-2" style={{ color: BLUE }}>
              <CheckCircle className="h-5 w-5" />ملخص البلاغ
            </h3>
            <div className="grid grid-cols-2 gap-2 text-xs text-gray-600">
              {[
                { l:'العنوان',            v: form.title },
                { l:'نوع الانتداب',       v: form.type },
                { l:'المستوى',            v: form.education },
                { l:'عدد الخطط',          v: form.numberOfPositions },
                { l:'الحد الأقصى للسن',   v: `${form.ageLimit} سنة` },
                { l:'الموقع',             v: form.location },
                { l:'آخر أجل',           v: form.applicationDeadline || '—' },
                { l:'نوع المناظرة',       v: form.contestType },
              ].map(item => (
                <div key={item.l} className="bg-gray-50 rounded-lg px-3 py-2">
                  <p className="text-[10px] text-gray-400">{item.l}</p>
                  <p className="font-semibold truncate">{item.v || '—'}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ══ Actions ══ */}
        <div className="flex flex-col sm:flex-row gap-3 pb-6">
          <button type="button"
            onClick={() => handleSubmit(true)}
            disabled={submitting}
            className="flex-1 py-3 rounded-2xl text-sm font-bold border-2 flex items-center justify-center gap-2 transition-all hover:bg-gray-50 disabled:opacity-50"
            style={{ borderColor: BLUE, color: BLUE }}>
            <Save className="h-4 w-4" />حفظ كمسودة
          </button>
          <button type="submit"
            disabled={submitting}
            className="flex-1 py-3 rounded-2xl text-sm font-extrabold flex items-center justify-center gap-2 text-white transition-opacity hover:opacity-90 disabled:opacity-50"
            style={{ background: BLUE }}>
            {submitting
              ? <><Loader2 className="h-4 w-4 animate-spin" />جارٍ النشر...</>
              : <><Send className="h-4 w-4" />نشر البلاغ للمراجعة</>
            }
          </button>
        </div>

        <div className="text-center text-xs text-gray-400 pb-2">
          ⚠️ بعد النشر يخضع البلاغ لمراجعة الإدارة قبل ظهوره للعموم — (moderationStatus: pending)
        </div>
      </form>
    </div>
  );
};

export default JobCreationPage;
