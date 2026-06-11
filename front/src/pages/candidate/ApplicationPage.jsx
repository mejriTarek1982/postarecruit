import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/AuthContext';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  ArrowLeft, Send, Upload, FileText, CreditCard,
  GraduationCap, Car, BookOpen, CheckCircle, AlertCircle,
  Loader2, MapPin, Briefcase, Calendar, User, Phone, Mail, X
} from 'lucide-react';
import { jobService } from '../../services/api';
import { toast } from 'sonner';

const BLUE = '#1B2B7A';
const YELLOW = '#FFD100';
const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const GOUVERNORATS = [
  'Tunis','Ariana','Ben Arous','Manouba','Nabeul','Zaghouan','Bizerte',
  'Béja','Jendouba','Kef','Siliana','Sousse','Monastir','Mahdia','Sfax',
  'Kairouan','Kasserine','Sidi Bouzid','Gabès','Médenine','Tataouine',
  'Gafsa','Tozeur','Kébili'
];

const EDUCATION_LEVELS = [
  '3ème secondaire',
  '4ème secondaire (Bac)',
  'Bac+2',
  'Bac+3 (Licence)',
  'Bac+5 (Mastère/Ingénieur)',
  'Doctorat',
];

// ── File Upload Box ──────────────────────────────────────────────────────────
const DocUpload = ({ label, subLabel, fieldName, required, accept, Icon, file, onChange, onRemove }) => {
  const ref = useRef(null);
  return (
    <div
      onClick={() => !file && ref.current?.click()}
      className={`rounded-2xl border-2 p-4 transition-all cursor-pointer ${
        file
          ? 'border-green-400 bg-green-50'
          : required
            ? 'border-dashed border-red-300 bg-red-50/30 hover:border-red-400'
            : 'border-dashed border-gray-300 bg-gray-50 hover:border-blue-400 hover:bg-blue-50/20'
      }`}
    >
      <input ref={ref} type="file" accept={accept} className="hidden"
        onChange={e => e.target.files?.[0] && onChange(fieldName, e.target.files[0])} />
      <div className="flex items-start gap-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
          file ? 'bg-green-100' : required ? 'bg-red-100' : 'bg-gray-100'
        }`}>
          {file ? <CheckCircle className="h-5 w-5 text-green-600" /> :
            <Icon className={`h-5 w-5 ${required ? 'text-red-500' : 'text-gray-400'}`} />}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold text-sm text-gray-800">{label}</span>
            {required && !file && <span className="text-[10px] bg-red-100 text-red-700 px-1.5 py-0.5 rounded-full font-bold">إلزامي *</span>}
            {!required && !file && <span className="text-[10px] bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded-full">اختياري</span>}
          </div>
          {file ? (
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xs text-green-700 truncate max-w-[160px]">{file.name}</span>
              <span className="text-xs text-gray-400">({(file.size/1024).toFixed(0)} Ko)</span>
              <button type="button" onClick={e => { e.stopPropagation(); onRemove(fieldName); }}
                className="ml-auto text-red-400 hover:text-red-600 flex-shrink-0"><X className="h-4 w-4" /></button>
            </div>
          ) : (
            <>
              <p className="text-xs text-gray-500 mt-0.5">{subLabel}</p>
              <p className="text-[10px] text-gray-400 mt-0.5">PDF, JPG, PNG · max 5 Mo</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

const INP = 'w-full px-4 py-3 text-sm border-2 border-gray-200 rounded-xl outline-none focus:border-blue-700 bg-gray-50 text-gray-900 transition-all';
const SEL = 'w-full px-4 py-3 text-sm border-2 border-gray-200 rounded-xl outline-none focus:border-blue-700 bg-white text-gray-900 appearance-none transition-all';
const LBL = 'block text-xs font-bold mb-1.5';

// ── Main Component ────────────────────────────────────────────────────────────
const ApplicationPage = () => {
  const { t } = useTranslation();
  const { id: jobId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [job,       setJob]       = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [submitting,setSubmitting]= useState(false);
  const [success,   setSuccess]   = useState(false);
  const [error,     setError]     = useState('');

  // استمارة الترشح — champs officiels البريد التونسي
  const [form, setForm] = useState({
    nameArabic:            user?.nameArabic || '',
    cinNumber:             user?.cinNumber  || '',
    dateOfBirth:           user?.dateOfBirth ? user.dateOfBirth.split('T')[0] : '',
    address:               user?.address    || '',
    postalCode:            user?.postalCode  || '',
    mobilePhone:           user?.phone       || '',
    preferredWorkLocation: 'كامل تراب الجمهورية',
    educationLevel:        user?.education   || '',
    annualAverage:         user?.annualAverage ? String(user.annualAverage) : '',
    coverLetter:           '',
  });

  // وثائق الملف
  const [files, setFiles] = useState({
    cinDoc: null,           // بطاقة التعريف الوطنية (واجهة أمامية) — إلزامي
    gradeReportDoc: null,   // بطاقة أعداد المعدل السنوي — إلزامي
    schoolCertDoc: null,    // الشهادة المدرسية — إلزامي
    drivingLicenseDoc: null,// رخصة السياقة — اختياري
    cvFile: null,           // السيرة الذاتية — اختياري
  });
  const [agreed, setAgreed] = useState(false);

  useEffect(() => {
    jobService.getJobById(jobId)
      .then(r => { if (r.success) setJob(r.data); else setError('عرض الشغل غير موجود'); })
      .catch(() => setError('خطأ في التحميل'))
      .finally(() => setLoading(false));
  }, [jobId]);

  const set = (e) => setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  const handleFile = (field, file) => {
    if (file.size > 5 * 1024 * 1024) { toast.error('الملف كبير جداً (الحد الأقصى 5 ميغابايت)'); return; }
    setFiles(p => ({ ...p, [field]: file }));
  };
  const removeFile = (field) => setFiles(p => ({ ...p, [field]: null }));

  const requiredDocsDone = !!files.cinDoc && !!files.gradeReportDoc && !!files.schoolCertDoc;
  const requiredFormDone = !!form.nameArabic && !!form.cinNumber && !!form.educationLevel && !!form.annualAverage;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.cinNumber.match(/^\d{8}$/)) { toast.error('رقم بطاقة التعريف يجب أن يتكون من 8 أرقام'); return; }
    if (!form.annualAverage || isNaN(form.annualAverage) || Number(form.annualAverage) > 20) {
      toast.error('يرجى إدخال معدل صحيح (0–20)'); return;
    }
    if (!requiredDocsDone) { toast.error('يرجى رفع الوثائق الإلزامية الثلاث'); return; }
    if (!agreed) { toast.error('يجب قبول الشروط والتصريح بصحة المعلومات'); return; }

    setSubmitting(true); setError('');
    try {
      const fd = new FormData();
      fd.append('jobId', jobId);
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      Object.entries(files).forEach(([k, f]) => { if (f) fd.append(k, f); });

      const token = localStorage.getItem('authToken');
      const res = await fetch(`${API}/applications`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      const data = await res.json();
      if (data.success) { setSuccess(true); toast.success('تم إيداع ملف ترشحك بنجاح!'); }
      else { setError(data.message || 'خطأ في الإرسال'); toast.error(data.message || 'خطأ'); }
    } catch (err) { setError(err.message); toast.error('خطأ في الاتصال بالخادم'); }
    finally { setSubmitting(false); }
  };

  // ── Loading ──────────────────────────────────────────────────────────────
  if (loading) return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <Loader2 className="h-10 w-10 animate-spin" style={{ color: BLUE }} />
    </div>
  );

  if (!job) return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <AlertCircle className="h-10 w-10 text-red-400 mx-auto mb-3" />
        <p className="text-gray-600 mb-3">{error || 'عرض الشغل غير موجود'}</p>
        <button onClick={() => navigate('/jobs')} className="text-sm underline" style={{ color: BLUE }}>← الرجوع للعروض</button>
      </div>
    </div>
  );

  // ── Success ───────────────────────────────────────────────────────────────
  if (success) return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-8 max-w-md w-full text-center">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-5">
          <CheckCircle className="h-10 w-10 text-green-600" />
        </div>
        <h2 className="text-xl font-extrabold mb-2" style={{ color: BLUE }}>تم إيداع ملف ترشحك بنجاح!</h2>
        <p className="text-gray-500 text-sm mb-1">{job.title}</p>
        <p className="text-gray-400 text-xs mb-6">{job.company} · {job.location}</p>

        <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 text-right mb-6">
          <p className="text-sm font-bold mb-3" style={{ color: BLUE }}>ما الذي سيحدث بعد ذلك؟</p>
          {[
            { step: '1', label: 'مراجعة الملفات (الانتقاء الأولي)' },
            { step: '2', label: 'دعوة المقبولين للاختبار الكتابي' },
            { step: '3', label: 'الاختبار الشفاهي للناجحين في الكتابي' },
            { step: '4', label: 'إعلان النتائج النهائية' },
          ].map(s => (
            <div key={s.step} className="flex items-center gap-2 mb-1.5">
              <div className="w-5 h-5 rounded-full text-xs font-bold flex items-center justify-center flex-shrink-0"
                style={{ background: YELLOW, color: BLUE }}>{s.step}</div>
              <span className="text-xs text-gray-700">{s.label}</span>
            </div>
          ))}
          <p className="text-xs text-gray-500 mt-2">⚠️ في حالة التساوي في النقاط — يُعطى الأولوية للمترشح الأصغر سناً</p>
        </div>

        <div className="flex gap-3">
          <button onClick={() => navigate('/candidate/applications')}
            className="flex-1 py-3 rounded-xl text-sm font-bold text-white"
            style={{ background: BLUE }}>متابعة ملفاتي</button>
          <button onClick={() => navigate('/jobs')}
            className="flex-1 py-3 rounded-xl text-sm font-semibold border-2"
            style={{ borderColor: BLUE, color: BLUE }}>عروض أخرى</button>
        </div>
      </div>
    </div>
  );

  // ── Main Form ────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div style={{ background: BLUE }} className="py-6 px-4">
        <div className="max-w-2xl mx-auto">
          <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-blue-200 hover:text-white mb-3 text-sm">
            <ArrowLeft className="h-4 w-4" />العودة
          </button>
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center font-black text-lg flex-shrink-0"
              style={{ background: YELLOW, color: BLUE }}>PT</div>
            <div>
              <h1 className="text-xl font-extrabold text-white leading-tight">{job.title}</h1>
              <p className="text-blue-200 text-sm flex items-center gap-3 mt-1">
                <span className="flex items-center gap-1"><Briefcase className="h-3.5 w-3.5" />{job.company}</span>
                <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{job.location}</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Progress notice */}
      <div className="bg-yellow-50 border-b border-yellow-200 px-4 py-2">
        <div className="max-w-2xl mx-auto flex items-center gap-4 text-xs overflow-x-auto">
          {['إيداع الملف', 'الانتقاء الأولي', 'الاختبار الكتابي', 'الاختبار الشفاهي', 'النتيجة'].map((s, i) => (
            <div key={i} className="flex items-center gap-1.5 flex-shrink-0">
              <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                i === 0 ? 'text-white' : 'bg-gray-200 text-gray-400'
              }`} style={i === 0 ? { background: BLUE } : {}}>
                {i === 0 ? '✓' : i + 1}
              </div>
              <span className={i === 0 ? 'font-bold' : 'text-gray-400'} style={i === 0 ? { color: BLUE } : {}}>{s}</span>
              {i < 4 && <span className="text-gray-300 mx-1">›</span>}
            </div>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="max-w-2xl mx-auto px-4 py-6 space-y-5">

        {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}

        {/* ═══ Section 1: معلومات المترشح ═══ */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5">
          <h2 className="font-extrabold text-sm mb-4 flex items-center gap-2" style={{ color: BLUE }}>
            <div className="w-6 h-6 rounded-full text-xs font-black flex items-center justify-center"
              style={{ background: YELLOW, color: BLUE }}>1</div>
            معلومات المترشح — البيانات الرسمية للاستمارة
          </h2>

          {/* Pre-filled from profile */}
          <div className="grid grid-cols-2 gap-3 mb-4">
            {[
              { label: 'الاسم الكامل', value: `${user?.firstName} ${user?.lastName}` },
              { label: 'البريد الإلكتروني', value: user?.email },
            ].map(f => (
              <div key={f.label} className="bg-gray-50 rounded-xl px-3 py-2.5">
                <p className="text-[10px] text-gray-400">{f.label}</p>
                <p className="text-sm font-semibold text-gray-700 truncate">{f.value}</p>
              </div>
            ))}
          </div>

          <div className="space-y-4">
            {/* الاسم واللقب بالعربية */}
            <div>
              <label className={LBL} style={{ color: BLUE }}>الاسم واللقب بالعربية *</label>
              <input name="nameArabic" value={form.nameArabic} onChange={set} dir="rtl"
                placeholder="مثال: محمد بن علي" className={INP}
                style={{ fontFamily: 'Arial, sans-serif', fontSize: '14px' }} />
              <p className="text-[10px] text-gray-400 mt-1">كما هو مدوّن في بطاقة التعريف الوطنية</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {/* رقم بطاقة التعريف */}
              <div>
                <label className={LBL} style={{ color: BLUE }}>رقم بطاقة التعريف الوطنية *</label>
                <input name="cinNumber" value={form.cinNumber} onChange={set}
                  placeholder="12345678" maxLength={8} pattern="\d{8}"
                  className={INP} />
                <p className="text-[10px] text-gray-400 mt-1">8 أرقام</p>
              </div>
              {/* تاريخ الميلاد */}
              <div>
                <label className={LBL} style={{ color: BLUE }}>تاريخ الميلاد *</label>
                <input type="date" name="dateOfBirth" value={form.dateOfBirth} onChange={set}
                  max={new Date(Date.now() - 18*365*24*3600*1000).toISOString().split('T')[0]}
                  className={INP} />
              </div>
            </div>

            {/* العنوان */}
            <div>
              <label className={LBL} style={{ color: BLUE }}>العنوان الشخصي القار *</label>
              <input name="address" value={form.address} onChange={set} dir="rtl"
                placeholder="الشارع، الحي، المدينة" className={INP} />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={LBL} style={{ color: BLUE }}>الترقيم البريدي</label>
                <input name="postalCode" value={form.postalCode} onChange={set}
                  placeholder="1000" maxLength={4} className={INP} />
              </div>
              <div>
                <label className={LBL} style={{ color: BLUE }}>رقم الهاتف الجوال *</label>
                <input name="mobilePhone" value={form.mobilePhone} onChange={set}
                  placeholder="+216 XX XXX XXX" className={INP} />
              </div>
            </div>

            {/* مكان العمل المفضّل */}
            <div>
              <label className={LBL} style={{ color: BLUE }}>مكان العمل — الجهة المفضّلة</label>
              <select name="preferredWorkLocation" value={form.preferredWorkLocation} onChange={set} className={SEL}>
                <option value="كامل تراب الجمهورية">كامل تراب الجمهورية (أي ولاية)</option>
                {GOUVERNORATS.map(g => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>
          </div>
        </div>

        {/* ═══ Section 2: المستوى التعليمي والمعدل ═══ */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5">
          <h2 className="font-extrabold text-sm mb-4 flex items-center gap-2" style={{ color: BLUE }}>
            <div className="w-6 h-6 rounded-full text-xs font-black flex items-center justify-center"
              style={{ background: YELLOW, color: BLUE }}>2</div>
            المستوى التعليمي والمعدل — أساس الانتقاء الأولي
          </h2>

          <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 mb-4">
            <p className="text-xs text-blue-800">
              ⚠️ <strong>مهم:</strong> يُرتّب المترشحون تفاضلياً حسب المعدل السنوي في مرحلة الانتقاء الأولي.
              أي معلومة غير صحيحة تؤدي إلى الإقصاء النهائي من المناظرة.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className={LBL} style={{ color: BLUE }}>المستوى التعليمي *</label>
              <select name="educationLevel" value={form.educationLevel} onChange={set} className={SEL}>
                <option value="">اختر المستوى...</option>
                {EDUCATION_LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>

            <div>
              <label className={LBL} style={{ color: BLUE }}>المعدل السنوي في المستوى المطلوب (على 20) *</label>
              <input type="number" name="annualAverage" value={form.annualAverage} onChange={set}
                min="0" max="20" step="0.01" placeholder="مثال: 14.75" className={INP} />
              <p className="text-[10px] text-gray-400 mt-1">
                يُستعمل هذا المعدل للترتيب التفاضلي — يجب أن يطابق بطاقة الأعداد المرفوعة
              </p>
            </div>
          </div>
        </div>

        {/* ═══ Section 3: الوثائق الإلزامية ═══ */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5">
          <h2 className="font-extrabold text-sm mb-1 flex items-center gap-2" style={{ color: BLUE }}>
            <div className="w-6 h-6 rounded-full text-xs font-black flex items-center justify-center"
              style={{ background: YELLOW, color: BLUE }}>3</div>
            رفع الوثائق — ملف الترشح الإلكتروني
          </h2>
          <p className="text-xs text-gray-500 mb-4 mr-8">
            وثائق مطلوبة حسب البلاغ الرسمي للديوان الوطني للبريد
          </p>

          <div className="space-y-3">
            <DocUpload
              label="بطاقة التعريف الوطنية — الواجهة الأمامية فقط"
              subLabel="صورة أو مسح ضوئي للوجه الأمامي من البطاقة"
              fieldName="cinDoc" required accept=".pdf,.jpg,.jpeg,.png"
              Icon={CreditCard} file={files.cinDoc} onChange={handleFile} onRemove={removeFile}
            />
            <DocUpload
              label="بطاقة أعداد المعدل السنوي"
              subLabel="كشف الأعداد السنوي في المستوى المطلوب للمناظرة"
              fieldName="gradeReportDoc" required accept=".pdf,.jpg,.jpeg,.png"
              Icon={BookOpen} file={files.gradeReportDoc} onChange={handleFile} onRemove={removeFile}
            />
            <DocUpload
              label="الشهادة المدرسية"
              subLabel="نسخة من الشهادة في المستوى التعليمي المطلوب"
              fieldName="schoolCertDoc" required accept=".pdf,.jpg,.jpeg,.png"
              Icon={GraduationCap} file={files.schoolCertDoc} onChange={handleFile} onRemove={removeFile}
            />
            <DocUpload
              label="رخصة السياقة — الواجهة الأمامية فقط"
              subLabel="مطلوبة لخطط التوزيع والبريد المتجول — اختيارية للخطط الأخرى"
              fieldName="drivingLicenseDoc" required={false} accept=".pdf,.jpg,.jpeg,.png"
              Icon={Car} file={files.drivingLicenseDoc} onChange={handleFile} onRemove={removeFile}
            />
            <DocUpload
              label="السيرة الذاتية (CV)"
              subLabel="ملف سيرتك الذاتية المحيّنة — ينصح بإرفاقها"
              fieldName="cvFile" required={false} accept=".pdf,.doc,.docx"
              Icon={FileText} file={files.cvFile} onChange={handleFile} onRemove={removeFile}
            />
          </div>
        </div>

        {/* ═══ Section 4: رسالة التحفيز (اختيارية) ═══ */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5">
          <h2 className="font-extrabold text-sm mb-1 flex items-center gap-2" style={{ color: BLUE }}>
            <div className="w-6 h-6 rounded-full text-xs font-black flex items-center justify-center"
              style={{ background: YELLOW, color: BLUE }}>4</div>
            رسالة تحفيز
            <span className="text-xs text-gray-400 font-normal">(اختيارية)</span>
          </h2>
          <textarea name="coverLetter" value={form.coverLetter}
            onChange={e => setForm(p => ({ ...p, coverLetter: e.target.value }))}
            rows={4} dir="rtl" maxLength={2000}
            placeholder="أشرح فيها دوافعك للترشح ومؤهلاتك التي تجعلك مناسباً لهذا المنصب..."
            className={`${INP} resize-none`} />
          <p className="text-xs text-gray-400 text-right mt-1">{form.coverLetter.length}/2000</p>
        </div>

        {/* ═══ Section 5: ملخص + تصريح ═══ */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5">
          <h2 className="font-extrabold text-sm mb-4" style={{ color: BLUE }}>ملخص الملف</h2>

          <div className="space-y-2 mb-5">
            {[
              { label: 'الاسم بالعربية',       done: !!form.nameArabic,        req: true  },
              { label: 'رقم بطاقة التعريف',     done: /^\d{8}$/.test(form.cinNumber), req: true },
              { label: 'المستوى التعليمي',       done: !!form.educationLevel,    req: true  },
              { label: 'المعدل السنوي',           done: !!form.annualAverage,     req: true  },
              { label: 'بطاقة التعريف (وثيقة)',  done: !!files.cinDoc,           req: true  },
              { label: 'بطاقة الأعداد',          done: !!files.gradeReportDoc,   req: true  },
              { label: 'الشهادة المدرسية',       done: !!files.schoolCertDoc,    req: true  },
              { label: 'رخصة السياقة',           done: !!files.drivingLicenseDoc,req: false },
              { label: 'السيرة الذاتية',         done: !!files.cvFile,           req: false },
            ].map(item => (
              <div key={item.label} className="flex items-center gap-2 text-sm">
                {item.done
                  ? <CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0" />
                  : <div className={`h-4 w-4 rounded-full border-2 flex-shrink-0 ${item.req ? 'border-red-400' : 'border-gray-300'}`} />
                }
                <span className={item.done ? 'text-green-700' : item.req ? 'text-red-600 font-medium' : 'text-gray-400'}>
                  {item.label}{item.req && !item.done ? ' *' : ''}
                </span>
              </div>
            ))}
          </div>

          {(!requiredDocsDone || !requiredFormDone) && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-3 mb-4">
              <p className="text-xs text-red-700 flex items-center gap-1">
                <AlertCircle className="h-3.5 w-3.5" />
                الحقول والوثائق الإلزامية غير مكتملة. لن يُقبل الملف الناقص.
              </p>
            </div>
          )}

          {/* Declaration officielle */}
          <label className="flex items-start gap-3 cursor-pointer p-3 bg-gray-50 rounded-xl border border-gray-200">
            <input type="checkbox" checked={agreed} onChange={e => setAgreed(e.target.checked)}
              className="mt-1 h-4 w-4 accent-yellow-500 flex-shrink-0" />
            <span className="text-xs text-gray-700 leading-relaxed" dir="rtl">
              أصرّح بأن جميع المعلومات والوثائق المقدمة صحيحة ودقيقة ومطابقة للأصل.
              أعلم أن الإدلاء بمعلومات خاطئة أو غير دقيقة يُعرّضني للإقصاء النهائي من المناظرة
              وفق أحكام قانون الوظيفة العمومية والبلاغ الرسمي للديوان الوطني للبريد.
            </span>
          </label>
        </div>

        {/* ═══ Submit ═══ */}
        <button type="submit" disabled={submitting || !agreed || !requiredDocsDone || !requiredFormDone}
          className="w-full py-4 rounded-2xl font-extrabold text-base flex items-center justify-center gap-3 transition-opacity hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
          style={{
            background: (agreed && requiredDocsDone && requiredFormDone) ? BLUE : '#9ca3af',
            color: '#fff'
          }}>
          {submitting
            ? <><Loader2 className="h-5 w-5 animate-spin" />جارٍ إرسال الملف...</>
            : <><Send className="h-5 w-5" />إيداع ملف الترشح</>
          }
        </button>

        <p className="text-center text-xs text-gray-400 pb-4">
          ⚠️ يُقبل طلب ترشح واحد فقط لكل مترشح لكل خطة انتداب
        </p>
      </form>
    </div>
  );
};

export default ApplicationPage;
