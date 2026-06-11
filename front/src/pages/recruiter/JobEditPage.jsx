import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { jobService } from '../../services/api';
import { ArrowLeft, Save, Send, Plus, X, Info, CheckCircle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

const BLUE   = '#1B2B7A';
const YELLOW = '#FFD100';

const GOUVERNORATS = [
  'Tunis','Ariana','Ben Arous','Manouba','Nabeul','Zaghouan','Bizerte',
  'Béja','Jendouba','Kef','Siliana','Sousse','Monastir','Mahdia','Sfax',
  'Kairouan','Kasserine','Sidi Bouzid','Gabès','Médenine','Tataouine',
  'Gafsa','Tozeur','Kébili','كامل تراب الجمهورية'
];

const CONTRACT_TYPES = [
  { val:'Titulaire',           label:'رسمي (Titulaire)' },
  { val:'Contractuel',         label:'متعاقد (Contractuel)' },
  { val:'CDD',                 label:'عقد محدد المدة (CDD)' },
  { val:'Stage PFE',           label:'تربص إجازة (Stage PFE)' },
  { val:'Stage Professionnel', label:'تربص مهني (Stage Professionnel)' },
  { val:'Temps partiel',       label:'وقت جزئي (Temps partiel)' },
];

const EDUCATION_LEVELS = [
  { val:'Bac',     label:'بكالوريا (Bac)' },
  { val:'Bac+2',   label:'Bac+2 (ISET, BTS)' },
  { val:'Bac+3',   label:'إجازة / Licence (Bac+3)' },
  { val:'Bac+5',   label:'ماجستير / مهندس (Bac+5)' },
  { val:'Doctorat',label:'دكتوراه (Doctorat)' },
];

const EXPERIENCE_LEVELS = [
  { val:'Débutant',          label:'بدون خبرة (Débutant)' },
  { val:'Junior (1-3 ans)',  label:'Junior — 1 إلى 3 سنوات' },
  { val:'Confirmé (3-5 ans)',label:'Confirmé — 3 إلى 5 سنوات' },
  { val:'Senior (5+ ans)',   label:'Senior — أكثر من 5 سنوات' },
];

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

const EMPTY_FORM = {
  title:'', referenceNumber:'', company:'الديوان الوطني للبريد التونسي',
  contestType:'Dossiers + Écrit + Oral', isUrgent:false,
  type:'Titulaire', education:'Bac+3', specialization:'', experience:'Débutant',
  ageLimit:35, numberOfPositions:1, location:'Tunis', targetGovernorates:[],
  salaryMin:'', salaryMax:'', description:'', requirements:'', skills:[],
  requiredDocuments:{ cin:true, gradeReport:true, schoolCert:true, drivingLicense:false, cv:false, criminalRecord:false, birthCert:false },
  applicationDeadline:'', startDate:'', status:'active',
};

const JobEditPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm]           = useState(EMPTY_FORM);
  const [loading, setLoading]     = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors]       = useState({});
  const [skillInput, setSkillInput] = useState('');

  useEffect(() => {
    const fetchJob = async () => {
      try {
        const res = await jobService.getJobById(id);
        const j   = res.data || res.job || res;
        setForm({
          title:              j.title || '',
          referenceNumber:    j.referenceNumber || '',
          company:            j.company || 'الديوان الوطني للبريد التونسي',
          contestType:        j.contestType || 'Dossiers + Écrit + Oral',
          isUrgent:           j.urgent || false,
          type:               j.type || 'Titulaire',
          education:          j.education || 'Bac+3',
          specialization:     j.specialization || '',
          experience:         j.experience || 'Débutant',
          ageLimit:           j.ageLimit || 35,
          numberOfPositions:  j.numberOfPositions || 1,
          location:           j.location || 'Tunis',
          targetGovernorates: j.targetGovernorates || [],
          salaryMin:          j.salaryMin || '',
          salaryMax:          j.salaryMax || '',
          description:        j.description || '',
          requirements:       Array.isArray(j.requirements) ? j.requirements.join('\n') : (j.requirements || ''),
          skills:             j.skills || [],
          requiredDocuments:  j.requiredDocuments || EMPTY_FORM.requiredDocuments,
          applicationDeadline: j.applicationDeadline ? j.applicationDeadline.split('T')[0] : '',
          startDate:           j.startDate ? j.startDate.split('T')[0] : '',
          status:              j.status || 'active',
        });
      } catch (err) {
        toast.error('Impossible de charger l\'offre');
        navigate('/recruiter/jobs');
      } finally {
        setLoading(false);
      }
    };
    fetchJob();
  }, [id]);

  const set = (key, val) => {
    setForm(p => ({ ...p, [key]: val }));
    if (errors[key]) setErrors(p => ({ ...p, [key]: null }));
  };

  const setDoc = (docKey, val) =>
    setForm(p => ({ ...p, requiredDocuments: { ...p.requiredDocuments, [docKey]: val } }));

  const toggleGov = (g) =>
    setForm(p => ({
      ...p,
      targetGovernorates: p.targetGovernorates.includes(g)
        ? p.targetGovernorates.filter(x => x !== g)
        : [...p.targetGovernorates, g]
    }));

  const addSkill = () => {
    const s = skillInput.trim();
    if (s && !form.skills.includes(s)) { set('skills', [...form.skills, s]); setSkillInput(''); }
  };

  const validate = () => {
    const e = {};
    if (!form.title.trim())        e.title       = 'عنوان المنصب إلزامي';
    if (!form.description.trim())  e.description = 'وصف المنصب إلزامي';
    if (form.description.length < 50) e.description = 'الوصف يجب أن يحتوي على 50 حرفاً على الأقل';
    if (!form.applicationDeadline) e.applicationDeadline = 'آخر أجل إلزامي';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (asDraft = false) => {
    if (!asDraft && !validate()) { toast.error('يرجى تصحيح الأخطاء'); return; }
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        urgent: form.isUrgent,
        status: asDraft ? 'draft' : form.status,
        salaryMin: form.salaryMin ? Number(form.salaryMin) : undefined,
        salaryMax: form.salaryMax ? Number(form.salaryMax) : undefined,
        numberOfPositions: Number(form.numberOfPositions) || 1,
        ageLimit: Number(form.ageLimit) || 35,
      };
      const res = await jobService.updateJob(id, payload);
      if (res.success) {
        toast.success(asDraft ? 'محفوظ كمسودة' : 'تم تحديث البلاغ بنجاح ✓');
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

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <Loader2 className="h-10 w-10 animate-spin" style={{ color: BLUE }} />
    </div>
  );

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
              <h1 className="text-xl font-extrabold text-white">تعديل البلاغ</h1>
              <p className="text-blue-200 text-xs mt-0.5">الديوان الوطني للبريد — تعديل بلاغ مناظرة</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-yellow-50 border-b border-yellow-200 px-4 py-2.5">
        <div className="max-w-3xl mx-auto flex items-center gap-2 text-xs text-yellow-800">
          <Info className="h-4 w-4 flex-shrink-0" />
          <span>بعد التعديل، يخضع البلاغ مجدداً لمراجعة الإدارة قبل نشره.</span>
        </div>
      </div>

      <form onSubmit={e => { e.preventDefault(); handleSubmit(false); }}
        className="max-w-3xl mx-auto px-4 py-6 space-y-5">

        {/* 1 — هوية البلاغ */}
        <Section num="1" title="هوية البلاغ" subtitle="المعلومات الأساسية للبلاغ الرسمي">
          <div>
            <LBL required>عنوان المنصب</LBL>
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
            </div>
            <div>
              <LBL required>المؤسسة</LBL>
              <input value={form.company} onChange={e => set('company', e.target.value)} dir="rtl" className={INP} />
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
            <div>
              <LBL>الحالة</LBL>
              <select value={form.status} onChange={e => set('status', e.target.value)} className={SEL}>
                <option value="active">نشطة</option>
                <option value="draft">مسودة</option>
                <option value="paused">موقوفة</option>
                <option value="closed">مغلقة</option>
              </select>
            </div>
          </div>
          <label className="flex items-center gap-3 p-3 rounded-xl border-2 border-gray-200 cursor-pointer hover:border-yellow-400 transition-all">
            <input type="checkbox" checked={form.isUrgent} onChange={e => set('isUrgent', e.target.checked)}
              className="h-4 w-4 accent-red-600" />
            <div>
              <p className="text-sm font-bold text-red-600">⚡ بلاغ عاجل</p>
              <p className="text-[10px] text-gray-400">يظهر في أعلى نتائج البحث</p>
            </div>
          </label>
        </Section>

        {/* 2 — شروط الترشح */}
        <Section num="2" title="شروط الترشح" subtitle="المستوى المطلوب، الاختصاص، عدد الخطط والسن الأقصى">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <LBL required>نوع الانتداب</LBL>
              <select value={form.type} onChange={e => set('type', e.target.value)} className={SEL}>
                {CONTRACT_TYPES.map(t => <option key={t.val} value={t.val}>{t.label}</option>)}
              </select>
            </div>
            <div>
              <LBL required>المستوى التعليمي</LBL>
              <select value={form.education} onChange={e => set('education', e.target.value)} className={SEL}>
                {EDUCATION_LEVELS.map(e => <option key={e.val} value={e.val}>{e.label}</option>)}
              </select>
            </div>
          </div>
          <div>
            <LBL>الاختصاص المطلوب</LBL>
            <input value={form.specialization} onChange={e => set('specialization', e.target.value)}
              placeholder="مثال: علوم التصرف وإدارة الأعمال" className={INP} dir="rtl" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <LBL>مستوى الخبرة</LBL>
              <select value={form.experience} onChange={e => set('experience', e.target.value)} className={SEL}>
                {EXPERIENCE_LEVELS.map(l => <option key={l.val} value={l.val}>{l.label}</option>)}
              </select>
            </div>
            <div>
              <LBL required>عدد الخطط</LBL>
              <input type="number" min="1" value={form.numberOfPositions}
                onChange={e => set('numberOfPositions', e.target.value)} className={INP} />
            </div>
            <div>
              <LBL>الحد الأقصى للسن</LBL>
              <input type="number" min="18" max="65" value={form.ageLimit}
                onChange={e => set('ageLimit', e.target.value)} className={INP} />
            </div>
          </div>
        </Section>

        {/* 3 — الجهة الجغرافية */}
        <Section num="3" title="الجهة الجغرافية" subtitle="الولاية الرئيسية ومراكز الترشح المستهدفة">
          <div>
            <LBL required>الولاية الرئيسية</LBL>
            <select value={form.location} onChange={e => set('location', e.target.value)} className={SEL}>
              <option value="كامل تراب الجمهورية">كامل تراب الجمهورية</option>
              {GOUVERNORATS.filter(g => g !== 'كامل تراب الجمهورية').map(g => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>
          <div>
            <LBL>الولايات المستهدفة (اختياري)</LBL>
            <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto p-2 border-2 border-gray-200 rounded-xl bg-gray-50">
              {GOUVERNORATS.map(g => (
                <button key={g} type="button" onClick={() => toggleGov(g)}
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

        {/* 4 — الأجر */}
        <Section num="4" title="الأجر (TND)" subtitle="يُعبَّر عنه بالدينار التونسي شهرياً">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <LBL>الحد الأدنى (TND/شهر)</LBL>
              <input type="number" min="0" value={form.salaryMin}
                onChange={e => set('salaryMin', e.target.value)} placeholder="800" className={INP} />
            </div>
            <div>
              <LBL>الحد الأقصى (TND/شهر)</LBL>
              <input type="number" min="0" value={form.salaryMax}
                onChange={e => set('salaryMax', e.target.value)} placeholder="1200" className={INP} />
            </div>
          </div>
        </Section>

        {/* 5 — وصف المنصب */}
        <Section num="5" title="وصف المنصب والشروط" subtitle="المهام، شروط المشاركة، المعطيات التفصيلية">
          <div>
            <LBL required>وصف المنصب والمهام</LBL>
            <textarea rows={5} value={form.description}
              onChange={e => set('description', e.target.value)} dir="rtl"
              placeholder="صف المهام الرئيسية للمنصب..."
              className={`${AREA} ${errors.description ? 'border-red-400' : ''}`} />
            {errors.description && <p className="text-xs text-red-500 mt-1">{errors.description}</p>}
          </div>
          <div>
            <LBL>شروط المشاركة التفصيلية</LBL>
            <textarea rows={4} value={form.requirements}
              onChange={e => set('requirements', e.target.value)} dir="rtl"
              placeholder="سطر جديد لكل شرط..." className={AREA} />
          </div>
          <div>
            <LBL>الكفاءات والمهارات</LBL>
            <div className="flex gap-2 mb-2">
              <input value={skillInput} onChange={e => setSkillInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addSkill())}
                placeholder="اكتب مهارة ثم Enter..." dir="rtl" className={`${INP} flex-1`} />
              <button type="button" onClick={addSkill}
                className="px-4 py-2 rounded-xl text-sm font-bold text-white"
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
                    <button type="button" onClick={() => set('skills', form.skills.filter(x => x !== s))}>
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </Section>

        {/* 6 — الوثائق */}
        <Section num="6" title="الوثائق المطلوبة من المترشح" subtitle="حدّد الوثائق المطلوبة">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {[
              { id:'cin',           label:'بطاقة التعريف الوطنية' },
              { id:'gradeReport',   label:'بطاقة أعداد المعدل' },
              { id:'schoolCert',    label:'الشهادة المدرسية' },
              { id:'drivingLicense',label:'رخصة السياقة' },
              { id:'cv',            label:'السيرة الذاتية (CV)' },
              { id:'criminalRecord',label:'السوابق العدلية' },
              { id:'birthCert',     label:'مضمون الولادة' },
            ].map(doc => (
              <label key={doc.id} className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all ${
                form.requiredDocuments[doc.id]
                  ? 'border-blue-400 bg-blue-50'
                  : 'border-gray-200 bg-gray-50 hover:border-blue-300'
              }`}>
                <input type="checkbox" checked={!!form.requiredDocuments[doc.id]}
                  onChange={e => setDoc(doc.id, e.target.checked)}
                  className="h-4 w-4 accent-blue-700" />
                <p className="text-sm font-semibold text-gray-800">{doc.label}</p>
              </label>
            ))}
          </div>
        </Section>

        {/* 7 — التواريخ */}
        <Section num="7" title="التواريخ المهمة" subtitle="آخر أجل للتسجيل وتاريخ الالتحاق بالعمل">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <LBL required>آخر أجل قبول الترشحات</LBL>
              <input type="date" value={form.applicationDeadline}
                onChange={e => set('applicationDeadline', e.target.value)}
                className={`${INP} ${errors.applicationDeadline ? 'border-red-400' : ''}`} />
              {errors.applicationDeadline && <p className="text-xs text-red-500 mt-1">{errors.applicationDeadline}</p>}
            </div>
            <div>
              <LBL>تاريخ الالتحاق بالعمل (تقديري)</LBL>
              <input type="date" value={form.startDate}
                onChange={e => set('startDate', e.target.value)} className={INP} />
            </div>
          </div>
        </Section>

        {/* Résumé */}
        {form.title && (
          <div className="bg-white rounded-2xl border-2 border-blue-100 p-5">
            <h3 className="font-extrabold text-sm mb-4 flex items-center gap-2" style={{ color: BLUE }}>
              <CheckCircle className="h-5 w-5" />ملخص البلاغ
            </h3>
            <div className="grid grid-cols-2 gap-2 text-xs text-gray-600">
              {[
                { l:'العنوان',  v: form.title },
                { l:'الموقع',   v: form.location },
                { l:'المستوى',  v: form.education },
                { l:'عدد الخطط',v: form.numberOfPositions },
                { l:'آخر أجل', v: form.applicationDeadline || '—' },
                { l:'الحالة',   v: form.status },
              ].map(item => (
                <div key={item.l} className="bg-gray-50 rounded-lg px-3 py-2">
                  <p className="text-[10px] text-gray-400">{item.l}</p>
                  <p className="font-semibold truncate">{item.v || '—'}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3 pb-6">
          <button type="button" onClick={() => handleSubmit(true)} disabled={submitting}
            className="flex-1 py-3 rounded-2xl text-sm font-bold border-2 flex items-center justify-center gap-2 transition-all hover:bg-gray-50 disabled:opacity-50"
            style={{ borderColor: BLUE, color: BLUE }}>
            <Save className="h-4 w-4" />حفظ كمسودة
          </button>
          <button type="submit" disabled={submitting}
            className="flex-1 py-3 rounded-2xl text-sm font-extrabold flex items-center justify-center gap-2 text-white transition-opacity hover:opacity-90 disabled:opacity-50"
            style={{ background: BLUE }}>
            {submitting
              ? <><Loader2 className="h-4 w-4 animate-spin" />جارٍ الحفظ...</>
              : <><Send className="h-4 w-4" />حفظ التعديلات</>
            }
          </button>
        </div>
      </form>
    </div>
  );
};

export default JobEditPage;
