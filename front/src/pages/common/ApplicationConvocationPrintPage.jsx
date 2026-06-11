import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { convocationService } from '../../services/api';

/* ── Labels ── */
const TYPE_LABELS = {
  oral_interview:    'Entretien oral — اختبار شفاهي',
  written_test:      'Test écrit — اختبار كتابي',
  medical_visit:     'Visite médicale — فحص طبي',
  prise_de_fonction: 'Prise de fonction — تسلم المنصب',
};

const TYPE_ICONS = {
  oral_interview:    '🎤',
  written_test:      '📝',
  medical_visit:     '🏥',
  prise_de_fonction: '✅',
};

const formatDate = (d) =>
  d ? new Date(d).toLocaleDateString('fr-TN', {
    weekday: 'long', day: '2-digit', month: 'long', year: 'numeric',
  }) : '—';

const formatDateAr = (d) =>
  d ? new Date(d).toLocaleDateString('ar-TN', {
    weekday: 'long', day: '2-digit', month: 'long', year: 'numeric',
  }) : '—';

/* ── Composant ligne info ── */
function InfoRow({ label, value, mono, wide }) {
  return (
    <div style={{ gridColumn: wide ? '1 / -1' : undefined }}>
      <p style={{ fontSize: 10, color: '#6b7280', marginBottom: 2, textTransform: 'uppercase', letterSpacing: 1 }}>{label}</p>
      <p style={{ fontSize: 14, fontWeight: 700, color: '#111827', fontFamily: mono ? 'monospace' : undefined }}>
        {value || '—'}
      </p>
    </div>
  );
}

export default function ApplicationConvocationPrintPage() {
  const { id } = useParams();
  const [conv,    setConv]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');

  useEffect(() => {
    convocationService.getConvocationById(id)
      .then(res => setConv(res.data))
      .catch(err => setError(err.message || 'Convocation introuvable'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f4f6fb' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ width: 48, height: 48, border: '3px solid #e5e7eb', borderTopColor: '#1B2B7A', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 16px' }} />
        <p style={{ color: '#6b7280' }}>Chargement de la convocation…</p>
        <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
      </div>
    </div>
  );

  if (error) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f4f6fb' }}>
      <div style={{ textAlign: 'center', maxWidth: 400, padding: 32 }}>
        <div style={{ fontSize: 64, marginBottom: 16 }}>❌</div>
        <h2 style={{ fontSize: 22, fontWeight: 800, color: '#1B2B7A', marginBottom: 8 }}>Convocation introuvable</h2>
        <p style={{ color: '#6b7280' }}>{error}</p>
      </div>
    </div>
  );

  const candidate = conv.candidate || {};
  const job       = conv.job || {};
  const typeLabel = TYPE_LABELS[conv.type] || conv.type;
  const typeIcon  = TYPE_ICONS[conv.type]  || '📋';

  return (
    <>
      {/* ── Barre d'action (masquée à l'impression) ── */}
      <div className="no-print" style={{
        background: 'linear-gradient(135deg,#0f1c56,#1B2B7A)',
        padding: '12px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, color: '#fff' }}>
          <span style={{ fontSize: 24 }}>🏛️</span>
          <div>
            <p style={{ fontWeight: 700, fontSize: 14, margin: 0 }}>La Poste Tunisienne</p>
            <p style={{ fontSize: 12, color: 'rgba(255,209,0,0.85)', margin: 0 }}>Portail de Recrutement</p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            onClick={() => window.history.back()}
            style={{ padding: '8px 18px', borderRadius: 20, border: '1px solid rgba(255,255,255,0.3)', background: 'transparent', color: '#fff', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}
          >
            ← Retour
          </button>
          <button
            onClick={() => window.print()}
            style={{ padding: '8px 20px', borderRadius: 20, border: 'none', background: '#FFD100', color: '#1B2B7A', cursor: 'pointer', fontSize: 13, fontWeight: 800 }}
          >
            🖨️ Imprimer / Enregistrer PDF
          </button>
        </div>
      </div>

      {/* ── Page A4 ── */}
      <div style={{ minHeight: '100vh', background: '#e8ecf5', padding: '32px 16px' }}>
        <div className="convocation-document" style={{
          maxWidth: 800, margin: '0 auto', background: '#fff',
          boxShadow: '0 8px 40px rgba(0,0,0,0.15)', borderRadius: 12, overflow: 'hidden',
        }}>

          {/* ── En-tête officielle ── */}
          <div style={{
            background: 'linear-gradient(135deg,#0f1c56 0%,#1B2B7A 60%,#2a3d9e 100%)',
            padding: '28px 40px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          }}>
            <div style={{ color: '#fff' }}>
              <p style={{ fontSize: 10, letterSpacing: 3, color: 'rgba(255,209,0,0.85)', margin: '0 0 6px', textTransform: 'uppercase' }}>
                الجمهورية التونسية
              </p>
              <h1 style={{ fontSize: 20, fontWeight: 800, margin: '0 0 4px', lineHeight: 1.2 }}>
                الديوان الوطني للبريد التونسي
              </h1>
              <p style={{ fontSize: 13, margin: 0, color: 'rgba(255,255,255,0.75)' }}>
                La Poste Tunisienne — Direction des Ressources Humaines
              </p>
            </div>
            <div style={{ textAlign: 'center', color: '#fff' }}>
              <div style={{ fontSize: 52 }}>🏛️</div>
              <p style={{ fontSize: 10, color: 'rgba(255,209,0,0.8)', margin: '4px 0 0' }}>portail.laposte.tn</p>
            </div>
          </div>

          {/* ── Bandeau titre ── */}
          <div style={{
            background: 'rgba(27,43,122,0.04)', borderBottom: '1px solid #dde3f0',
            padding: '20px 40px', textAlign: 'center',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
              <span style={{ fontSize: 28 }}>{typeIcon}</span>
              <div>
                <h2 style={{ fontSize: 22, fontWeight: 800, letterSpacing: 3, color: '#1B2B7A', margin: 0, textTransform: 'uppercase' }}>
                  CONVOCATION
                </h2>
                <p style={{ fontSize: 12, color: '#6b7280', margin: '4px 0 0' }}>استدعاء — {typeLabel}</p>
              </div>
            </div>
          </div>

          {/* ── Corps ── */}
          <div style={{ padding: '32px 40px' }}>

            {/* Formule d'appel */}
            <p style={{ color: '#374151', lineHeight: 1.8, marginBottom: 24 }}>
              Nous avons l'honneur de vous informer que vous êtes convoqué(e) à un{' '}
              <strong style={{ color: '#1B2B7A' }}>{(TYPE_LABELS[conv.type] || conv.type).split('—')[0].trim().toLowerCase()}</strong>{' '}
              dans le cadre de la procédure de sélection pour le poste de :
            </p>

            {/* Poste */}
            <div style={{
              background: 'rgba(255,209,0,0.1)', border: '2px solid #FFD100',
              borderRadius: 10, padding: '16px 24px', textAlign: 'center', marginBottom: 28,
            }}>
              <p style={{ fontSize: 11, color: '#6b7280', margin: '0 0 4px', textTransform: 'uppercase', letterSpacing: 1 }}>Poste concerné / المنصب</p>
              <p style={{ fontSize: 20, fontWeight: 800, color: '#1B2B7A', margin: 0 }}>{job.title || '—'}</p>
              {job.reference && (
                <p style={{ fontSize: 12, color: '#6b7280', margin: '4px 0 0' }}>Réf. : {job.reference}</p>
              )}
            </div>

            {/* Identité */}
            <div style={{ marginBottom: 24 }}>
              <h3 style={{ fontSize: 10, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 2, color: '#1B2B7A', margin: '0 0 12px', paddingBottom: 6, borderBottom: '2px solid #1B2B7A' }}>
                Identité du candidat / هوية المترشح
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
                <InfoRow label="Nom" value={candidate.lastName?.toUpperCase()} />
                <InfoRow label="Prénom" value={candidate.firstName} />
                {candidate.cinNumber && <InfoRow label="N° CIN" value={candidate.cinNumber} mono />}
              </div>
            </div>

            <hr style={{ border: 'none', borderTop: '1px solid #e5e7eb', margin: '20px 0' }} />

            {/* Détails */}
            <div style={{ marginBottom: 24 }}>
              <h3 style={{ fontSize: 10, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 2, color: '#1B2B7A', margin: '0 0 12px', paddingBottom: 6, borderBottom: '2px solid #1B2B7A' }}>
                Modalités / تفاصيل الاستدعاء
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div style={{ background: '#f0f4ff', borderRadius: 8, padding: '12px 16px' }}>
                  <p style={{ fontSize: 10, color: '#6b7280', margin: '0 0 4px', textTransform: 'uppercase', letterSpacing: 1 }}>📅 Date</p>
                  <p style={{ fontSize: 14, fontWeight: 700, color: '#1B2B7A', margin: 0 }}>{formatDate(conv.interviewDate)}</p>
                  <p style={{ fontSize: 11, color: '#6b7280', margin: '2px 0 0', direction: 'rtl' }}>{formatDateAr(conv.interviewDate)}</p>
                </div>
                <div style={{ background: '#f0f4ff', borderRadius: 8, padding: '12px 16px' }}>
                  <p style={{ fontSize: 10, color: '#6b7280', margin: '0 0 4px', textTransform: 'uppercase', letterSpacing: 1 }}>🕐 Heure</p>
                  <p style={{ fontSize: 22, fontWeight: 800, color: '#1B2B7A', margin: 0 }}>{conv.interviewTime || '—'}</p>
                </div>
                <div style={{ background: '#f0f4ff', borderRadius: 8, padding: '12px 16px', gridColumn: '1 / -1' }}>
                  <p style={{ fontSize: 10, color: '#6b7280', margin: '0 0 4px', textTransform: 'uppercase', letterSpacing: 1 }}>📍 Lieu / المكان</p>
                  <p style={{ fontSize: 15, fontWeight: 700, color: '#1B2B7A', margin: 0 }}>{conv.location || '—'}</p>
                </div>
              </div>
            </div>

            {/* Note recruteur */}
            {conv.note && (
              <div style={{ background: 'rgba(27,43,122,0.06)', border: '1px solid rgba(27,43,122,0.2)', borderRadius: 8, padding: '14px 18px', marginBottom: 20 }}>
                <p style={{ fontSize: 12, fontWeight: 700, color: '#1B2B7A', margin: '0 0 6px' }}>📌 Instructions complémentaires :</p>
                <p style={{ fontSize: 13, color: '#374151', margin: 0, lineHeight: 1.6 }}>{conv.note}</p>
              </div>
            )}

            {/* Documents à apporter */}
            <div style={{ background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: 8, padding: '14px 18px', marginBottom: 28 }}>
              <p style={{ fontSize: 12, fontWeight: 700, color: '#374151', margin: '0 0 8px' }}>
                📎 Documents à apporter obligatoirement :
              </p>
              <ul style={{ margin: 0, paddingLeft: 18, color: '#4b5563', fontSize: 13, lineHeight: 1.8 }}>
                <li>Carte d'identité nationale (CIN) en cours de validité</li>
                <li>Cette convocation (imprimée ou sur mobile)</li>
                <li>Copie de votre dossier de candidature complet</li>
                <li>Diplômes et attestations scolaires (originaux + copies)</li>
                <li>Relevés de notes officiels</li>
              </ul>
            </div>

            {/* Signature */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', paddingTop: 8 }}>
              <div>
                <p style={{ fontSize: 12, color: '#9ca3af', margin: 0 }}>
                  Convocation générée le : <strong style={{ color: '#374151' }}>{new Date(conv.createdAt).toLocaleDateString('fr-TN')}</strong>
                </p>
                <p style={{ fontSize: 11, color: '#d1d5db', margin: '4px 0 0', fontFamily: 'monospace' }}>
                  Réf. doc : {conv._id?.slice(-10)?.toUpperCase()}
                </p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ width: 160, borderBottom: '2px solid #1B2B7A', marginBottom: 6, marginTop: 40 }} />
                <p style={{ fontSize: 11, color: '#6b7280', margin: 0 }}>Le Responsable RH</p>
                <p style={{ fontSize: 12, fontWeight: 700, color: '#1B2B7A', margin: '2px 0 0' }}>La Poste Tunisienne</p>
              </div>
            </div>
          </div>

          {/* ── Pied de page ── */}
          <div style={{ background: 'rgba(27,43,122,0.04)', borderTop: '1px solid #dde3f0', padding: '14px 40px', textAlign: 'center' }}>
            <p style={{ fontSize: 11, color: '#9ca3af', margin: 0 }}>
              Ce document est confidentiel et personnel. Veuillez vous présenter muni(e) de cette convocation.
            </p>
            <p style={{ fontSize: 10, color: '#d1d5db', margin: '4px 0 0' }}>
              © {new Date().getFullYear()} La Poste Tunisienne — الديوان الوطني للبريد التونسي
            </p>
          </div>
        </div>
      </div>

      {/* ── CSS impression ── */}
      <style>{`
        @media print {
          .no-print { display: none !important; }
          body { margin: 0; padding: 0; background: #fff; }
          .convocation-document {
            box-shadow: none !important;
            border-radius: 0 !important;
            max-width: 100% !important;
          }
          @page { size: A4; margin: 10mm; }
        }
        @keyframes spin { to { transform: rotate(360deg) } }
      `}</style>
    </>
  );
}
