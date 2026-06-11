import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import {
  ArrowLeft, User, Mail, Phone, MapPin, Calendar,
  GraduationCap, Briefcase, FileText, Download, Eye,
  CheckCircle, XCircle, Clock, Star, MessageSquare,
  Loader2, AlertCircle, ExternalLink, Building2, Hash
} from 'lucide-react';
import { applicationService } from '../../services/api';
import { toast } from 'sonner';

const API_BASE = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

// ─────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────
const STATUS_MAP = {
  pending:           { label: 'En attente',           color: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
  initial_selection: { label: 'Présélection',         color: 'bg-blue-100 text-blue-800 border-blue-200' },
  written_test:      { label: 'Test écrit',            color: 'bg-purple-100 text-purple-800 border-purple-200' },
  oral_test:         { label: 'Test oral',             color: 'bg-orange-100 text-orange-800 border-orange-200' },
  accepted:          { label: 'Accepté ✓',            color: 'bg-green-100 text-green-800 border-green-200' },
  rejected:          { label: 'Refusé',               color: 'bg-red-100 text-red-800 border-red-200' },
  withdrawn:         { label: 'Retiré',               color: 'bg-gray-100 text-gray-600 border-gray-200' },
};

const DOC_LIST = [
  { key: 'cvFile',            label: 'Curriculum Vitae',         labelAr: 'السيرة الذاتية',        icon: '📄' },
  { key: 'cinDoc',            label: 'CIN',                      labelAr: 'بطاقة التعريف',          icon: '🪪' },
  { key: 'gradeReportDoc',    label: 'Relevé de notes',          labelAr: 'بطاقة الأعداد',          icon: '📊' },
  { key: 'schoolCertDoc',     label: 'Certificat scolaire',      labelAr: 'الشهادة المدرسية',       icon: '🎓' },
  { key: 'drivingLicenseDoc', label: 'Permis de conduire',       labelAr: 'رخصة السياقة',           icon: '🚗' },
];

const getStatusBadge = (status) => {
  const s = STATUS_MAP[status] || { label: status, color: 'bg-gray-100 text-gray-600 border-gray-200' };
  return (
    <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold border ${s.color}`}>
      {s.label}
    </span>
  );
};

const buildUrl = (path) => {
  if (!path) return null;
  if (path.startsWith('http')) return path;
  return `${API_BASE}/${path.replace(/^\//, '')}`;
};

// ─────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────
const CandidateProfileViewPage = () => {
  const { applicationId } = useParams();
  const navigate = useNavigate();

  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notes, setNotes] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // ── Load application ──
  useEffect(() => {
    const fetchApplication = async () => {
      setLoading(true);
      try {
        const res = await applicationService.getApplicationById(applicationId);
        if (res.success && res.data) {
          setApplication(res.data);
          setNotes(res.data.recruiterNotes || '');
        } else {
          setError('Candidature introuvable.');
        }
      } catch (err) {
        console.error(err);
        setError('Impossible de charger la candidature.');
      } finally {
        setLoading(false);
      }
    };
    if (applicationId) fetchApplication();
  }, [applicationId]);

  // ── Update status ──
  const handleStatusChange = async (newStatus) => {
    setUpdatingStatus(true);
    try {
      const res = await applicationService.updateApplicationStatus(
        application._id || application.id,
        { status: newStatus, recruiterNotes: notes }
      );
      if (res.success) {
        setApplication(prev => ({ ...prev, status: newStatus }));
        toast.success(`Statut mis à jour : ${STATUS_MAP[newStatus]?.label || newStatus}`);
      }
    } catch (err) {
      toast.error("Erreur lors de la mise à jour du statut");
    } finally {
      setUpdatingStatus(false);
    }
  };

  // ── Save notes ──
  const handleSaveNotes = async () => {
    setSavingNotes(true);
    try {
      const res = await applicationService.updateApplicationStatus(
        application._id || application.id,
        { status: application.status, recruiterNotes: notes }
      );
      if (res.success) {
        toast.success('Notes sauvegardées');
      }
    } catch (err) {
      toast.error("Erreur lors de la sauvegarde");
    } finally {
      setSavingNotes(false);
    }
  };

  // ── Loading ──
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Chargement du profil candidat…</p>
        </div>
      </div>
    );
  }

  // ── Error ──
  if (error || !application) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-8 pb-6 text-center">
            <AlertCircle className="h-14 w-14 text-red-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Candidature introuvable</h3>
            <p className="text-gray-500 mb-6">{error}</p>
            <Button onClick={() => navigate(-1)} variant="outline">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Retour
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const candidate = application.candidateId || application.candidate || {};
  const job       = application.jobId       || application.job       || {};
  const docs      = DOC_LIST.filter(d => application[d.key]);

  const stepButtons = [
    { next: 'initial_selection', label: '✓ Présélection',    cls: 'bg-blue-600 hover:bg-blue-700 text-white' },
    { next: 'written_test',      label: '📝 Test écrit',     cls: 'bg-purple-600 hover:bg-purple-700 text-white' },
    { next: 'oral_test',         label: '🎤 Test oral',      cls: 'bg-orange-500 hover:bg-orange-600 text-white' },
    { next: 'accepted',          label: '✅ Accepter',       cls: 'bg-green-600 hover:bg-green-700 text-white' },
  ].filter(s => s.next !== application.status);

  const isFinal = ['accepted', 'rejected', 'withdrawn'].includes(application.status);

  return (
    <div className="min-h-screen bg-gray-50">

      {/* ── Hero Header ── */}
      <div className="bg-gradient-to-r from-blue-900 via-blue-800 to-blue-700 text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Breadcrumb */}
          <button
            onClick={() => navigate(-1)}
            className="flex items-center text-blue-200 hover:text-white mb-6 transition-colors text-sm"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Retour aux candidatures
          </button>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
            {/* Avatar */}
            <div className="relative flex-shrink-0">
              {buildUrl(candidate.profilePicture) ? (
                <img
                  src={buildUrl(candidate.profilePicture)}
                  alt="Photo"
                  className="h-24 w-24 rounded-2xl object-cover ring-4 ring-white/30"
                />
              ) : (
                <div className="h-24 w-24 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center ring-4 ring-white/30">
                  <span className="text-3xl font-bold text-white">
                    {(candidate.firstName?.[0] || '?').toUpperCase()}
                    {(candidate.lastName?.[0]  || '').toUpperCase()}
                  </span>
                </div>
              )}
            </div>

            {/* Name + Info */}
            <div className="flex-1">
              <h1 className="text-3xl font-bold mb-1">
                {candidate.firstName} {candidate.lastName}
              </h1>
              {application.nameArabic && (
                <p className="text-blue-200 text-lg mb-2" dir="rtl">{application.nameArabic}</p>
              )}
              <div className="flex flex-wrap items-center gap-3 text-blue-100 text-sm">
                {candidate.email && (
                  <span className="flex items-center gap-1.5">
                    <Mail className="h-4 w-4" />
                    {candidate.email}
                  </span>
                )}
                {(application.mobilePhone || candidate.phone) && (
                  <span className="flex items-center gap-1.5">
                    <Phone className="h-4 w-4" />
                    {application.mobilePhone || candidate.phone}
                  </span>
                )}
              </div>
              <div className="mt-3">{getStatusBadge(application.status)}</div>
            </div>

            {/* Job info */}
            <div className="bg-white/10 backdrop-blur rounded-xl p-4 text-sm min-w-0 sm:min-w-[220px]">
              <p className="text-blue-200 mb-1 text-xs uppercase tracking-wide font-semibold">Poste visé</p>
              <p className="font-bold text-white text-base leading-tight">{job.title || '—'}</p>
              {job.location && (
                <p className="text-blue-200 mt-1 flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" /> {job.location}
                </p>
              )}
              {job.type && (
                <p className="text-blue-200 mt-1 flex items-center gap-1">
                  <Briefcase className="h-3.5 w-3.5" /> {job.type}
                </p>
              )}
              <p className="text-blue-300 mt-2 text-xs flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                Candidature : {new Date(application.createdAt).toLocaleDateString('fr-FR')}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Body ── */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* ══ LEFT COLUMN (main infos) ══ */}
          <div className="lg:col-span-2 space-y-6">

            {/* Informations personnelles */}
            <Card className="shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <User className="h-5 w-5 text-blue-600" />
                  Informations personnelles
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <InfoField label="Nom complet" value={`${candidate.firstName || ''} ${candidate.lastName || ''}`} />
                  {application.nameArabic && (
                    <InfoField label="الاسم بالعربية" value={application.nameArabic} rtl />
                  )}
                  <InfoField label="Email" value={candidate.email} icon={<Mail className="h-4 w-4 text-gray-400" />} />
                  <InfoField
                    label="Téléphone"
                    value={application.mobilePhone || candidate.phone || 'Non renseigné'}
                    icon={<Phone className="h-4 w-4 text-gray-400" />}
                  />
                  {application.cinNumber && (
                    <InfoField label="Numéro CIN" value={application.cinNumber} icon={<Hash className="h-4 w-4 text-gray-400" />} mono />
                  )}
                  {application.dateOfBirth && (
                    <InfoField
                      label="Date de naissance"
                      value={new Date(application.dateOfBirth).toLocaleDateString('fr-FR')}
                      icon={<Calendar className="h-4 w-4 text-gray-400" />}
                    />
                  )}
                  {application.address && (
                    <div className="col-span-2">
                      <InfoField
                        label="Adresse"
                        value={application.address}
                        icon={<MapPin className="h-4 w-4 text-gray-400" />}
                        rtl
                      />
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Niveau d'études */}
            {(application.educationLevel || application.annualAverage != null) && (
              <Card className="shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <GraduationCap className="h-5 w-5 text-purple-600" />
                    Formation & Niveau d'études
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    {application.educationLevel && (
                      <InfoField label="Niveau d'études" value={application.educationLevel} />
                    )}
                    {application.annualAverage != null && (
                      <div>
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Moyenne annuelle</p>
                        <span className="text-3xl font-bold text-blue-700">{application.annualAverage}</span>
                        <span className="text-gray-500 text-lg"> / 20</span>
                      </div>
                    )}
                  </div>
                  {candidate.education && (
                    <div className="mt-4 pt-4 border-t">
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Parcours</p>
                      <p className="text-gray-700 whitespace-pre-wrap text-sm">{candidate.education}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Expérience & Compétences */}
            {(candidate.experience || (candidate.skills && candidate.skills.length > 0)) && (
              <Card className="shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Briefcase className="h-5 w-5 text-green-600" />
                    Expérience & Compétences
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-5">
                  {candidate.experience && (
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Expérience professionnelle</p>
                      <p className="text-gray-700 whitespace-pre-wrap text-sm bg-gray-50 p-3 rounded-lg">{candidate.experience}</p>
                    </div>
                  )}
                  {candidate.skills && candidate.skills.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Compétences</p>
                      <div className="flex flex-wrap gap-2">
                        {candidate.skills.map((skill, i) => (
                          <Badge key={i} variant="secondary" className="text-sm px-3 py-1 bg-blue-50 text-blue-700 border border-blue-200">
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Lettre de motivation */}
            {application.coverLetter && (
              <Card className="shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <FileText className="h-5 w-5 text-amber-600" />
                    Lettre de motivation
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="bg-amber-50 border border-amber-100 rounded-xl p-4">
                    <p className="text-gray-800 whitespace-pre-wrap text-sm leading-relaxed" dir="rtl">
                      {application.coverLetter}
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Documents */}
            <Card className="shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <FileText className="h-5 w-5 text-indigo-600" />
                  Documents du dossier
                </CardTitle>
              </CardHeader>
              <CardContent>
                {docs.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {docs.map(doc => {
                      const url = buildUrl(application[doc.key]);
                      return (
                        <a
                          key={doc.key}
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-3 p-3 rounded-xl border-2 border-green-200 bg-green-50 hover:bg-green-100 hover:border-green-300 transition-all group"
                        >
                          <span className="text-2xl">{doc.icon}</span>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-gray-800 truncate">{doc.label}</p>
                            <p className="text-xs text-gray-500">{doc.labelAr}</p>
                          </div>
                          <Download className="h-4 w-4 text-green-600 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                        </a>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-6 text-gray-400">
                    <FileText className="h-10 w-10 mx-auto mb-2 opacity-30" />
                    <p className="text-sm">Aucun document soumis</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Timeline */}
            {application.timeline && application.timeline.length > 0 && (
              <Card className="shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Clock className="h-5 w-5 text-gray-600" />
                    Historique du dossier
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="relative pl-6 border-l-2 border-blue-100 space-y-4">
                    {[...application.timeline].reverse().map((entry, i) => {
                      const s = STATUS_MAP[entry.status] || { label: entry.status, color: 'bg-gray-100 text-gray-600' };
                      return (
                        <div key={i} className="relative">
                          <div className="absolute -left-[29px] top-1 h-4 w-4 rounded-full bg-blue-600 border-2 border-white" />
                          <div className="flex items-start gap-3 flex-wrap">
                            <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${s.color}`}>{s.label}</span>
                            <p className="text-xs text-gray-400 mt-0.5">
                              {new Date(entry.date).toLocaleString('fr-FR')}
                            </p>
                          </div>
                          {entry.note && <p className="text-xs text-gray-500 mt-1 ml-0">{entry.note}</p>}
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* ══ RIGHT COLUMN (actions) ══ */}
          <div className="space-y-6">

            {/* Statut & Actions */}
            <Card className="shadow-sm sticky top-4">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Actions sur la candidature</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-center py-2">
                  {getStatusBadge(application.status)}
                </div>

                {/* Étapes */}
                {!isFinal && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Faire avancer le dossier</p>
                    {stepButtons.map(s => (
                      <Button
                        key={s.next}
                        className={`w-full text-sm ${s.cls}`}
                        onClick={() => handleStatusChange(s.next)}
                        disabled={updatingStatus}
                      >
                        {updatingStatus ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : null}
                        {s.label}
                      </Button>
                    ))}
                    <Button
                      variant="outline"
                      className="w-full text-red-600 border-red-200 hover:bg-red-50 text-sm"
                      onClick={() => handleStatusChange('rejected')}
                      disabled={updatingStatus}
                    >
                      <XCircle className="h-4 w-4 mr-1.5" />
                      Refuser le dossier
                    </Button>
                  </div>
                )}

                {isFinal && (
                  <div className={`rounded-xl p-3 text-center text-sm font-medium ${
                    application.status === 'accepted' ? 'bg-green-50 text-green-700' :
                    application.status === 'rejected' ? 'bg-red-50 text-red-700' : 'bg-gray-50 text-gray-600'
                  }`}>
                    Dossier {STATUS_MAP[application.status]?.label}
                  </div>
                )}

                {/* Contacter */}
                {candidate.email && (
                  <a
                    href={`mailto:${candidate.email}?subject=Votre candidature au poste de ${job.title || ''}&body=Bonjour ${candidate.firstName} ${candidate.lastName},%0D%0A%0D%0A`}
                    className="flex items-center justify-center gap-2 w-full border border-gray-200 rounded-lg py-2.5 px-3 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    <Mail className="h-4 w-4" />
                    Contacter par email
                  </a>
                )}
              </CardContent>
            </Card>

            {/* Notes recruteur */}
            <Card className="shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <MessageSquare className="h-4 w-4 text-gray-500" />
                  Notes internes
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Textarea
                  placeholder="Notez vos observations sur ce candidat (visible uniquement par les recruteurs)…"
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  rows={5}
                  className="text-sm resize-none"
                />
                <Button
                  className="w-full"
                  size="sm"
                  onClick={handleSaveNotes}
                  disabled={savingNotes}
                >
                  {savingNotes
                    ? <><Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Sauvegarde…</>
                    : <><Star className="h-3.5 w-3.5 mr-1.5" /> Sauvegarder les notes</>
                  }
                </Button>
              </CardContent>
            </Card>

            {/* Lien vers le poste */}
            {job._id && (
              <Card className="shadow-sm">
                <CardContent className="p-4">
                  <p className="text-xs text-gray-500 mb-2 font-semibold uppercase tracking-wide">Offre d'emploi</p>
                  <p className="font-semibold text-gray-900 mb-1">{job.title}</p>
                  {job.location && (
                    <p className="text-sm text-gray-500 flex items-center gap-1 mb-3">
                      <Building2 className="h-3.5 w-3.5" /> {job.location}
                    </p>
                  )}
                  <Button variant="outline" size="sm" className="w-full" asChild>
                    <Link to={`/jobs/${job._id}`} target="_blank">
                      <ExternalLink className="h-3.5 w-3.5 mr-1.5" />
                      Voir l'offre
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────
// Tiny helper component
// ─────────────────────────────────────────────
const InfoField = ({ label, value, icon, rtl, mono }) => (
  <div>
    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">{label}</p>
    <div className={`flex items-center gap-1.5 ${rtl ? 'flex-row-reverse justify-end' : ''}`}>
      {icon}
      <p className={`text-gray-900 text-sm ${mono ? 'font-mono' : ''}`} dir={rtl ? 'rtl' : undefined}>
        {value || '—'}
      </p>
    </div>
  </div>
);

export default CandidateProfileViewPage;
