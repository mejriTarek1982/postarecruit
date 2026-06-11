import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { applicationService, convocationService } from '../../services/api';
import { toast } from 'sonner';
import {
  Search, CheckSquare, Square, Mail, FileText, Bell,
  Send, Loader2, Users, CheckCircle, XCircle, Printer,
  Calendar, Clock, MapPin, X, Filter, ChevronDown,
} from 'lucide-react';

/* ─── Config étapes ─── */
const STAGES = [
  { value: 'all',               label: 'Toutes les étapes',  color: '#6b7280', bg: '#f3f4f6' },
  { value: 'pending',           label: 'قيد الاستقبال',      color: '#d97706', bg: '#fef3c7' },
  { value: 'initial_selection', label: 'الانتقاء الأولي',    color: '#2563eb', bg: '#dbeafe' },
  { value: 'written_test',      label: 'اختبار كتابي',       color: '#7c3aed', bg: '#ede9fe' },
  { value: 'oral_test',         label: 'اختبار شفاهي',       color: '#ea580c', bg: '#ffedd5' },
  { value: 'accepted',          label: 'مقبول نهائياً',      color: '#16a34a', bg: '#dcfce7' },
];

const STAGE_DEFAULT_TYPE = {
  pending:           'oral_interview',
  initial_selection: 'written_test',
  written_test:      'written_test',
  oral_test:         'oral_interview',
  accepted:          'prise_de_fonction',
};

const CONV_TYPES = [
  { value: 'written_test',      label: '📝 Test écrit' },
  { value: 'oral_interview',    label: '🎤 Entretien oral' },
  { value: 'medical_visit',     label: '🏥 Visite médicale' },
  { value: 'prise_de_fonction', label: '✅ Prise de fonction' },
];

const EMPTY_FORM = {
  interviewDate: '', interviewTime: '', location: '',
  type: 'written_test', note: '',
};

/* ─── Badge statut ─── */
function StageBadge({ status }) {
  const s = STAGES.find(s => s.value === status) || STAGES[0];
  return (
    <span style={{
      background: s.bg, color: s.color,
      borderRadius: 20, padding: '3px 10px',
      fontSize: 11, fontWeight: 700, whiteSpace: 'nowrap',
    }}>
      {s.label}
    </span>
  );
}

/* ══════════════════════════════════════════════════════
   PAGE
══════════════════════════════════════════════════════ */
export default function SendConvocationsPage() {
  const { user } = useAuth();

  const [applications, setApplications] = useState([]);
  const [filtered,     setFiltered]     = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [search,       setSearch]       = useState('');
  const [stageFilter,  setStageFilter]  = useState('all');
  const [selected,     setSelected]     = useState(new Set());

  const [showModal,    setShowModal]    = useState(false);  // bulk modal
  const [form,         setForm]         = useState(EMPTY_FORM);
  const [submitting,   setSubmitting]   = useState(false);
  const [results,      setResults]      = useState(null);  // { ok, fail }

  /* ── Chargement ── */
  useEffect(() => {
    if (!user) return;
    setLoading(true);
    applicationService.getRecruiterApplications({ limit: 200 })
      .then(res => {
        const data = (res.data || []).filter(a =>
          ['pending','initial_selection','written_test','oral_test','accepted'].includes(a.status)
        );
        setApplications(data);
      })
      .catch(() => toast.error('Impossible de charger les candidats'))
      .finally(() => setLoading(false));
  }, [user?.id]);

  /* ── Filtre ── */
  useEffect(() => {
    let list = applications;
    if (stageFilter !== 'all') list = list.filter(a => a.status === stageFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(a => {
        const c = a.candidateId || {};
        const j = a.jobId || {};
        return (
          `${c.firstName} ${c.lastName}`.toLowerCase().includes(q) ||
          (c.email  || '').toLowerCase().includes(q) ||
          (j.title  || '').toLowerCase().includes(q)
        );
      });
    }
    setFiltered(list);
  }, [search, stageFilter, applications]);

  /* ── Sélection ── */
  const toggleOne = id => setSelected(prev => {
    const next = new Set(prev);
    next.has(id) ? next.delete(id) : next.add(id);
    return next;
  });
  const toggleAll = () => {
    if (selected.size === filtered.length) setSelected(new Set());
    else setSelected(new Set(filtered.map(a => a._id || a.id)));
  };
  const allChecked = filtered.length > 0 && selected.size === filtered.length;

  /* ── Ouvrir le modal ── */
  const openBulkModal = () => {
    // Pré-remplir le type selon l'étape sélectionnée
    const defaultType = stageFilter !== 'all'
      ? (STAGE_DEFAULT_TYPE[stageFilter] || 'written_test')
      : 'written_test';
    setForm({ ...EMPTY_FORM, type: defaultType });
    setShowModal(true);
  };

  /* ── Envoi groupé ── */
  const handleSubmit = async e => {
    e.preventDefault();
    if (!form.interviewDate || !form.interviewTime || !form.location) {
      toast.error('Date, heure et lieu sont obligatoires');
      return;
    }
    if (selected.size === 0) { toast.error('Aucun candidat sélectionné'); return; }

    setSubmitting(true);
    const ids = [...selected];
    const ok = [], fail = [];

    for (const id of ids) {
      const app = applications.find(a => (a._id || a.id) === id);
      if (!app) continue;
      try {
        await convocationService.createConvocation({
          applicationId: app._id || app.id,
          interviewDate: form.interviewDate,
          interviewTime: form.interviewTime,
          location:      form.location,
          type:          form.type,
          note:          form.note,
        });
        ok.push(app.candidateId || {});
      } catch (err) {
        fail.push({ candidate: app.candidateId || {}, reason: err.message || 'Erreur' });
      }
    }

    setResults({ ok, fail });
    setShowModal(false);
    setSelected(new Set());
    setSubmitting(false);

    if (ok.length > 0) toast.success(`✅ ${ok.length} convocation(s) envoyée(s) !`);
    if (fail.length > 0) toast.error(`⚠️ ${fail.length} échec(s)`);
  };

  /* ── Compteurs par étape ── */
  const stageCounts = {};
  applications.forEach(a => {
    stageCounts[a.status] = (stageCounts[a.status] || 0) + 1;
  });

  /* ── STYLES ── */
  const pageStyle = { minHeight: '100vh', background: '#f0f4ff', fontFamily: "'Segoe UI',Arial,sans-serif" };
  const heroStyle = { background: 'linear-gradient(135deg,#1B2B7A,#2563eb)', color: '#fff', padding: '36px 32px 28px' };
  const bodyStyle = { maxWidth: 1100, margin: '0 auto', padding: '28px 16px' };
  const inputStyle = { width: '100%', boxSizing: 'border-box', height: 40, border: '1.5px solid #d1d5db', borderRadius: 8, padding: '0 10px', fontSize: 13, outline: 'none' };
  const overlayStyle = { position: 'fixed', inset: 0, background: 'rgba(0,0,0,.55)', backdropFilter: 'blur(4px)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 };
  const modalStyle = { background: '#fff', borderRadius: 20, width: '100%', maxWidth: 560, boxShadow: '0 20px 60px rgba(0,0,0,.25)', overflow: 'hidden', maxHeight: '90vh', overflowY: 'auto' };

  return (
    <div style={pageStyle}>

      {/* ── Hero ── */}
      <div style={heroStyle}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800 }}>
            📋 Convocations collectives
          </h1>
          <p style={{ margin: '6px 0 0', opacity: .8, fontSize: 14 }}>
            Sélectionnez les candidats et envoyez-leur une convocation groupée pour un test ou entretien
          </p>
        </div>
      </div>

      <div style={bodyStyle}>

        {/* ── Onglets étapes ── */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 20 }}>
          {STAGES.map(s => {
            const count = s.value === 'all' ? applications.length : (stageCounts[s.value] || 0);
            const active = stageFilter === s.value;
            return (
              <button
                key={s.value}
                onClick={() => { setStageFilter(s.value); setSelected(new Set()); }}
                style={{
                  padding: '7px 14px', borderRadius: 20, border: '2px solid',
                  borderColor: active ? s.color : '#e5e7eb',
                  background: active ? s.bg : '#fff',
                  color: active ? s.color : '#6b7280',
                  fontWeight: 700, fontSize: 12, cursor: 'pointer',
                  transition: 'all .15s',
                }}
              >
                {s.label} ({count})
              </button>
            );
          })}
        </div>

        {/* ── Toolbar ── */}
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', marginBottom: 20 }}>
          {/* Search */}
          <div style={{ flex: 1, minWidth: 220, position: 'relative' }}>
            <Search style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', width: 16, height: 16 }} />
            <input
              style={{ ...inputStyle, paddingLeft: 40 }}
              placeholder="Rechercher par nom, email ou poste…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          {/* Tout sélectionner */}
          <button
            onClick={toggleAll}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 14px', border: '1.5px solid #d1d5db', borderRadius: 10, background: '#fff', cursor: 'pointer', fontSize: 13, fontWeight: 600, color: '#374151' }}
          >
            {allChecked ? <CheckSquare size={16} color="#2563eb" /> : <Square size={16} />}
            {allChecked ? 'Tout désélectionner' : 'Tout sélectionner'}
          </button>
          {/* Bouton envoyer */}
          {selected.size > 0 && (
            <button
              onClick={openBulkModal}
              style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 20px', background: 'linear-gradient(135deg,#1B2B7A,#2563eb)', color: '#fff', border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 700, fontSize: 13, boxShadow: '0 2px 10px #2563eb44' }}
            >
              <Send size={16} />
              Envoyer convocation — {selected.size} candidat{selected.size > 1 ? 's' : ''}
            </button>
          )}
        </div>

        {/* ── Stats ── */}
        <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
          {[
            { label: 'Candidats éligibles', value: applications.length, color: '#2563eb' },
            { label: 'Affichés',            value: filtered.length,     color: '#7c3aed' },
            { label: 'Sélectionnés',        value: selected.size,       color: '#16a34a' },
          ].map(st => (
            <div key={st.label} style={{ background: '#fff', borderRadius: 12, padding: '12px 20px', boxShadow: '0 1px 4px rgba(0,0,0,.06)', minWidth: 140 }}>
              <div style={{ fontSize: 22, fontWeight: 800, color: st.color }}>{st.value}</div>
              <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>{st.label}</div>
            </div>
          ))}
        </div>

        {/* ── Feature badges ── */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 18, flexWrap: 'wrap' }}>
          {[
            { icon: <Mail size={13} />,     label: 'Email envoyé automatiquement' },
            { icon: <Bell size={13} />,     label: 'Notification in-app' },
            { icon: <FileText size={13} />, label: 'Convocation liée à la candidature' },
          ].map(b => (
            <span key={b.label} style={{ display: 'flex', alignItems: 'center', gap: 5, background: '#fff', border: '1px solid #c7d2fe', borderRadius: 20, padding: '4px 12px', fontSize: 12, fontWeight: 600, color: '#3730a3' }}>
              {b.icon} {b.label}
            </span>
          ))}
        </div>

        {/* ── Liste ── */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: 60 }}>
            <Loader2 size={40} style={{ color: '#2563eb', animation: 'spin 1s linear infinite' }} />
            <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
            <p style={{ color: '#6b7280', marginTop: 12 }}>Chargement…</p>
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 60, background: '#fff', borderRadius: 16, boxShadow: '0 1px 4px rgba(0,0,0,.06)' }}>
            <Users size={48} style={{ color: '#d1d5db', marginBottom: 12 }} />
            <p style={{ color: '#6b7280', fontSize: 15 }}>Aucun candidat trouvé pour cette étape</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {filtered.map(app => {
              const c   = app.candidateId || {};
              const j   = app.jobId || {};
              const id  = app._id || app.id;
              const chk = selected.has(id);
              return (
                <div
                  key={id}
                  onClick={() => toggleOne(id)}
                  style={{
                    background: '#fff', borderRadius: 14, cursor: 'pointer',
                    boxShadow: chk ? '0 0 0 2.5px #2563eb, 0 2px 8px rgba(37,99,235,.15)' : '0 1px 4px rgba(0,0,0,.06)',
                    padding: '14px 20px', display: 'flex', alignItems: 'center', gap: 16,
                    transition: 'box-shadow .15s',
                  }}
                >
                  {chk ? <CheckSquare size={22} color="#2563eb" /> : <Square size={22} color="#d1d5db" />}

                  {/* Avatar */}
                  <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'linear-gradient(135deg,#1B2B7A,#2563eb)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 16, flexShrink: 0 }}>
                    {c.firstName?.[0] || '?'}{c.lastName?.[0] || ''}
                  </div>

                  {/* Infos */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 15, color: '#111827' }}>
                      {c.firstName} {c.lastName}
                    </div>
                    <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>
                      {c.email} · {j.title || '—'}
                    </div>
                    {(c.cinNumber || app.cinNumber) && (
                      <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 1 }}>CIN : {c.cinNumber || app.cinNumber}</div>
                    )}
                  </div>

                  <StageBadge status={app.status} />
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ══ MODAL FORMULAIRE GROUPÉ ══ */}
      {showModal && (
        <div style={overlayStyle} onClick={() => setShowModal(false)}>
          <div style={modalStyle} onClick={e => e.stopPropagation()}>

            {/* Header */}
            <div style={{ background: 'linear-gradient(135deg,#1B2B7A,#2563eb)', padding: '22px 24px', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>
                  📨 Convocation collective
                </h2>
                <p style={{ margin: '6px 0 0', fontSize: 13, opacity: .8 }}>
                  {selected.size} candidat{selected.size > 1 ? 's' : ''} sélectionné{selected.size > 1 ? 's' : ''} · Un email sera envoyé à chacun
                </p>
              </div>
              <button onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer' }}>
                <X size={22} />
              </button>
            </div>

            {/* Liste condensée des sélectionnés */}
            <div style={{ background: '#f0f4ff', padding: '10px 24px', borderBottom: '1px solid #e5e7eb', display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {[...selected].slice(0, 8).map(id => {
                const app = applications.find(a => (a._id || a.id) === id);
                const c = app?.candidateId || {};
                return (
                  <span key={id} style={{ background: '#dbeafe', color: '#1e40af', borderRadius: 20, padding: '3px 10px', fontSize: 12, fontWeight: 600 }}>
                    {c.firstName} {c.lastName}
                  </span>
                );
              })}
              {selected.size > 8 && (
                <span style={{ background: '#e5e7eb', color: '#6b7280', borderRadius: 20, padding: '3px 10px', fontSize: 12, fontWeight: 600 }}>
                  +{selected.size - 8} autres
                </span>
              )}
            </div>

            {/* Formulaire */}
            <form onSubmit={handleSubmit} style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>

              {/* Type */}
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#374151', marginBottom: 5, textTransform: 'uppercase', letterSpacing: .5 }}>
                  🏷️ Type de convocation *
                </label>
                <select
                  value={form.type}
                  onChange={e => setForm(f => ({ ...f, type: e.target.value }))}
                  required
                  style={inputStyle}
                >
                  {CONV_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </div>

              {/* Date + Heure */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#374151', marginBottom: 5 }}>📅 Date *</label>
                  <input type="date" required style={inputStyle} value={form.interviewDate} onChange={e => setForm(f => ({ ...f, interviewDate: e.target.value }))} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#374151', marginBottom: 5 }}>🕐 Heure *</label>
                  <input type="time" required style={inputStyle} value={form.interviewTime} onChange={e => setForm(f => ({ ...f, interviewTime: e.target.value }))} />
                </div>
              </div>

              {/* Lieu */}
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#374151', marginBottom: 5 }}>📍 Lieu *</label>
                <input
                  type="text" required
                  placeholder="Ex : Siège La Poste Tunisienne, Rue Hédi Nouira, Tunis"
                  style={inputStyle}
                  value={form.location}
                  onChange={e => setForm(f => ({ ...f, location: e.target.value }))}
                />
              </div>

              {/* Note */}
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#374151', marginBottom: 5 }}>💬 Instructions complémentaires (facultatif)</label>
                <textarea
                  rows={3}
                  placeholder="Ex : Veuillez apporter votre CIN et vos diplômes originaux."
                  style={{ width: '100%', boxSizing: 'border-box', border: '1.5px solid #d1d5db', borderRadius: 8, padding: '8px 10px', fontSize: 13, outline: 'none', resize: 'vertical' }}
                  value={form.note}
                  onChange={e => setForm(f => ({ ...f, note: e.target.value }))}
                />
              </div>

              {/* Info box */}
              <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 10, padding: '10px 14px', fontSize: 12, color: '#1e40af' }}>
                💡 Chaque candidat recevra un email de convocation personnalisé avec ses informations et une notification dans son espace candidat.
              </div>

              {/* Boutons */}
              <div style={{ display: 'flex', gap: 10, paddingTop: 4 }}>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  style={{ flex: 1, height: 44, border: '1.5px solid #d1d5db', borderRadius: 10, background: '#fff', cursor: 'pointer', fontSize: 13, fontWeight: 600, color: '#374151' }}
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{ flex: 2, height: 44, border: 'none', borderRadius: 10, background: submitting ? '#93c5fd' : 'linear-gradient(135deg,#1B2B7A,#2563eb)', color: '#fff', cursor: submitting ? 'default' : 'pointer', fontSize: 13, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
                >
                  {submitting
                    ? <><Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> Envoi en cours…</>
                    : <><Send size={16} /> Envoyer {selected.size} convocation{selected.size > 1 ? 's' : ''}</>
                  }
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══ MODAL RÉSULTATS ══ */}
      {results && (
        <div style={overlayStyle}>
          <div style={{ ...modalStyle, maxWidth: 500 }}>
            <div style={{ background: 'linear-gradient(135deg,#1B2B7A,#2563eb)', padding: '22px 24px', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>📊 Résultats de l'envoi</h2>
              <button onClick={() => setResults(null)} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer' }}><X size={22} /></button>
            </div>
            <div style={{ padding: '20px 24px', maxHeight: '60vh', overflowY: 'auto' }}>
              {results.ok.length > 0 && (
                <div style={{ marginBottom: 16 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#16a34a', fontWeight: 700, fontSize: 14, marginBottom: 10 }}>
                    <CheckCircle size={18} /> {results.ok.length} convocation{results.ok.length > 1 ? 's' : ''} envoyée{results.ok.length > 1 ? 's' : ''}
                  </div>
                  {results.ok.map((c, i) => (
                    <div key={i} style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: '8px 12px', fontSize: 13, color: '#065f46', marginBottom: 6 }}>
                      ✓ {c.firstName} {c.lastName}
                    </div>
                  ))}
                </div>
              )}
              {results.fail.length > 0 && (
                <div style={{ marginBottom: 16 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#dc2626', fontWeight: 700, fontSize: 14, marginBottom: 10 }}>
                    <XCircle size={18} /> {results.fail.length} échec{results.fail.length > 1 ? 's' : ''}
                  </div>
                  {results.fail.map((f, i) => (
                    <div key={i} style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '8px 12px', fontSize: 12, color: '#991b1b', marginBottom: 6 }}>
                      ✗ {f.candidate?.firstName} {f.candidate?.lastName} — {f.reason}
                    </div>
                  ))}
                </div>
              )}
              <button
                onClick={() => setResults(null)}
                style={{ width: '100%', height: 42, border: 'none', borderRadius: 10, background: 'linear-gradient(135deg,#1B2B7A,#2563eb)', color: '#fff', cursor: 'pointer', fontWeight: 700, fontSize: 14 }}
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
    </div>
  );
}
