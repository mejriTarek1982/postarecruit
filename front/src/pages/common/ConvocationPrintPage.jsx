import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { standaloneConvocationService } from '../../services/api';

// Labels
const TYPE_LABELS = {
  oral_interview: 'Entretien oral',
  written_test:   'Test écrit',
  medical_visit:  'Visite médicale',
};

const formatDate = (d) =>
  d
    ? new Date(d).toLocaleDateString('fr-TN', {
        weekday: 'long',
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      })
    : '—';

export default function ConvocationPrintPage() {
  const { token } = useParams();
  const [convocation, setConvocation] = useState(null);
  const [loading, setLoading]         = useState(true);
  const [error, setError]             = useState('');
  const printRef = useRef();

  useEffect(() => {
    (async () => {
      try {
        const res = await standaloneConvocationService.getByPrintToken(token);
        setConvocation(res.data);
      } catch (err) {
        setError(err.message || 'Convocation introuvable ou lien invalide');
      } finally {
        setLoading(false);
      }
    })();
  }, [token]);

  const handlePrint = () => window.print();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{backgroundColor:'#f4f6fb'}}>
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 mx-auto mb-4" style={{borderColor:'#1B2B7A'}} />
          <p className="text-gray-600">Chargement de la convocation…</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{backgroundColor:'#f4f6fb'}}>
        <div className="text-center max-w-md mx-auto p-8">
          <div className="text-6xl mb-4">❌</div>
          <h2 className="text-2xl font-bold mb-2" style={{color:'#1B2B7A'}}>Convocation introuvable</h2>
          <p className="text-gray-500">{error}</p>
        </div>
      </div>
    );
  }

  const typeLabel = TYPE_LABELS[convocation.type] || convocation.type;

  return (
    <>
      {/* ── Barre d'action (masquée à l'impression) ── */}
      <div
        className="no-print py-3 px-6 flex items-center justify-between shadow-lg"
        style={{background:'linear-gradient(135deg,#0f1c56,#1B2B7A)'}}
      >
        <div className="flex items-center gap-3 text-white">
          <span className="text-2xl">🏛️</span>
          <div>
            <p className="font-bold text-sm leading-tight">La Poste Tunisienne</p>
            <p className="text-xs" style={{color:'rgba(255,209,0,0.85)'}}>Portail de Recrutement</p>
          </div>
        </div>
        <button
          onClick={handlePrint}
          className="flex items-center gap-2 font-semibold text-sm px-5 py-2.5 rounded-full shadow hover:shadow-md transition-all"
          style={{backgroundColor:'#FFD100', color:'#1B2B7A'}}
        >
          🖨️ Imprimer la convocation
        </button>
      </div>

      {/* ── Document principal ── */}
      <div className="min-h-screen bg-gray-100 py-8 px-4 print:bg-white print:py-0 print:px-0">
        <div
          ref={printRef}
          className="convocation-document max-w-[800px] mx-auto bg-white shadow-xl rounded-lg overflow-hidden print:shadow-none print:rounded-none print:max-w-full"
        >
          {/* En-tête officielle — Bleu marine La Poste */}
          <div
            className="header-band px-8 py-6 flex items-center justify-between"
            style={{background:'linear-gradient(135deg,#0f1c56 0%,#1B2B7A 60%,#2a3d9e 100%)'}}
          >
            <div className="text-white">
              <p className="text-xs font-medium tracking-widest uppercase mb-1" style={{color:'rgba(255,209,0,0.85)'}}>
                الجمهورية التونسية
              </p>
              <h1 className="text-xl font-bold leading-tight">
                الديوان الوطني للبريد التونسي
              </h1>
              <p className="text-sm mt-0.5" style={{color:'rgba(255,255,255,0.75)'}}>
                La Poste Tunisienne — Service Recrutement
              </p>
            </div>
            <div className="text-right text-white">
              <div className="text-5xl mb-1">🏛️</div>
              <p className="text-xs" style={{color:'rgba(255,209,0,0.8)'}}>portail.laposte.tn</p>
            </div>
          </div>

          {/* Titre de la convocation */}
          <div className="text-center py-6 border-b" style={{borderColor:'#dde3f0', backgroundColor:'rgba(27,43,122,0.03)'}}>
            <h2 className="text-2xl font-bold tracking-wide uppercase" style={{color:'#1B2B7A'}}>
              CONVOCATION
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              استدعاء — {typeLabel}
            </p>
          </div>

          {/* Corps du document */}
          <div className="px-10 py-8 space-y-6">

            {/* Formule d'appel */}
            <div className="text-gray-800 leading-relaxed">
              <p>
                Nous avons l'honneur de vous informer que vous êtes convoqué(e) à un{' '}
                <strong>{typeLabel.toLowerCase()}</strong> dans le cadre de la sélection pour le poste de :
              </p>
            </div>

            {/* Nom du poste */}
            <div className="border-2 rounded-lg px-6 py-4 text-center" style={{backgroundColor:'rgba(255,209,0,0.1)', borderColor:'#FFD100'}}>
              <p className="text-sm text-gray-500 mb-1">Poste concerné</p>
              <p className="text-xl font-bold" style={{color:'#1B2B7A'}}>{convocation.jobTitle}</p>
              {convocation.jobReference && (
                <p className="text-sm text-gray-500 mt-1">Réf. : {convocation.jobReference}</p>
              )}
            </div>

            {/* Identité du candidat */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-widest mb-3" style={{color:'#1B2B7A'}}>
                Identité du candidat / هوية المترشح
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <InfoRow label="Nom" value={convocation.candidateLastName?.toUpperCase()} />
                <InfoRow label="Prénom" value={convocation.candidateFirstName} />
                {convocation.candidateCin && (
                  <InfoRow label="N° CIN" value={convocation.candidateCin} mono />
                )}
              </div>
            </div>

            {/* Divider */}
            <hr style={{borderColor:'#dde3f0'}} />

            {/* Détails de l'entretien */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-widest mb-3" style={{color:'#1B2B7A'}}>
                Modalités / تفاصيل الاستدعاء
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <InfoRow label="📅 Date" value={formatDate(convocation.interviewDate)} />
                <InfoRow label="🕐 Heure" value={convocation.interviewTime} />
                <InfoRow label="📍 Lieu" value={convocation.location} colSpan />
                <InfoRow label="📋 Type" value={typeLabel} />
              </div>
            </div>

            {/* Note du recruteur */}
            {convocation.note && (
              <div className="rounded-lg px-5 py-4" style={{backgroundColor:'rgba(27,43,122,0.06)', border:'1px solid rgba(27,43,122,0.2)'}}>
                <p className="text-sm font-semibold mb-1" style={{color:'#1B2B7A'}}>
                  📌 Instructions complémentaires :
                </p>
                <p className="text-sm leading-relaxed" style={{color:'#1B2B7A'}}>{convocation.note}</p>
              </div>
            )}

            {/* Rappel documents */}
            <div className="bg-gray-50 border border-gray-200 rounded-lg px-5 py-4">
              <p className="text-sm font-semibold text-gray-700 mb-2">
                📎 Documents à apporter le jour de l'entretien :
              </p>
              <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
                <li>Carte d'identité nationale (CIN) en cours de validité</li>
                <li>Copie de votre dossier de candidature complet</li>
                <li>Diplômes et attestations scolaires</li>
                <li>Relevés de notes officiels</li>
                <li>Tout autre document mentionné dans l'offre d'emploi</li>
              </ul>
            </div>

            {/* Signature */}
            <div className="pt-4 flex justify-between items-end">
              <div>
                <p className="text-sm text-gray-500">
                  Convocation générée le :{' '}
                  <span className="font-medium text-gray-700">
                    {new Date(convocation.createdAt).toLocaleDateString('fr-TN')}
                  </span>
                </p>
                <p className="text-xs text-gray-400 mt-1">
                  Réf. doc : {convocation._id?.slice(-8)?.toUpperCase()}
                </p>
              </div>
              <div className="text-right">
                <div className="w-40 border-b-2 mt-10 mb-1" style={{borderColor:'#1B2B7A'}} />
                <p className="text-xs text-gray-500">Le Responsable RH</p>
                <p className="text-xs font-semibold" style={{color:'#1B2B7A'}}>La Poste Tunisienne</p>
              </div>
            </div>
          </div>

          {/* Pied de page officiel */}
          <div className="footer-band border-t px-8 py-4 text-center" style={{backgroundColor:'rgba(27,43,122,0.04)', borderColor:'#dde3f0'}}>
            <p className="text-xs text-gray-500">
              Ce document est confidentiel et personnel. Veuillez vous présenter muni de cette convocation.
            </p>
            <p className="text-xs text-gray-400 mt-1">
              © {new Date().getFullYear()} La Poste Tunisienne — الديوان الوطني للبريد التونسي
            </p>
          </div>
        </div>
      </div>

      {/* ── Styles d'impression ── */}
      <style>{`
        @media print {
          .no-print { display: none !important; }
          body { margin: 0; padding: 0; }
          .convocation-document {
            box-shadow: none !important;
            border-radius: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
          }
          .header-band, .footer-band {
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          @page {
            size: A4;
            margin: 10mm;
          }
        }
      `}</style>
    </>
  );
}

function InfoRow({ label, value, mono, colSpan }) {
  return (
    <div className={colSpan ? 'col-span-2' : ''}>
      <p className="text-xs text-gray-400 mb-0.5">{label}</p>
      <p className={`text-base font-semibold text-gray-800 ${mono ? 'font-mono' : ''}`}>
        {value || '—'}
      </p>
    </div>
  );
}
