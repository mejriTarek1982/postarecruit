import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import {
  FileText, MapPin, Briefcase, Calendar, Eye, X,
  Search, CheckCircle, Clock, BookOpen, Mic, Loader2, AlertCircle
} from 'lucide-react';
import { applicationService } from '../../services/api';
import { toast } from 'sonner';

const BLUE = '#1B2B7A'; const YELLOW = '#FFD100';

// مسار المناظرة الحقيقي — 3 مراحل رسمية
const STATUS_MAP = {
  pending:           { ar: 'قيد الاستقبال',              color: 'bg-yellow-100 text-yellow-800',  Icon: Clock,        step: 0 },
  initial_selection: { ar: 'مقبول في الانتقاء الأولي',  color: 'bg-blue-100 text-blue-800',      Icon: Eye,          step: 1 },
  written_test:      { ar: 'مدعو للاختبار الكتابي',     color: 'bg-purple-100 text-purple-800',  Icon: BookOpen,     step: 2 },
  oral_test:         { ar: 'مدعو للاختبار الشفاهي',     color: 'bg-orange-100 text-orange-800',  Icon: Mic,          step: 3 },
  accepted:          { ar: 'مقبول نهائياً ✓',            color: 'bg-green-100 text-green-800',    Icon: CheckCircle,  step: 4 },
  rejected:          { ar: 'مرفوض',                      color: 'bg-red-100 text-red-700',        Icon: X,            step: -1 },
  withdrawn:         { ar: 'تراجع عن الترشح',            color: 'bg-gray-100 text-gray-500',      Icon: X,            step: -1 },
};

const STEPS = [
  { key: 'pending',           label: 'إيداع الملف' },
  { key: 'initial_selection', label: 'الانتقاء الأولي' },
  { key: 'written_test',      label: 'اختبار كتابي' },
  { key: 'oral_test',         label: 'اختبار شفاهي' },
  { key: 'accepted',          label: 'القبول النهائي' },
];

const ProgressBar = ({ status }) => {
  if (['rejected','withdrawn'].includes(status)) return null;
  const current = STATUS_MAP[status]?.step ?? 0;
  return (
    <div className="flex items-center gap-0 mt-3 overflow-x-auto pb-1">
      {STEPS.map((s, i) => {
        const done   = i < current;
        const active = i === current;
        return (
          <React.Fragment key={s.key}>
            <div className="flex flex-col items-center flex-shrink-0">
              <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center text-[10px] font-bold ${
                done   ? 'bg-green-500 border-green-500 text-white' :
                active ? 'border-yellow-500 text-yellow-700' : 'bg-gray-100 border-gray-200 text-gray-400'
              }`} style={active ? { background: 'rgba(255,209,0,.15)' } : {}}>
                {done ? '✓' : i + 1}
              </div>
              <span className={`text-[9px] mt-0.5 text-center w-14 leading-tight ${
                active ? 'font-bold text-yellow-700' : done ? 'text-green-700' : 'text-gray-400'
              }`}>{s.label}</span>
            </div>
            {i < STEPS.length - 1 && (
              <div className={`h-0.5 w-6 mb-3 flex-shrink-0 ${i < current ? 'bg-green-400' : 'bg-gray-200'}`} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};

const ApplicationsPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [apps, setApps]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter,  setFilter]  = useState('all');
  const [search,  setSearch]  = useState('');

  useEffect(() => {
    applicationService.getMyCandidateApplications({ limit: 50 })
      .then(r => { if (r.success) setApps(r.data || []); })
      .catch(() => toast.error('خطأ في تحميل الملفات'))
      .finally(() => setLoading(false));
  }, []);

  const handleWithdraw = async (id) => {
    if (!window.confirm('هل تريد سحب هذا الملف؟ لا يمكن التراجع عن هذا الإجراء.')) return;
    try {
      const r = await applicationService.withdrawApplication(id);
      if (r.success) {
        setApps(prev => prev.map(a => a._id === id ? { ...a, status: 'withdrawn' } : a));
        toast.success('تم سحب ملفك');
      }
    } catch { toast.error('خطأ'); }
  };

  const filtered = apps.filter(a => {
    const job = a.jobId || {};
    const matchF = filter === 'all' || a.status === filter;
    const matchS = !search || job.title?.toLowerCase().includes(search.toLowerCase());
    return matchF && matchS;
  });

  const counts = Object.fromEntries(
    ['all', ...Object.keys(STATUS_MAP)].map(k => [k, k === 'all' ? apps.length : apps.filter(a => a.status === k).length])
  );

  if (loading) return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <Loader2 className="h-10 w-10 animate-spin" style={{ color: BLUE }} />
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <div style={{ background: BLUE }} className="py-6 px-4">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-2xl font-extrabold text-white">{t('candidate.applications.title')}</h1>
          <p className="text-blue-200 text-sm mt-1">تتبع مسار طلباتك في الديوان الوطني للبريد</p>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-6">
        {/* Filter pills */}
        <div className="flex flex-wrap gap-2 mb-4">
          {[['all','الكل'], ...Object.entries(STATUS_MAP).map(([k,v]) => [k, v.ar])].map(([k, label]) => (
            <button key={k} onClick={() => setFilter(k)}
              className={`text-xs px-3 py-1.5 rounded-full border font-medium transition-all ${
                filter === k ? 'text-white border-transparent' : 'bg-white text-gray-600 border-gray-200'
              }`}
              style={filter === k ? { background: BLUE } : {}}>
              {label} {counts[k] > 0 && <span className="opacity-70">({counts[k]})</span>}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative mb-5">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="البحث في الملفات..." dir="rtl"
            className="w-full pl-9 pr-4 py-2.5 text-sm border border-gray-200 rounded-xl outline-none focus:border-blue-700 bg-white" />
        </div>

        {/* List */}
        {filtered.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
            <FileText className="h-12 w-12 mx-auto mb-3 text-gray-300" />
            <p className="text-gray-500 mb-4">{apps.length === 0 ? 'لم تودع أي ملف ترشح بعد' : 'لا توجد نتائج'}</p>
            {apps.length === 0 && (
              <button onClick={() => navigate('/jobs')}
                className="px-6 py-2.5 rounded-xl text-sm font-bold text-white" style={{ background: BLUE }}>
                استعراض عروض الشغل
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map(app => {
              const job = app.jobId || {};
              const s   = STATUS_MAP[app.status] || STATUS_MAP.pending;
              const Icon = s.Icon;
              const canWithdraw = !['accepted','rejected','withdrawn'].includes(app.status);

              return (
                <div key={app._id} className="bg-white rounded-2xl border border-gray-100 p-5 hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-gray-900 truncate">{job.title || 'منصب محذوف'}</h3>
                      <div className="flex flex-wrap gap-3 text-xs text-gray-500 mt-1">
                        {job.company && <span className="flex items-center gap-1"><Briefcase className="h-3 w-3" />{job.company}</span>}
                        {job.location && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{job.location}</span>}
                        <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />
                          {new Date(app.createdAt).toLocaleDateString('ar-TN')}
                        </span>
                      </div>
                    </div>
                    <span className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-semibold flex-shrink-0 ${s.color}`}>
                      <Icon className="h-3 w-3" />{s.ar}
                    </span>
                  </div>

                  {/* Progress bar */}
                  <ProgressBar status={app.status} />

                  {/* Test dates */}
                  {app.writtenTestDate && (
                    <div className="mt-3 bg-purple-50 border border-purple-200 rounded-xl p-3">
                      <p className="text-xs text-purple-800 font-semibold flex items-center gap-1">
                        <BookOpen className="h-3.5 w-3.5" />
                        الاختبار الكتابي: {new Date(app.writtenTestDate).toLocaleString('ar-TN')}
                        {app.writtenTestLocation && ` — ${app.writtenTestLocation}`}
                      </p>
                    </div>
                  )}
                  {app.oralTestDate && (
                    <div className="mt-2 bg-orange-50 border border-orange-200 rounded-xl p-3">
                      <p className="text-xs text-orange-800 font-semibold flex items-center gap-1">
                        <Mic className="h-3.5 w-3.5" />
                        الاختبار الشفاهي: {new Date(app.oralTestDate).toLocaleString('ar-TN')}
                        {app.oralTestLocation && ` — ${app.oralTestLocation}`}
                      </p>
                    </div>
                  )}
                  {/* Final scores */}
                  {app.totalScore != null && (
                    <div className="mt-2 bg-green-50 border border-green-200 rounded-xl p-3">
                      <p className="text-xs text-green-800 font-semibold">
                        النقاط الإجمالية: {app.totalScore}/40
                        {app.writtenTestScore != null && ` (كتابي: ${app.writtenTestScore}/20`}
                        {app.oralTestScore    != null && ` + شفاهي: ${app.oralTestScore}/20)`}
                      </p>
                    </div>
                  )}
                  {/* Rejection */}
                  {app.status === 'rejected' && app.rejectionReason && (
                    <div className="mt-2 bg-red-50 border border-red-200 rounded-xl p-3">
                      <p className="text-xs text-red-700">{app.rejectionReason}</p>
                    </div>
                  )}

                  {/* Documents summary */}
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {[
                      { key: 'cinDoc',           label: 'بطاقة التعريف' },
                      { key: 'gradeReportDoc',   label: 'بطاقة الأعداد' },
                      { key: 'schoolCertDoc',    label: 'الشهادة' },
                      { key: 'drivingLicenseDoc',label: 'رخصة السياقة' },
                      { key: 'cvFile',           label: 'السيرة الذاتية' },
                    ].map(d => app[d.key] && (
                      <a key={d.key} href={app[d.key]} target="_blank" rel="noopener noreferrer"
                        className="text-[10px] flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 hover:bg-blue-100">
                        <Eye className="h-2.5 w-2.5" />{d.label}
                      </a>
                    ))}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100">
                    {job._id && (
                      <Link to={`/jobs/${job._id}`} className="text-xs px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50">
                        عرض المنصب
                      </Link>
                    )}
                    {canWithdraw && (
                      <button onClick={() => handleWithdraw(app._id)}
                        className="text-xs text-red-500 px-3 py-1.5 rounded-lg border border-red-200 hover:bg-red-50 ml-auto">
                        سحب الملف
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default ApplicationsPage;
