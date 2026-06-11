import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { convocationService, standaloneConvocationService } from '../../services/api';
import { toast } from 'sonner';

/* ─── Labels ─── */
const TYPE_LABELS_AR = {
  oral_interview: 'اختبار شفاهي',
  written_test: 'اختبار كتابي',
  medical_visit: 'فحص طبي',
  prise_de_fonction: 'التسلم للمنصب',
};
const TYPE_LABELS_FR = {
  oral_interview: 'Entretien oral',
  written_test: 'Test écrit',
  medical_visit: 'Visite médicale',
  prise_de_fonction: 'Prise de fonction',
};

/* ─── Charte La Poste Tunisienne ─── */
/* Navy Blue: #1B2B7A  |  Yellow: #FFD100  */
const TYPE_THEME = {
  written_test:      { badge: '#1B2B7A', light: '#eef1fb', border: '#9aaad4' },
  oral_interview:    { badge: '#243a9c', light: '#eef1fb', border: '#7b94cc' },
  medical_visit:     { badge: '#FFD100', light: '#fffbe6', border: '#f5d800', text: '#1B2B7A' },
  prise_de_fonction: { badge: '#1B2B7A', light: '#eef1fb', border: '#9aaad4' },
};

/* Étapes triées dans l'ordre du processus */
const STAGE_ORDER = ['written_test', 'oral_interview', 'medical_visit', 'prise_de_fonction'];
const STAGE_LABELS = {
  written_test: { step: 'Étape 1', label: 'Test Écrit', ar: 'الاختبار الكتابي' },
  oral_interview: { step: 'Étape 2', label: 'Entretien Oral', ar: 'الاختبار الشفاهي' },
  medical_visit: { step: 'Étape 3', label: 'Visite Médicale', ar: 'الفحص الطبي' },
  prise_de_fonction: { step: 'Étape 4', label: 'Prise de Fonction', ar: 'التسلم للمنصب' },
};

const STATUS_LABELS = { sent: 'Envoyée', confirmed: 'Confirmée', cancelled: 'Annulée' };
const STATUS_COLORS = {
  sent:      { bg: '#eef1fb', text: '#1B2B7A' },
  confirmed: { bg: '#fffbe6', text: '#7a6000', border: '#FFD100' },
  cancelled: { bg: '#fee2e2', text: '#b91c1c' },
};

const formatDate = (d) =>
  d ? new Date(d).toLocaleDateString('fr-TN', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' }) : '—';

const formatDateAr = (d) =>
  d ? new Date(d).toLocaleDateString('ar-TN', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' }) : '—';

/* ─── Composant carte de convocation ─── */
function ConvocationCard({ conv, isStandalone = false }) {
  const type = conv.type || 'oral_interview';
  const theme = TYPE_THEME[type] || TYPE_THEME['oral_interview'];
  const isPast = new Date(conv.interviewDate) < new Date();
  const isCancelled = conv.status === 'cancelled';
  const jobTitle = isStandalone ? (conv.jobTitle || '—') : (conv.job?.title || '—');
  const jobRef = isStandalone ? conv.jobReference : conv.job?.reference;

  return (
    <div
      className={`rounded-2xl overflow-hidden shadow-sm transition-all duration-200 hover:shadow-lg ${isCancelled ? 'opacity-60' : ''}`}
      style={{ border: `1.5px solid ${theme.border}`, background: '#fff' }}
    >
      {/* Bandeau header */}
      <div
        className="px-5 py-3 flex items-center justify-between"
        style={{ background: theme.badge }}
      >
        <div>
          <p className="font-bold text-sm" style={{ color: theme.text || '#fff' }}>{TYPE_LABELS_FR[type]}</p>
          <p className="text-xs" style={{ color: theme.text ? 'rgba(27,43,122,0.65)' : 'rgba(255,255,255,0.7)' }}>{TYPE_LABELS_AR[type]}</p>
        </div>
        <div className="flex items-center gap-2">
          {!isPast && !isCancelled && (
            <span
              className="text-xs font-bold px-3 py-1 rounded-full"
              style={theme.badge === '#FFD100'
                ? { background: '#1B2B7A', color: '#FFD100' }
                : { background: '#FFD100', color: '#1B2B7A' }}
            >
              À venir
            </span>
          )}
          {isPast && !isCancelled && (
            <span
              className="text-xs px-3 py-1 rounded-full font-medium"
              style={{ background: 'rgba(255,255,255,0.2)', color: theme.text || '#fff' }}
            >
              Passé
            </span>
          )}
          {isCancelled && (
            <span className="text-xs px-3 py-1 rounded-full font-medium" style={{ background: '#fee2e2', color: '#b91c1c' }}>
              Annulée
            </span>
          )}
          {/* Bouton PDF standalone */}
          {isStandalone && conv.printUrl && (
            <a
              href={conv.printUrl}
              target="_blank"
              rel="noreferrer"
              className="text-xs font-bold px-3 py-1.5 rounded-full transition"
              style={{ background: 'rgba(255,255,255,0.2)', color: theme.text || '#fff' }}
              onClick={e => e.stopPropagation()}
            >
              PDF
            </a>
          )}
          {/* Bouton PDF convocation classique */}
          {!isStandalone && !isCancelled && (
            <a
              href={`/convocation/application-print/${conv._id}`}
              target="_blank"
              rel="noreferrer"
              className="text-xs font-bold px-3 py-1.5 rounded-full transition"
              style={theme.badge === '#FFD100'
                ? { background: '#1B2B7A', color: '#FFD100' }
                : { background: '#FFD100', color: '#1B2B7A' }}
              onClick={e => e.stopPropagation()}
            >
              PDF
            </a>
          )}
        </div>
      </div>

      {/* Corps */}
      <div className="px-5 py-4">
        <h3 className="text-base font-bold text-gray-900 mb-0.5">{jobTitle}</h3>
        {jobRef && <p className="text-xs text-gray-400 mb-3">Réf : {jobRef}</p>}

        {/* Infos principales */}
        <div className="grid grid-cols-3 gap-3 mt-3">
          <InfoBox label="Date" value={formatDate(conv.interviewDate)} />
          <InfoBox label="Heure" value={conv.interviewTime || '—'} />
          <InfoBox label="Lieu" value={conv.location || '—'} />
        </div>

        {/* Statut (convocations classiques) */}
        {!isStandalone && conv.status && (
          <div className="mt-3 flex items-center gap-2">
            <span
              className="text-xs font-semibold px-3 py-1 rounded-full"
              style={{
                background: STATUS_COLORS[conv.status]?.bg || '#f3f4f6',
                color: STATUS_COLORS[conv.status]?.text || '#374151',
              }}
            >
              {STATUS_LABELS[conv.status] || conv.status}
            </span>
            {conv.createdAt && (
              <span className="text-xs text-gray-400">
                Envoyée le {new Date(conv.createdAt).toLocaleDateString('fr-TN')}
              </span>
            )}
          </div>
        )}

        {/* Note */}
        {conv.note && (
          <div
            className="mt-3 rounded-xl px-4 py-3 text-sm"
            style={{ background: theme.light, border: `1px solid ${theme.border}` }}
          >
            <span className="font-semibold">Remarque : </span>{conv.note}
          </div>
        )}

        {/* Message d'action si à venir */}
        {!isPast && !isCancelled && (
          <div
            className="mt-3 rounded-xl px-4 py-3 text-xs"
            style={{ background: '#eef1fb', border: '1px solid #9aaad4', color: '#1B2B7A' }}
          >
            Présentez-vous muni(e) de votre <strong>CIN</strong> et de vos <strong>documents de candidature</strong>.
          </div>
        )}
      </div>
    </div>
  );
}

function InfoBox({ label, value }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs font-medium" style={{ color: '#1B2B7A', opacity: 0.6 }}>{label}</span>
      <span className="text-sm font-semibold text-gray-800 break-words leading-tight">{value}</span>
    </div>
  );
}

/* ─── Page principale ─── */
export default function ConvocationsPage() {
  const { t } = useTranslation();
  const [convocations, setConvocations] = useState([]);   // liées aux candidatures
  const [standalone, setStandalone] = useState([]);   // PDF individuelles
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all'); // 'all' | type key

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [classicRes, standaloneRes] = await Promise.allSettled([
        convocationService.getMyConvocations({}),
        standaloneConvocationService.getMy(),
      ]);
      if (classicRes.status === 'fulfilled') setConvocations(classicRes.value?.data || []);
      if (standaloneRes.status === 'fulfilled') setStandalone(standaloneRes.value?.data || []);
    } catch {
      toast.error('Erreur lors du chargement des convocations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, []);

  /* Regrouper toutes les convos par type */
  const allConvocs = [
    ...convocations.map(c => ({ ...c, _isStandalone: false })),
    ...standalone.map(c => ({ ...c, _isStandalone: true })),
  ];

  // Grouper par type
  const byType = {};
  allConvocs.forEach(c => {
    const t = c.type || 'oral_interview';
    if (!byType[t]) byType[t] = [];
    byType[t].push(c);
  });

  const totalUpcoming = allConvocs.filter(
    c => c.status !== 'cancelled' && new Date(c.interviewDate) >= new Date()
  ).length;

  const totalCancelled = allConvocs.filter(c => c.status === 'cancelled').length;

  // Filtrage selon l'onglet actif
  const displayConvocs = activeTab === 'all'
    ? allConvocs
    : allConvocs.filter(c => c.type === activeTab);

  // Types présents
  const presentTypes = STAGE_ORDER.filter(t => byType[t]?.length > 0);

  return (
    <div className="min-h-screen page-bg py-8 px-4">
      <div className="max-w-4xl mx-auto">

        {/* ── Header ── */}
        <div className="page-header rounded-2xl mb-8">
          <h1 className="text-3xl font-bold">{t('candidate.convocations.title')}</h1>
          <p className="mt-1" style={{ color: 'rgba(255,255,255,0.75)' }}>
            Consultez vos convocations aux différentes étapes du recrutement — La Poste Tunisienne
          </p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-48 text-gray-400">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 mr-3" style={{ borderColor: '#1B2B7A' }} />
            {t('common.loading')}
          </div>
        ) : allConvocs.length === 0 ? (
          /* ── Vide ── */
          <div className="bg-white rounded-2xl shadow-sm p-16 text-center" style={{ border: '1.5px solid #9aaad4' }}>
            <div className="text-4xl font-bold mb-4" style={{ color: '#1B2B7A', opacity: 0.2 }}>—</div>
            <h3 className="text-lg font-semibold mb-2" style={{ color: '#1B2B7A' }}>{t('candidate.convocations.empty')}</h3>
            <p className="text-gray-400 text-sm">
              {t('candidate.convocations.emptyHint')}
            </p>
          </div>
        ) : (
          <>
            {/* ── Onglets par étape ── */}
            <div className="flex gap-2 mb-6 flex-wrap">
              <button
                onClick={() => setActiveTab('all')}
                className={`px-4 py-2 rounded-full text-sm font-semibold transition-all duration-150 ${activeTab === 'all'
                    ? 'text-white shadow-md'
                    : 'bg-white text-gray-600 border border-gray-200 hover:border-gray-400'
                  }`}
                style={activeTab === 'all' ? { background: '#1B2B7A' } : {}}
              >
                Toutes ({allConvocs.length})
              </button>
              {presentTypes.map(t => {
                const theme = TYPE_THEME[t] || TYPE_THEME['oral_interview'];
                const isActive = activeTab === t;
                return (
                  <button
                    key={t}
                    onClick={() => setActiveTab(t)}
                    className={`px-4 py-2 rounded-full text-sm font-semibold transition-all duration-150 ${
                      isActive ? 'shadow-md' : 'bg-white border border-gray-200 hover:border-gray-400'
                    }`}
                    style={isActive
                      ? { background: theme.badge, color: theme.text || '#fff' }
                      : { color: '#1B2B7A' }}
                  >
                    {TYPE_LABELS_FR[t]} ({byType[t].length})
                  </button>
                );
              })}
            </div>

            {/* ── Vue "Toutes" : groupée par étape avec timeline ── */}
            {activeTab === 'all' ? (
              <div className="space-y-8">
                {presentTypes.map((type, idx) => {
                  const theme = TYPE_THEME[type] || TYPE_THEME['oral_interview'];
                  const stage = STAGE_LABELS[type];
                  const convos = byType[type] || [];
                  return (
                    <div key={type}>
                      {/* En-tête de section */}
                      <div className="flex items-center gap-4 mb-4">
                        <div
                          className="flex items-center justify-center w-10 h-10 rounded-full font-bold text-sm shadow-sm flex-shrink-0"
                          style={{ background: theme.badge, color: theme.text || '#fff' }}
                        >
                          {idx + 1}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <h2 className="text-base font-bold" style={{ color: '#1B2B7A' }}>{stage?.label}</h2>
                            <span
                              className="text-xs px-2 py-0.5 rounded-full font-medium"
                              style={{ background: theme.light, color: theme.badge === '#FFD100' ? '#7a6000' : theme.badge }}
                            >
                              {stage?.ar}
                            </span>
                            <span className="text-xs text-gray-400">{stage?.step}</span>
                          </div>
                          <p className="text-xs text-gray-400">{convos.length} convocation{convos.length > 1 ? 's' : ''}</p>
                        </div>
                        <div className="h-px flex-1" style={{ background: theme.border }} />
                      </div>

                      {/* Cards */}
                      <div className="space-y-3 pl-5 border-l-2" style={{ borderColor: '#1B2B7A', borderOpacity: 0.3 }}>
                        {convos.map(conv => (
                          <ConvocationCard
                            key={conv._id}
                            conv={conv}
                            isStandalone={conv._isStandalone}
                          />
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              /* ── Vue filtrée par type ── */
              <div className="space-y-4">
                {displayConvocs.map(conv => (
                  <ConvocationCard
                    key={conv._id}
                    conv={conv}
                    isStandalone={conv._isStandalone}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
