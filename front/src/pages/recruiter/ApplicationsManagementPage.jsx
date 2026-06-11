import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import {
  Search, Filter, Eye, CheckCircle, XCircle, Clock, Download,
  Mail, Phone, MapPin, Calendar, Briefcase, User, FileText,
  Star, MessageSquare, Loader2, GraduationCap, Send,
  ChevronLeft, ChevronRight
} from 'lucide-react';
import { jobService, applicationService, convocationService, standaloneConvocationService } from '../../services/api';
import { toast } from 'sonner';

/* ── Debounce hook ── */
function useDebounce(value, delay) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

const PAGE_SIZE = 12; // candidats par page

const ApplicationsManagementPage = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  // ── State ──
  const [applications, setApplications]         = useState([]);
  const [jobs, setJobs]                         = useState([]);
  const [searchTerm, setSearchTerm]             = useState('');
  const [statusFilter, setStatusFilter]         = useState('all');
  const [jobFilter, setJobFilter]               = useState('all');
  const [sortBy, setSortBy]                     = useState('date');
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [loading, setLoading]                   = useState(true);
  const [page, setPage]                         = useState(1);
  const [totalPages, setTotalPages]             = useState(1);
  const [totalCount, setTotalCount]             = useState(0);
  const [statusCounts, setStatusCounts]         = useState({});

  // Debounce search → évite une requête par touche
  const debouncedSearch = useDebounce(searchTerm, 400);

  // ── Convocation modal state ──
  const [convocationModal, setConvocationModal] = useState(null);
  const [submittingConvoc, setSubmittingConvoc] = useState(false);
  const [convocForm, setConvocForm]             = useState({
    interviewDate: '', interviewTime: '', location: '', type: 'oral_interview', note: ''
  });

  // ── Standalone convocation modal state ──
  const [standaloneModal, setStandaloneModal]     = useState(false);
  const [submittingStandalone, setSubmittingStandalone] = useState(false);
  const [standaloneForm, setStandaloneForm]       = useState({
    candidateFirstName: '', candidateLastName: '', candidateEmail: '', candidateCin: '',
    jobTitle: '', jobReference: '', interviewDate: '', interviewTime: '',
    location: '', type: 'oral_interview', note: ''
  });
  const [standalonePrintUrl, setStandalonePrintUrl] = useState('');

  // ── Bulk convocation modal state ──
  const EMPTY_CANDIDATE = { firstName: '', lastName: '', email: '', cin: '' };
  const [bulkModal, setBulkModal]           = useState(false);
  const [submittingBulk, setSubmittingBulk] = useState(false);
  const [bulkResults, setBulkResults]       = useState(null);
  const [bulkCandidates, setBulkCandidates] = useState([{ ...EMPTY_CANDIDATE }]);
  const [bulkCommon, setBulkCommon]         = useState({
    jobTitle: '', jobReference: '', interviewDate: '', interviewTime: '',
    location: '', type: 'oral_interview', note: ''
  });

  // ── Charger les offres (une seule fois) ──
  useEffect(() => {
    if (!user) return;
    jobService.getMyJobs().then(r => { if (r.success) setJobs(r.data || []); });
  }, [user?.id]);

  // ── Charger les candidatures (paginated + server-side filter) ──
  const fetchApplications = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const params = {
        page,
        limit: PAGE_SIZE,
        sortBy: sortBy === 'date' ? 'createdAt' : sortBy === 'name' ? 'candidateLastName' : sortBy,
        sortOrder: 'desc',
      };
      if (statusFilter !== 'all') params.status = statusFilter;
      if (jobFilter   !== 'all') params.jobId   = jobFilter;
      if (debouncedSearch.trim()) params.search  = debouncedSearch.trim();

      const res = await applicationService.getRecruiterApplications(params);
      if (res.success) {
        setApplications(res.data || []);
        setTotalPages(res.pagination?.totalPages || 1);
        setTotalCount(res.pagination?.totalApplications || 0);
        // Compter par statut (à partir des meta si le backend les fournit)
        if (res.statusCounts) setStatusCounts(res.statusCounts);
      }
    } catch (error) {
      console.error('Erreur chargement données', error);
      toast.error('Impossible de charger les candidatures');
    } finally {
      setLoading(false);
    }
  }, [user?.id, page, statusFilter, jobFilter, debouncedSearch, sortBy]);

  useEffect(() => {
    setPage(1); // reset page quand filtre change
  }, [statusFilter, jobFilter, debouncedSearch, sortBy]);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  // Les résultats viennent déjà filtrés du serveur
  const filteredApplications = applications;

  // ── Status helpers ──
  const STATUS_AR = {
    pending:           { ar: 'قيد الاستقبال',     color: 'bg-yellow-100 text-yellow-800' },
    initial_selection: { ar: 'الانتقاء الأولي',   color: 'bg-blue-100 text-blue-800' },
    written_test:      { ar: 'اختبار كتابي',      color: 'bg-purple-100 text-purple-800' },
    oral_test:         { ar: 'اختبار شفاهي',      color: 'bg-orange-100 text-orange-800' },
    accepted:          { ar: 'مقبول نهائياً ✓',   color: 'bg-green-100 text-green-800' },
    rejected:          { ar: 'مرفوض',             color: 'bg-red-100 text-red-700' },
    withdrawn:         { ar: 'تراجع عن الترشح',   color: 'bg-gray-100 text-gray-500' },
  };

  const getStatusBadge = (status) => {
    const s = STATUS_AR[status] || { ar: status, color: 'bg-gray-100 text-gray-600' };
    return <Badge variant="secondary" className={s.color}>{s.ar}</Badge>;
  };




  // ── Change status ──
  const handleStatusChange = async (applicationId, newStatus, feedback = '') => {
    try {
      const response = await applicationService.updateApplicationStatus(applicationId, {
        status: newStatus, recruiterNotes: feedback
      });
      if (response.success) {
        const MSG = {
          pending: 'تم الاستقبال', initial_selection: 'تم القبول في الانتقاء الأولي',
          written_test: 'تمت الدعوة للاختبار الكتابي', oral_test: 'تمت الدعوة للاختبار الشفاهي',
          accepted: 'تم القبول النهائي ✓', rejected: 'تم الرفض', withdrawn: 'تم السحب',
        };
        toast.success(MSG[newStatus] || `تغيير: ${newStatus}`);
        setApplications(prev =>
          prev.map(app =>
            (app._id === applicationId || app.id === applicationId)
              ? { ...app, status: newStatus, recruiterNotes: feedback }
              : app
          )
        );
      }
    } catch (error) {
      console.error('Erreur mise à jour statut', error);
      toast.error('Erreur lors de la mise à jour du statut');
    }
  };

  // ── Create standalone convocation ──
  const handleStandaloneConvocation = async (e) => {
    e.preventDefault();
    setSubmittingStandalone(true);
    try {
      const res = await standaloneConvocationService.create(standaloneForm);
      toast.success('✅ Convocation individuelle créée avec succès !');
      setStandalonePrintUrl(res.printUrl || '');
    } catch (err) {
      toast.error(err.message || 'Erreur lors de la création de la convocation');
    } finally {
      setSubmittingStandalone(false);
    }
  };

  // ── Create convocation ──
  const handleConvoquer = async (e) => {
    e.preventDefault();
    if (!convocationModal) return;
    setSubmittingConvoc(true);
    try {
      await convocationService.createConvocation({
        applicationId: convocationModal._id || convocationModal.id,
        interviewDate: convocForm.interviewDate,
        interviewTime: convocForm.interviewTime,
        location:      convocForm.location,
        type:          convocForm.type,
        note:          convocForm.note,
      });
      toast.success('✅ Convocation créée et envoyée au candidat !');
      setConvocationModal(null);
      setConvocForm({ interviewDate: '', interviewTime: '', location: '', type: 'oral_interview', note: '' });
    } catch (err) {
      toast.error(err.message || 'Erreur lors de la création de la convocation');
    } finally {
      setSubmittingConvoc(false);
    }
  };

  // ── Application detail modal ──
  const ApplicationDetailModal = ({ application, onClose }) => {
    const candidate = application.candidateId || {};
    const job       = application.jobId || {};
    const [feedback, setFeedback] = useState(application.recruiterNotes || '');

    // Convocation overlay modal state
    const [convocOverlay, setConvocOverlay]   = useState(null); // { stepKey, label, color, badgeColor }
    const [convocForm, setConvocForm2]        = useState({ interviewDate: '', interviewTime: '', location: '', type: 'oral_interview', note: '' });
    const [convocSending, setConvocSending]   = useState(false);

    // Stage → convocation config
    const STEP_CONVOC_MAP = {
      initial_selection: { type: 'oral_interview', label: 'الانتقاء الأولي',  labelFr: 'Présélection',    color: 'from-blue-700 to-blue-900',    badgeColor: '#1d4ed8', lightBg: '#eff6ff', borderColor: '#93c5fd' },
      written_test:      { type: 'written_test',   label: 'الاختبار الكتابي', labelFr: 'Test écrit',      color: 'from-purple-700 to-purple-900', badgeColor: '#7c3aed', lightBg: '#f5f3ff', borderColor: '#c4b5fd' },
      oral_test:         { type: 'oral_interview', label: 'الاختبار الشفاهي', labelFr: 'Entretien oral',  color: 'from-orange-500 to-orange-700', badgeColor: '#ea580c', lightBg: '#fff7ed', borderColor: '#fdba74' },
      accepted:          { type: 'oral_interview', label: 'القبول النهائي',   labelFr: 'Prise de fonction', color: 'from-green-600 to-green-800',  badgeColor: '#16a34a', lightBg: '#f0fdf4', borderColor: '#86efac' },
    };

    const openConvocOverlay = (stepKey) => {
      const cfg = STEP_CONVOC_MAP[stepKey] || {};
      setConvocForm2({ interviewDate: '', interviewTime: '', location: '', type: cfg.type || 'oral_interview', note: '' });
      setConvocOverlay({ stepKey, ...cfg });
    };

    const handleConvocOverlaySubmit = async (e) => {
      e.preventDefault();
      setConvocSending(true);
      try {
        await convocationService.createConvocation({
          applicationId: application._id || application.id,
          interviewDate: convocForm.interviewDate,
          interviewTime: convocForm.interviewTime,
          location:      convocForm.location,
          type:          convocForm.type,
          note:          convocForm.note,
        });
        toast.success('✅ Convocation envoyée avec succès !');
        setConvocOverlay(null);
      } catch (err) {
        toast.error(err.message || 'Erreur lors de la création de la convocation');
      } finally {
        setConvocSending(false);
      }
    };

    const DOC_LIST = [
      { key: 'cinDoc',            label: 'بطاقة التعريف الوطنية', labelFr: 'CIN',                icon: '🪪' },
      { key: 'gradeReportDoc',    label: 'بطاقة أعداد المعدل',    labelFr: 'Relevé de notes',    icon: '📊' },
      { key: 'schoolCertDoc',     label: 'الشهادة المدرسية',      labelFr: 'Certificat scolaire', icon: '🎓' },
      { key: 'drivingLicenseDoc', label: 'رخصة السياقة',          labelFr: 'Permis de conduire',  icon: '🚗' },
      { key: 'cvFile',            label: 'السيرة الذاتية',        labelFr: 'CV',                  icon: '📄' },
    ];
    const hasAnyDoc = DOC_LIST.some(d => application[d.key]);

    return (
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Candidature de {candidate.firstName} {candidate.lastName}</DialogTitle>
          <DialogDescription>Pour le poste : {job.title}</DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">

            {/* Informations personnelles */}
            <Card>
              <CardHeader><CardTitle className="flex items-center"><User className="h-5 w-5 mr-2" />Informations personnelles</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div><label className="text-sm font-medium text-gray-600">Nom complet</label><p className="text-gray-900">{candidate.firstName} {candidate.lastName}</p></div>
                  {application.nameArabic && <div><label className="text-sm font-medium text-gray-600">الاسم بالعربية</label><p className="text-gray-900" dir="rtl">{application.nameArabic}</p></div>}
                  <div><label className="text-sm font-medium text-gray-600">Email</label><p className="text-gray-900 flex items-center"><Mail className="h-4 w-4 mr-1" />{candidate.email}</p></div>
                  <div><label className="text-sm font-medium text-gray-600">Téléphone</label><p className="text-gray-900 flex items-center"><Phone className="h-4 w-4 mr-1" />{application.mobilePhone || candidate.phone || 'Non renseigné'}</p></div>
                  {application.cinNumber && <div><label className="text-sm font-medium text-gray-600">CIN</label><p className="text-gray-900 font-mono">{application.cinNumber}</p></div>}
                  {application.dateOfBirth && <div><label className="text-sm font-medium text-gray-600">تاريخ الميلاد</label><p className="text-gray-900">{new Date(application.dateOfBirth).toLocaleDateString('fr-FR')}</p></div>}
                  {application.address && <div className="col-span-2"><label className="text-sm font-medium text-gray-600">العنوان</label><p className="text-gray-900" dir="rtl">{application.address}</p></div>}
                </div>
              </CardContent>
            </Card>

            {/* Education */}
            {(application.educationLevel || application.annualAverage != null) && (
              <Card>
                <CardHeader><CardTitle className="flex items-center"><GraduationCap className="h-5 w-5 mr-2" />المستوى التعليمي</CardTitle></CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4">
                    {application.educationLevel && <div><label className="text-sm font-medium text-gray-600">المستوى</label><p>{application.educationLevel}</p></div>}
                    {application.annualAverage != null && <div><label className="text-sm font-medium text-gray-600">المعدل السنوي</label><p className="text-2xl font-bold text-blue-700">{application.annualAverage} / 20</p></div>}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Documents */}
            <Card>
              <CardHeader><CardTitle className="flex items-center"><FileText className="h-5 w-5 mr-2" />وثائق الملف</CardTitle></CardHeader>
              <CardContent>
                {hasAnyDoc ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {DOC_LIST.map(doc => {
                      const url = application[doc.key];
                      if (!url) return null;
                      return (
                        <a key={doc.key} href={url} target="_blank" rel="noopener noreferrer"
                          className="flex items-center gap-3 p-3 rounded-xl border-2 border-green-200 bg-green-50 hover:bg-green-100 transition-colors group">
                          <span className="text-2xl">{doc.icon}</span>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-gray-800">{doc.label}</p>
                            <p className="text-xs text-gray-500">{doc.labelFr}</p>
                          </div>
                          <Download className="h-4 w-4 text-green-600 opacity-0 group-hover:opacity-100 transition-opacity" />
                        </a>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-gray-500 italic text-sm">Aucun document soumis</p>
                )}
              </CardContent>
            </Card>

            {application.coverLetter && (
              <Card>
                <CardHeader><CardTitle>رسالة التحفيز</CardTitle></CardHeader>
                <CardContent><p className="text-gray-700 whitespace-pre-wrap" dir="rtl">{application.coverLetter}</p></CardContent>
              </Card>
            )}

            {/* Timeline */}
            {application.timeline && application.timeline.length > 0 && (
              <Card>
                <CardHeader><CardTitle className="flex items-center"><Clock className="h-5 w-5 mr-2" />Historique</CardTitle></CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {application.timeline.map((entry, i) => (
                      <div key={i} className="flex items-start gap-3">
                        <div className="w-2 h-2 rounded-full bg-blue-500 mt-2 flex-shrink-0" />
                        <div>
                          <span className="text-sm font-medium">{getStatusBadge(entry.status)}</span>
                          {entry.note && <p className="text-xs text-gray-500 mt-0.5">{entry.note}</p>}
                          <p className="text-xs text-gray-400">{new Date(entry.date).toLocaleString('fr-FR')}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Actions sidebar */}
          <div className="space-y-6">
            <Card>
              <CardHeader><CardTitle>Statut de la candidature</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="text-center">{getStatusBadge(application.status)}</div>
                <div className="text-sm text-gray-600">
                  <p>Candidature envoyée le :</p>
                  <p className="font-medium">{new Date(application.createdAt).toLocaleDateString('fr-FR')}</p>
                </div>
                {!['accepted','rejected','withdrawn'].includes(application.status) && (
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">تغيير مرحلة الملف</p>

                    {[
                      { next:'initial_selection', label:'الانتقاء الأولي ✓',  dotCls:'bg-blue-500',   btnCls:'bg-blue-600 hover:bg-blue-700' },
                      { next:'written_test',      label:'اختبار كتابي',        dotCls:'bg-purple-500', btnCls:'bg-purple-600 hover:bg-purple-700' },
                      { next:'oral_test',         label:'اختبار شفاهي',        dotCls:'bg-orange-500', btnCls:'bg-orange-500 hover:bg-orange-600' },
                      { next:'accepted',          label:'قبول نهائي ✓',        dotCls:'bg-green-500',  btnCls:'bg-green-600 hover:bg-green-700' },
                    ].filter(s => s.next !== application.status).map(s => (
                      <div key={s.next}
                        className="flex items-center gap-2 p-2 rounded-xl transition-all"
                        style={{ background: '#f8f9fc', border: '1px solid #e8eaf2' }}
                      >
                        <div className={`w-2 h-2 rounded-full flex-shrink-0 ${s.dotCls}`} />
                        <button
                          className={`flex-1 text-white text-xs font-semibold py-2 px-3 rounded-lg transition-all ${s.btnCls}`}
                          onClick={() => handleStatusChange(application._id || application.id, s.next)}
                        >
                          {s.label}
                        </button>
                        <button
                          title="إرسال استدعاء"
                          className="flex-shrink-0 flex items-center gap-1 text-xs font-semibold px-3 py-2 rounded-lg border transition-all"
                          style={{ borderColor: '#fbbf24', color: '#92400e', background: '#fffbeb' }}
                          onClick={() => openConvocOverlay(s.next)}
                        >
                          <Send className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}

                    <button
                      className="w-full flex items-center justify-center gap-2 text-red-600 border border-red-200 hover:bg-red-50 text-xs font-medium py-2 rounded-lg transition-all mt-1"
                      onClick={() => handleStatusChange(application._id || application.id, 'rejected')}
                    >
                      <XCircle className="h-3.5 w-3.5" />رفض الملف
                    </button>
                  </div>
                )}

                <Button variant="outline" className="w-full" asChild>
                  <a href={`mailto:${candidate.email}`}><Mail className="h-4 w-4 mr-2" />Contacter</a>
                </Button>

                {/* ── Convocation overlay modal (z-[9999]) ── */}
                {convocOverlay && (
                  <div
                    className="fixed inset-0 flex items-center justify-center p-4"
                    style={{ zIndex: 9999, background: 'rgba(15,23,42,0.6)', backdropFilter: 'blur(4px)' }}
                    onClick={() => setConvocOverlay(null)}
                  >
                    <div
                      className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
                      style={{ border: `2px solid ${convocOverlay.borderColor}` }}
                      onClick={e => e.stopPropagation()}
                    >
                      {/* Header */}
                      <div className={`bg-gradient-to-br ${convocOverlay.color} px-6 py-5`}>
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-2xl">📨</span>
                              <span className="text-white font-bold text-lg">إرسال استدعاء</span>
                            </div>
                            <p className="text-white/80 text-sm">
                              {candidate.firstName} {candidate.lastName} — {job.title}
                            </p>
                            <span
                              className="mt-2 inline-block text-xs font-bold px-3 py-1 rounded-full"
                              style={{ background: 'rgba(255,255,255,0.2)', color: '#fff' }}
                            >
                              {convocOverlay.labelFr} · {convocOverlay.label}
                            </span>
                          </div>
                          <button
                            onClick={() => setConvocOverlay(null)}
                            className="text-white/60 hover:text-white text-2xl leading-none mt-1 transition"
                          >
                            ×
                          </button>
                        </div>
                      </div>

                      {/* Form */}
                      <form onSubmit={handleConvocOverlaySubmit} className="p-6 space-y-4">

                        {/* Date & Heure */}
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1.5">📅 التاريخ *</label>
                            <input
                              type="date" required
                              value={convocForm.interviewDate}
                              onChange={e => setConvocForm2(f => ({ ...f, interviewDate: e.target.value }))}
                              className="w-full border-2 border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none transition"
                              style={{ '--tw-ring-color': convocOverlay.badgeColor }}
                              onFocus={e => e.target.style.borderColor = convocOverlay.badgeColor}
                              onBlur={e => e.target.style.borderColor = '#e5e7eb'}
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1.5">🕐 الساعة *</label>
                            <input
                              type="time" required
                              value={convocForm.interviewTime}
                              onChange={e => setConvocForm2(f => ({ ...f, interviewTime: e.target.value }))}
                              className="w-full border-2 border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none transition"
                              onFocus={e => e.target.style.borderColor = convocOverlay.badgeColor}
                              onBlur={e => e.target.style.borderColor = '#e5e7eb'}
                            />
                          </div>
                        </div>

                        {/* Lieu */}
                        <div>
                          <label className="block text-sm font-semibold text-gray-700 mb-1.5">📍 المكان *</label>
                          <input
                            type="text" required
                            placeholder="مثال: مقر البريد التونسي — قاعة B3"
                            value={convocForm.location}
                            onChange={e => setConvocForm2(f => ({ ...f, location: e.target.value }))}
                            className="w-full border-2 border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none transition"
                            onFocus={e => e.target.style.borderColor = convocOverlay.badgeColor}
                            onBlur={e => e.target.style.borderColor = '#e5e7eb'}
                          />
                        </div>

                        {/* Type */}
                        <div>
                          <label className="block text-sm font-semibold text-gray-700 mb-1.5">🏷️ نوع الاستدعاء</label>
                          <select
                            value={convocForm.type}
                            onChange={e => setConvocForm2(f => ({ ...f, type: e.target.value }))}
                            className="w-full border-2 border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none transition bg-white"
                            onFocus={e => e.target.style.borderColor = convocOverlay.badgeColor}
                            onBlur={e => e.target.style.borderColor = '#e5e7eb'}
                          >
                            <option value="written_test">📝 اختبار كتابي</option>
                            <option value="oral_interview">🎤 اختبار شفاهي</option>
                            <option value="medical_visit">🏥 فحص طبي</option>
                            <option value="prise_de_fonction">✅ تسلم المنصب</option>
                          </select>
                        </div>

                        {/* Note */}
                        <div>
                          <label className="block text-sm font-semibold text-gray-700 mb-1.5">💬 ملاحظة (اختياري)</label>
                          <textarea
                            rows={3}
                            placeholder="أي تعليمات إضافية للمترشح…"
                            value={convocForm.note}
                            onChange={e => setConvocForm2(f => ({ ...f, note: e.target.value }))}
                            className="w-full border-2 border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none transition resize-none"
                            onFocus={e => e.target.style.borderColor = convocOverlay.badgeColor}
                            onBlur={e => e.target.style.borderColor = '#e5e7eb'}
                          />
                        </div>

                        {/* Info box */}
                        <div
                          className="text-xs rounded-xl px-4 py-3"
                          style={{ background: convocOverlay.lightBg, border: `1px solid ${convocOverlay.borderColor}`, color: convocOverlay.badgeColor }}
                        >
                          💡 سيتم إرسال الاستدعاء عبر البريد الإلكتروني للمترشح تلقائياً.
                        </div>

                        {/* Buttons */}
                        <div className="flex gap-3 pt-1">
                          <button
                            type="button"
                            onClick={() => setConvocOverlay(null)}
                            className="flex-1 border-2 border-gray-200 text-gray-600 rounded-xl py-3 text-sm font-semibold hover:bg-gray-50 transition"
                          >
                            إلغاء
                          </button>
                          <button
                            type="submit"
                            disabled={convocSending}
                            className="flex-1 text-white rounded-xl py-3 text-sm font-bold disabled:opacity-50 transition shadow-md hover:shadow-lg"
                            style={{ background: `linear-gradient(135deg, ${convocOverlay.badgeColor}, ${convocOverlay.badgeColor}cc)` }}
                          >
                            {convocSending ? (
                              <span className="flex items-center justify-center gap-2">
                                <Loader2 className="h-4 w-4 animate-spin" /> جاري الإرسال…
                              </span>
                            ) : (
                              <span className="flex items-center justify-center gap-2">
                                <Send className="h-4 w-4" /> إرسال الاستدعاء
                              </span>
                            )}
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle>Informations sur l'offre</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                <div><label className="text-sm font-medium text-gray-600">Poste</label><p className="text-gray-900">{job.title}</p></div>
                <div><label className="text-sm font-medium text-gray-600">Type</label><p className="text-gray-900">{job.type}</p></div>
                <div><label className="text-sm font-medium text-gray-600">Localisation</label><p className="text-gray-900">{job.location}</p></div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle>Notes internes</CardTitle></CardHeader>
              <CardContent>
                <Textarea placeholder="Ajoutez vos notes sur ce candidat..." value={feedback}
                  onChange={(e) => setFeedback(e.target.value)} rows={4} />
                <Button className="w-full mt-2" size="sm"
                  onClick={() => handleStatusChange(application._id || application.id, application.status, feedback)}>
                  <MessageSquare className="h-4 w-4 mr-2" />Sauvegarder les notes
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </DialogContent>
    );
  };

  // ── Render ──
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        <div className="mb-8 flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-1">{t('recruiter.applications.title')}</h1>
            <p className="text-gray-600">Consultez et gérez toutes les candidatures reçues</p>
          </div>

        </div>

        {loading && applications.length === 0 ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-12 w-12 animate-spin text-blue-600" />
          </div>
        ) : (
          <>
            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              {[
                { label:'Total',      value: statusCounts.all      ?? totalCount, color:'text-gray-900',   icon:'📋' },
                { label:'En attente', value: statusCounts.pending   ?? 0,          color:'text-yellow-600', icon:'⏳' },
                { label:'Acceptées',  value: statusCounts.accepted  ?? 0,          color:'text-green-600',  icon:'✅' },
                { label:'Refusées',   value: statusCounts.rejected  ?? 0,          color:'text-red-600',    icon:'❌' },
              ].map(s => (
                <Card key={s.label}>
                  <CardContent className="p-4 text-center">
                    <div className="text-xl mb-1">{s.icon}</div>
                    <div className={`text-2xl font-bold ${s.color}`}>{s.value ?? '—'}</div>
                    <div className="text-sm text-gray-600">{s.label}</div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Filtres */}
            <Card className="mb-6">
              <CardContent className="p-6">
                <div className="flex flex-col md:flex-row gap-4">
                  <div className="flex-1 relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                    <Input placeholder="Rechercher par nom, email ou poste..." value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)} className="pl-10" />
                  </div>
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-full md:w-48"><SelectValue placeholder="Filtrer par statut" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tous les statuts</SelectItem>
                      <SelectItem value="pending">En attente</SelectItem>
                      <SelectItem value="initial_selection">Présélection</SelectItem>
                      <SelectItem value="written_test">Test écrit</SelectItem>
                      <SelectItem value="oral_test">Test oral</SelectItem>
                      <SelectItem value="accepted">Acceptées</SelectItem>
                      <SelectItem value="rejected">Refusées</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={jobFilter} onValueChange={setJobFilter}>
                    <SelectTrigger className="w-full md:w-48"><SelectValue placeholder="Filtrer par offre" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Toutes les offres</SelectItem>
                      {jobs.map(job => (
                        <SelectItem key={job._id || job.id} value={job._id || job.id}>{job.title}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={sortBy} onValueChange={setSortBy}>
                    <SelectTrigger className="w-full md:w-36"><SelectValue placeholder="Trier par" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="date">Date</SelectItem>
                      <SelectItem value="name">Nom</SelectItem>
                      <SelectItem value="job">Poste</SelectItem>
                      <SelectItem value="status">Statut</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            {/* Onglets */}
            <Tabs value={statusFilter} onValueChange={setStatusFilter} className="mb-6">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="all">Toutes ({statusCounts.all})</TabsTrigger>
                <TabsTrigger value="pending">En attente ({statusCounts.pending})</TabsTrigger>
                <TabsTrigger value="accepted">Acceptées ({statusCounts.accepted})</TabsTrigger>
                <TabsTrigger value="rejected">Refusées ({statusCounts.rejected})</TabsTrigger>
              </TabsList>
            </Tabs>

            {/* Liste */}
            <div className="space-y-4">
              {/* Info barre */}
              <div className="flex items-center justify-between text-sm text-gray-500 mb-2">
                <span>
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" /> Chargement…
                    </span>
                  ) : (
                    <>Affichage de <strong>{filteredApplications.length}</strong> sur <strong>{totalCount}</strong> candidatures</>
                  )}
                </span>
                {totalPages > 1 && (
                  <span>Page {page} / {totalPages}</span>
                )}
              </div>

              {filteredApplications.length > 0 ? (
                filteredApplications.map((application) => {
                  const candidate = application.candidateId || {};
                  const job       = application.jobId || {};
                  if (!job.title) return null;

                  const canConvoke = ['initial_selection','written_test','oral_test'].includes(application.status);

                  return (
                    <Card key={application._id || application.id} className="hover:shadow-md transition-shadow">
                      <CardContent className="p-6">
                        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
                          <div className="flex-1">
                            <div className="flex items-start justify-between mb-4">
                              <div>
                                <h3 className="text-lg font-semibold text-gray-900 mb-1">
                                  {candidate.firstName} {candidate.lastName}
                                </h3>
                                <p className="text-gray-600 flex items-center mb-2">
                                  <Briefcase className="h-4 w-4 mr-1" />
                                  Candidature pour : {job.title}
                                </p>
                                <div className="flex items-center text-sm text-gray-500 gap-4">
                                  <span className="flex items-center"><Mail className="h-4 w-4 mr-1" />{candidate.email}</span>
                                  <span className="flex items-center"><Calendar className="h-4 w-4 mr-1" />{new Date(application.createdAt).toLocaleDateString('fr-FR')}</span>
                                </div>
                              </div>
                              {getStatusBadge(application.status)}
                            </div>

                            {application.coverLetter && (
                              <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-md line-clamp-2 mb-4">
                                {application.coverLetter}
                              </p>
                            )}

                            <div className="flex flex-wrap gap-2">
                              {candidate.skills && candidate.skills.slice(0, 4).map((skill, i) => (
                                <Badge key={i} variant="outline" className="text-xs">{skill}</Badge>
                              ))}
                              {candidate.skills && candidate.skills.length > 4 && (
                                <Badge variant="outline" className="text-xs">+{candidate.skills.length - 4}</Badge>
                              )}
                            </div>
                          </div>

                          {/* Actions */}
                          <div className="flex flex-col sm:flex-row lg:flex-col gap-2 lg:ml-6 mt-4 lg:mt-0">
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button variant="outline" size="sm" className="w-full lg:w-36">
                                  <Eye className="h-4 w-4 mr-2" />{t('common.view')}
                                </Button>
                              </DialogTrigger>
                              <ApplicationDetailModal application={application} onClose={() => setSelectedApplication(null)} />
                            </Dialog>

                            {application.status === 'pending' && (
                              <>
                                <Button size="sm" className="w-full lg:w-36 bg-green-600 hover:bg-green-700"
                                  onClick={() => handleStatusChange(application._id || application.id, 'accepted')}>
                                  <CheckCircle className="h-4 w-4 mr-2" />Accepter
                                </Button>
                                <Button variant="outline" size="sm" className="w-full lg:w-36 text-red-600 border-red-200 hover:bg-red-50"
                                  onClick={() => handleStatusChange(application._id || application.id, 'rejected')}>
                                  <XCircle className="h-4 w-4 mr-2" />Refuser
                                </Button>
                              </>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })
              ) : (
                <Card>
                  <CardContent className="text-center py-12">
                    <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      {statusFilter === 'all' ? 'Aucune candidature pour le moment' : 'Aucune candidature avec ce statut'}
                    </h3>
                  </CardContent>
                </Card>
              )}

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 pt-6">
                  <Button
                    variant="outline" size="sm"
                    disabled={page <= 1 || loading}
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    className="flex items-center gap-1"
                  >
                    <ChevronLeft className="h-4 w-4" /> Précédent
                  </Button>

                  <div className="flex gap-1">
                    {Array.from({ length: totalPages }, (_, i) => i + 1)
                      .filter(p => p === 1 || p === totalPages || Math.abs(p - page) <= 2)
                      .reduce((acc, p, idx, arr) => {
                        if (idx > 0 && p - arr[idx - 1] > 1) acc.push('...');
                        acc.push(p);
                        return acc;
                      }, [])
                      .map((p, i) =>
                        p === '...' ? (
                          <span key={`e${i}`} className="px-3 py-1.5 text-gray-400">…</span>
                        ) : (
                          <button
                            key={p}
                            onClick={() => setPage(p)}
                            disabled={loading}
                            className={`w-9 h-9 rounded-lg text-sm font-semibold transition-all ${
                              p === page
                                ? 'bg-blue-600 text-white shadow-md'
                                : 'bg-white border border-gray-200 text-gray-700 hover:border-blue-400 hover:text-blue-600'
                            }`}
                          >
                            {p}
                          </button>
                        )
                      )
                    }
                  </div>

                  <Button
                    variant="outline" size="sm"
                    disabled={page >= totalPages || loading}
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                    className="flex items-center gap-1"
                  >
                    Suivant <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* ── Modal Convocation Individuelle ── */}
      {standaloneModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="bg-gradient-to-r from-indigo-700 to-purple-600 px-6 py-5">
              <h2 className="text-white font-bold text-lg">✉️ Convocation individuelle</h2>
              <p className="text-indigo-200 text-sm mt-0.5">
                Envoyez une convocation directement par nom et prénom, sans candidature liée
              </p>
            </div>

            {standalonePrintUrl ? (
              /* ── Succès : afficher le lien d'impression ── */
              <div className="p-8 text-center space-y-6">
                <div className="text-6xl">🎉</div>
                <div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2">Convocation créée !</h3>
                  <p className="text-gray-500 text-sm">
                    Partagez ce lien avec le candidat. Il pourra imprimer sa convocation en un clic.
                  </p>
                </div>
                <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-4">
                  <p className="text-xs text-indigo-500 mb-2 font-medium">🔗 Lien d'impression :</p>
                  <p className="text-sm font-mono text-indigo-800 break-all">{standalonePrintUrl}</p>
                </div>
                <div className="flex gap-3 justify-center">
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(standalonePrintUrl);
                      toast.success('Lien copié !');
                    }}
                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold transition"
                  >
                    📋 Copier le lien
                  </button>
                  <a
                    href={standalonePrintUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-5 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-xl text-sm font-semibold transition"
                  >
                    🖨️ Aperçu impression
                  </a>
                  <button
                    onClick={() => {
                      setStandaloneModal(false);
                      setStandalonePrintUrl('');
                    }}
                    className="px-5 py-2.5 border border-gray-300 text-gray-700 rounded-xl text-sm font-semibold hover:bg-gray-50 transition"
                  >
                    Fermer
                  </button>
                </div>
              </div>
            ) : (
              /* ── Formulaire ── */
              <form onSubmit={handleStandaloneConvocation} className="p-6 space-y-5">

                {/* Identité du candidat */}
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-indigo-600 mb-3">
                    👤 Identité du candidat
                  </p>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Prénom *</label>
                      <input type="text" required placeholder="Ex : Mohamed"
                        value={standaloneForm.candidateFirstName}
                        onChange={e => setStandaloneForm(f => ({ ...f, candidateFirstName: e.target.value }))}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Nom *</label>
                      <input type="text" required placeholder="Ex : Ben Ali"
                        value={standaloneForm.candidateLastName}
                        onChange={e => setStandaloneForm(f => ({ ...f, candidateLastName: e.target.value }))}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Email (facultatif)</label>
                      <input type="email" placeholder="candidat@email.com"
                        value={standaloneForm.candidateEmail}
                        onChange={e => setStandaloneForm(f => ({ ...f, candidateEmail: e.target.value }))}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">N° CIN (facultatif)</label>
                      <input type="text" placeholder="Ex : 12345678"
                        value={standaloneForm.candidateCin}
                        onChange={e => setStandaloneForm(f => ({ ...f, candidateCin: e.target.value }))}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
                    </div>
                  </div>
                </div>

                {/* Poste */}
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-indigo-600 mb-3">
                    💼 Poste concerné
                  </p>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">Intitulé du poste *</label>
                      <input type="text" required placeholder="Ex : Chargé de clientèle"
                        value={standaloneForm.jobTitle}
                        onChange={e => setStandaloneForm(f => ({ ...f, jobTitle: e.target.value }))}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Référence offre (facultatif)</label>
                      <input type="text" placeholder="Ex : LP-2024-001"
                        value={standaloneForm.jobReference}
                        onChange={e => setStandaloneForm(f => ({ ...f, jobReference: e.target.value }))}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                      <select value={standaloneForm.type}
                        onChange={e => setStandaloneForm(f => ({ ...f, type: e.target.value }))}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400">
                        <option value="oral_interview">🎤 Entretien oral</option>
                        <option value="written_test">📝 Test écrit</option>
                        <option value="medical_visit">🏥 Visite médicale</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Date/Heure/Lieu */}
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-indigo-600 mb-3">
                    📅 Date & Lieu
                  </p>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Date *</label>
                      <input type="date" required value={standaloneForm.interviewDate}
                        onChange={e => setStandaloneForm(f => ({ ...f, interviewDate: e.target.value }))}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Heure *</label>
                      <input type="time" required value={standaloneForm.interviewTime}
                        onChange={e => setStandaloneForm(f => ({ ...f, interviewTime: e.target.value }))}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">Lieu *</label>
                      <input type="text" required placeholder="Ex : Siège La Poste, Tunis — Salle B3"
                        value={standaloneForm.location}
                        onChange={e => setStandaloneForm(f => ({ ...f, location: e.target.value }))}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">Remarque (facultatif)</label>
                      <textarea rows={2} placeholder="Instructions complémentaires..."
                        value={standaloneForm.note}
                        onChange={e => setStandaloneForm(f => ({ ...f, note: e.target.value }))}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 resize-none" />
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setStandaloneModal(false)}
                    className="flex-1 border border-gray-300 text-gray-700 rounded-xl py-2.5 text-sm font-medium hover:bg-gray-50 transition">
                    Annuler
                  </button>
                  <button type="submit" disabled={submittingStandalone}
                    className="flex-1 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white rounded-xl py-2.5 text-sm font-semibold disabled:opacity-50 transition">
                    {submittingStandalone ? '⏳ Envoi…' : '✅ Créer la convocation'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ── Modal Convocation ── */}

      {convocationModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg mx-4 overflow-hidden">
            <div className="bg-gradient-to-r from-amber-600 to-yellow-500 px-6 py-4">
              <h2 className="text-white font-bold text-lg">📋 Créer une convocation</h2>
              <p className="text-amber-100 text-sm mt-0.5">
                {convocationModal.candidateId?.firstName} {convocationModal.candidateId?.lastName}
                {' · '}{convocationModal.jobId?.title}
              </p>
            </div>
            <form onSubmit={handleConvoquer} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Date *</label>
                  <input type="date" required value={convocForm.interviewDate}
                    onChange={e => setConvocForm(f => ({ ...f, interviewDate: e.target.value }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Heure *</label>
                  <input type="time" required value={convocForm.interviewTime}
                    onChange={e => setConvocForm(f => ({ ...f, interviewTime: e.target.value }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Lieu *</label>
                <input type="text" required placeholder="Ex : Siège La Poste, Tunis — Salle B3"
                  value={convocForm.location}
                  onChange={e => setConvocForm(f => ({ ...f, location: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                <select value={convocForm.type}
                  onChange={e => setConvocForm(f => ({ ...f, type: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400">
                  <option value="oral_interview">🎤 Entretien oral</option>
                  <option value="written_test">📝 Test écrit</option>
                  <option value="medical_visit">🏥 Visite médicale</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Remarque (facultatif)</label>
                <textarea rows={3} placeholder="Instructions complémentaires pour le candidat..."
                  value={convocForm.note}
                  onChange={e => setConvocForm(f => ({ ...f, note: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 resize-none" />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setConvocationModal(null)}
                  className="flex-1 border border-gray-300 text-gray-700 rounded-lg py-2.5 text-sm font-medium hover:bg-gray-50 transition">
                  Annuler
                </button>
                <button type="submit" disabled={submittingConvoc}
                  className="flex-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg py-2.5 text-sm font-medium disabled:opacity-50 transition">
                  {submittingConvoc ? '⏳ Envoi…' : '✅ Confirmer et envoyer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ApplicationsManagementPage;
