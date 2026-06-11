import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { convocationService } from '../../services/api';
import { toast } from 'sonner';

const STATUS_COLORS = {
  sent:      'status-review',
  confirmed: 'status-accepted',
  cancelled: 'status-rejected',
};
const STATUS_LABELS = { sent: 'Envoyée', confirmed: 'Confirmée', cancelled: 'Annulée' };
const TYPE_LABELS   = { oral_interview: 'Entretien oral', written_test: 'Test écrit', medical_visit: 'Visite médicale' };

const formatDate = (d) => d ? new Date(d).toLocaleDateString('fr-TN') : '—';

export default function AdminConvocationsPage() {
  const { t } = useTranslation();
  const [convocations, setConvocations] = useState([]);
  const [loading, setLoading]           = useState(true);
  const [filters, setFilters]           = useState({ status: '', type: '', candidateName: '' });
  const [cancelling, setCancelling]     = useState(null);

  const fetchConvocations = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filters.status)        params.status        = filters.status;
      if (filters.type)          params.type          = filters.type;
      if (filters.candidateName) params.candidateName = filters.candidateName;
      const res = await convocationService.getAllConvocations(params);
      setConvocations(res.data || []);
    } catch (err) {
      toast.error(err.message || 'Erreur chargement convocations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchConvocations(); }, [filters.status, filters.type]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchConvocations();
  };

  const handleCancel = async (id) => {
    if (!window.confirm('Annuler cette convocation ?')) return;
    setCancelling(id);
    try {
      await convocationService.cancelConvocation(id);
      toast.success('Convocation annulée');
      fetchConvocations();
    } catch (err) {
      toast.error(err.message || 'Erreur annulation');
    } finally {
      setCancelling(null);
    }
  };

  const stats = {
    total:     convocations.length,
    sent:      convocations.filter(c => c.status === 'sent').length,
    confirmed: convocations.filter(c => c.status === 'confirmed').length,
    cancelled: convocations.filter(c => c.status === 'cancelled').length,
  };

  return (
    <div className="min-h-screen page-bg py-8 px-4">
      <div className="max-w-7xl mx-auto">

        {/* ── Header ── */}
        <div className="page-header rounded-2xl mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">{t('admin.convocations.title')}</h1>
            <p className="mt-1" style={{color:'rgba(255,255,255,0.75)'}}>Supervision et gestion des convocations — Administration</p>
          </div>
          <button onClick={fetchConvocations} className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition" style={{backgroundColor:'#FFD100',color:'#1B2B7A'}}>
            🔄 Actualiser
          </button>
        </div>

        {/* ── Stats ── */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          {[
            { label: 'Total',      value: stats.total,     bgClass: 'bg-white',      icon: '📋' },
            { label: 'Envoyées',   value: stats.sent,      bgClass: 'stat-card-navy', icon: '📨' },
            { label: 'Confirmées', value: stats.confirmed, bgClass: 'stat-card-green', icon: '✅' },
            { label: 'Annulées',   value: stats.cancelled, bgClass: 'stat-card-red',  icon: '❌' },
          ].map(s => (
            <div key={s.label} className={`${s.bgClass} rounded-xl border p-4 text-center shadow-sm`} style={{borderColor:'#dde3f0'}}>
              <div className="text-2xl mb-1">{s.icon}</div>
              <div className="text-2xl font-bold" style={{color:'#1B2B7A'}}>{s.value}</div>
              <div className="text-sm text-gray-500">{s.label}</div>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-xl border p-4 mb-6" style={{borderColor:'#dde3f0'}}>
          <form onSubmit={handleSearch} className="flex flex-wrap gap-3 items-end">
            <div className="flex-1 min-w-[180px]">
              <label className="block text-xs text-gray-500 mb-1">Nom candidat</label>
              <input
                type="text"
                placeholder="Rechercher..."
                value={filters.candidateName}
                onChange={e => setFilters(f => ({ ...f, candidateName: e.target.value }))}
                className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2" style={{borderColor:'#dde3f0'}}
              />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Statut</label>
              <select
                value={filters.status}
                onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}
                className="border rounded-lg px-3 py-2 text-sm focus:outline-none" style={{borderColor:'#dde3f0'}}
              >
                <option value="">Tous les statuts</option>
                <option value="sent">Envoyée</option>
                <option value="confirmed">Confirmée</option>
                <option value="cancelled">Annulée</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Type</label>
              <select
                value={filters.type}
                onChange={e => setFilters(f => ({ ...f, type: e.target.value }))}
                className="border rounded-lg px-3 py-2 text-sm focus:outline-none" style={{borderColor:'#dde3f0'}}
              >
                <option value="">Tous les types</option>
                <option value="oral_interview">Entretien oral</option>
                <option value="written_test">Test écrit</option>
                <option value="medical_visit">Visite médicale</option>
              </select>
            </div>
            <button type="submit" className="px-5 py-2 rounded-lg text-sm font-medium transition" style={{backgroundColor:'#1B2B7A',color:'#fff'}}>
              🔍 Filtrer
            </button>
          </form>
        </div>

        {/* ── Table ── */}
        {loading ? (
          <div className="flex justify-center items-center h-40 text-gray-400">
            <div className="animate-spin h-8 w-8 rounded-full border-b-2 mr-3" style={{borderColor:'#1B2B7A'}} />{t('common.loading')}
          </div>
        ) : convocations.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-200 p-16 text-center">
            <div className="text-4xl mb-3">📭</div>
            <p className="text-gray-500">Aucune convocation trouvée</p>
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead style={{backgroundColor:'rgba(27,43,122,0.05)',borderBottom:'1px solid #dde3f0'}}>
                  <tr>
                    {['Candidat','Offre','Type','Date','Heure','Lieu','Statut','Créée par','Actions'].map(h => (
                      <th key={h} className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wide" style={{color:'#1B2B7A'}}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {convocations.map(conv => (
                    <tr key={conv._id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-3">
                        <div className="font-medium" style={{color:'#1B2B7A'}}>
                          {conv.candidate?.firstName} {conv.candidate?.lastName}
                        </div>
                        <div className="text-xs text-gray-400">{conv.candidate?.email}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-gray-800">{conv.job?.title || '—'}</div>
                        {conv.job?.reference && <div className="text-xs text-gray-400">Réf: {conv.job.reference}</div>}
                      </td>
                      <td className="px-4 py-3">
                        <span className="bg-amber-50 text-amber-800 text-xs px-2 py-1 rounded-full">
                          {TYPE_LABELS[conv.type] || conv.type}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-gray-700">{formatDate(conv.interviewDate)}</td>
                      <td className="px-4 py-3 whitespace-nowrap text-gray-700">{conv.interviewTime || '—'}</td>
                      <td className="px-4 py-3 text-gray-700 max-w-[140px] truncate">{conv.location || '—'}</td>
                      <td className="px-4 py-3">
                        <span className={`text-xs px-2 py-1 rounded-full font-medium ${STATUS_COLORS[conv.status]}`}>
                          {STATUS_LABELS[conv.status]}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-500 text-xs">
                        {conv.createdBy?.firstName} {conv.createdBy?.lastName}
                      </td>
                      <td className="px-4 py-3">
                        {conv.status !== 'cancelled' && (
                          <button
                            onClick={() => handleCancel(conv._id)}
                            disabled={cancelling === conv._id}
                            className="text-red-600 hover:text-red-800 text-xs font-medium disabled:opacity-50 transition"
                          >
                            {cancelling === conv._id ? 'En cours…' : 'Annuler'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
