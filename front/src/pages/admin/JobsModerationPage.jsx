import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  Search, Filter, Eye, Check, X, Clock,
  Building, MapPin, Calendar, Download,
  RefreshCw, Loader2, ChevronDown, ChevronUp, AlertTriangle
} from 'lucide-react';
import adminService from '../../services/adminService';
import { toast } from 'sonner';

const JobsModerationPage = () => {
  const { t } = useTranslation();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [moderationFilter, setModerationFilter] = useState('pending');
  const [expandedJob, setExpandedJob] = useState(null);
  const [dialog, setDialog] = useState({ open: false, job: null, action: '', comment: '' });
  const [submitting, setSubmitting] = useState(false);

  const loadJobs = async () => {
    try {
      setLoading(true);
      const response = await adminService.getJobs({ limit: 100 });
      if (response.success) {
        setJobs(response.data || []);
      } else {
        toast.error(response.message || 'Erreur lors du chargement');
      }
    } catch (error) {
      toast.error('Impossible de charger les offres');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadJobs(); }, []);

  const filtered = jobs.filter(job => {
    const matchSearch = !searchTerm ||
      job.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.company?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.location?.toLowerCase().includes(searchTerm.toLowerCase());
    const modStatus = job.moderationStatus || 'approved';
    const matchStatus = moderationFilter === 'all' || modStatus === moderationFilter;
    return matchSearch && matchStatus;
  });

  const counts = {
    pending:  jobs.filter(j => (j.moderationStatus || 'approved') === 'pending').length,
    approved: jobs.filter(j => (j.moderationStatus || 'approved') === 'approved').length,
    rejected: jobs.filter(j => j.moderationStatus === 'rejected').length,
    total:    jobs.length,
  };

  const openDialog = (job, action) => {
    setDialog({ open: true, job, action, comment: '' });
  };

  const handleModerate = async () => {
    if (!dialog.job || !dialog.action) return;
    setSubmitting(true);
    try {
      const response = await adminService.moderateJob(dialog.job._id, dialog.action, dialog.comment);
      if (response.success) {
        toast.success(dialog.action === 'approve' ? 'Offre approuvée avec succès' : 'Offre rejetée');
        setDialog({ open: false, job: null, action: '', comment: '' });
        loadJobs();
      } else {
        toast.error(response.message || 'Erreur lors de la modération');
      }
    } catch (error) {
      toast.error(error.message || 'Erreur serveur');
    } finally {
      setSubmitting(false);
    }
  };

  const exportReport = () => {
    const report = { generatedAt: new Date().toISOString(), total: jobs.length, pending: counts.pending, approved: counts.approved, rejected: counts.rejected, jobs: filtered.map(j => ({ id: j._id, title: j.title, company: j.company, moderationStatus: j.moderationStatus || 'approved', createdAt: j.createdAt })) };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `moderation-${new Date().toISOString().split('T')[0]}.json`; a.click();
    URL.revokeObjectURL(url);
  };

  const getModerationBadge = (status) => {
    switch (status || 'approved') {
      case 'pending':  return <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200"><Clock className="h-3 w-3 mr-1"/>En attente</Badge>;
      case 'approved': return <Badge className="bg-green-100 text-green-800 border-green-200"><Check className="h-3 w-3 mr-1"/>Approuvée</Badge>;
      case 'rejected': return <Badge className="bg-red-100 text-red-800 border-red-200"><X className="h-3 w-3 mr-1"/>Rejetée</Badge>;
      default: return <Badge variant="secondary">{status}</Badge>;
    }
  };

  if (loading) return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center"><Loader2 className="h-10 w-10 animate-spin mx-auto mb-3 text-yellow-500"/><p className="text-gray-600">Chargement des offres…</p></div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Header */}
        <div className="mb-8 flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-1">{t('admin.jobs.title')}</h1>
            <p className="text-gray-600">Approuvez ou rejetez les offres soumises par les recruteurs</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={loadJobs}><RefreshCw className="h-4 w-4 mr-2"/>Actualiser</Button>
            <Button variant="outline" onClick={exportReport}><Download className="h-4 w-4 mr-2"/>Exporter</Button>
          </div>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Total', value: counts.total, color: 'text-gray-700', bg: 'bg-gray-50', border: 'border-gray-200', filter: 'all' },
            { label: 'En attente', value: counts.pending, color: 'text-yellow-700', bg: 'bg-yellow-50', border: 'border-yellow-200', filter: 'pending' },
            { label: 'Approuvées', value: counts.approved, color: 'text-green-700', bg: 'bg-green-50', border: 'border-green-200', filter: 'approved' },
            { label: 'Rejetées', value: counts.rejected, color: 'text-red-700', bg: 'bg-red-50', border: 'border-red-200', filter: 'rejected' },
          ].map(s => (
            <Card key={s.filter} className={`cursor-pointer border ${s.border} hover:shadow-md transition-shadow ${moderationFilter === s.filter ? 'ring-2 ring-yellow-400' : ''}`} onClick={() => setModerationFilter(s.filter)}>
              <CardContent className={`p-4 ${s.bg} rounded-lg`}>
                <p className="text-sm text-gray-500 mb-1">{s.label}</p>
                <p className={`text-3xl font-bold ${s.color}`}>{s.value}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Filters */}
        <Card className="mb-6">
          <CardContent className="p-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4"/>
                <Input placeholder="Rechercher par titre, entreprise, lieu…" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="pl-10"/>
              </div>
              <Select value={moderationFilter} onValueChange={setModerationFilter}>
                <SelectTrigger className="w-48">
                  <Filter className="h-4 w-4 mr-2"/>
                  <SelectValue placeholder="Statut modération"/>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous</SelectItem>
                  <SelectItem value="pending">En attente</SelectItem>
                  <SelectItem value="approved">Approuvées</SelectItem>
                  <SelectItem value="rejected">Rejetées</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Jobs list */}
        {filtered.length === 0 ? (
          <Card><CardContent className="py-16 text-center text-gray-500">
            <AlertTriangle className="h-10 w-10 mx-auto mb-3 text-gray-300"/>
            Aucune offre pour ces critères.
          </CardContent></Card>
        ) : (
          <div className="space-y-4">
            {filtered.map(job => {
              const modStatus = job.moderationStatus || 'approved';
              const isPending = modStatus === 'pending';
              return (
                <Card key={job._id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-2">
                          <h3 className="text-lg font-semibold text-gray-900 truncate">{job.title}</h3>
                          {getModerationBadge(modStatus)}
                          {job.urgent && <Badge className="bg-orange-100 text-orange-800 text-xs">Urgent</Badge>}
                        </div>
                        <div className="flex items-center gap-4 text-sm text-gray-500 flex-wrap mb-2">
                          <span className="flex items-center gap-1"><Building className="h-3.5 w-3.5"/>{job.company}</span>
                          <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5"/>{job.location}</span>
                          <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5"/>{new Date(job.createdAt).toLocaleDateString('fr-FR')}</span>
                          <span className="text-xs bg-gray-100 rounded px-2 py-0.5">{job.type}</span>
                        </div>
                        {job.moderationComment && (
                          <p className="text-sm text-gray-500 italic mt-1">Note admin : {job.moderationComment}</p>
                        )}
                        {expandedJob === job._id && (
                          <div className="mt-4 border-t pt-4 text-sm text-gray-700 space-y-3">
                            <div><strong>Description :</strong><p className="mt-1 whitespace-pre-wrap text-gray-600">{job.description || '—'}</p></div>
                            {job.requirements && <div><strong>Exigences :</strong><p className="mt-1 text-gray-600">{job.requirements}</p></div>}
                            {job.skills?.length > 0 && (
                              <div><strong>Compétences requises :</strong>
                                <div className="flex flex-wrap gap-1 mt-1">{job.skills.map((s, i) => <Badge key={i} variant="outline" className="text-xs">{s}</Badge>)}</div>
                              </div>
                            )}
                            {job.recruiter && typeof job.recruiter === 'object' && (
                              <div><strong>Recruteur :</strong> {job.recruiter.firstName} {job.recruiter.lastName} — {job.recruiter.email}</div>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2 flex-shrink-0 flex-wrap justify-end">
                        <Button variant="ghost" size="sm" onClick={() => setExpandedJob(expandedJob === job._id ? null : job._id)}>
                          {expandedJob === job._id ? <ChevronUp className="h-4 w-4"/> : <ChevronDown className="h-4 w-4"/>}
                          <span className="ml-1 text-xs">{expandedJob === job._id ? 'Réduire' : 'Détails'}</span>
                        </Button>
                        {isPending && (
                          <>
                            <Button size="sm" className="bg-green-600 hover:bg-green-700 text-white" onClick={() => openDialog(job, 'approve')}>
                              <Check className="h-4 w-4 mr-1"/>Approuver
                            </Button>
                            <Button size="sm" variant="outline" className="text-red-600 border-red-200 hover:bg-red-50" onClick={() => openDialog(job, 'reject')}>
                              <X className="h-4 w-4 mr-1"/>Rejeter
                            </Button>
                          </>
                        )}
                        {modStatus === 'approved' && (
                          <Button size="sm" variant="outline" className="text-red-600 border-red-200 hover:bg-red-50 text-xs" onClick={() => openDialog(job, 'reject')}>
                            <X className="h-4 w-4 mr-1"/>Révoquer
                          </Button>
                        )}
                        {modStatus === 'rejected' && (
                          <Button size="sm" className="bg-green-600 hover:bg-green-700 text-white text-xs" onClick={() => openDialog(job, 'approve')}>
                            <Check className="h-4 w-4 mr-1"/>Ré-approuver
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Moderation Dialog */}
      <Dialog open={dialog.open} onOpenChange={open => !open && setDialog({ open: false, job: null, action: '', comment: '' })}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className={dialog.action === 'approve' ? 'text-green-700' : 'text-red-700'}>
              {dialog.action === 'approve' ? '✅ Approuver cette offre' : '❌ Rejeter cette offre'}
            </DialogTitle>
            <DialogDescription>
              <strong>{dialog.job?.title}</strong> — {dialog.job?.company}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <p className="text-sm text-gray-600">
              {dialog.action === 'approve'
                ? 'Cette offre sera visible pour tous les candidats immédiatement après approbation.'
                : 'Cette offre sera masquée et le recruteur recevra une notification avec votre commentaire.'}
            </p>
            <div>
              <label className="text-sm font-medium text-gray-700 block mb-1">
                Commentaire {dialog.action === 'reject' ? '(obligatoire recommandé)' : '(optionnel)'}
              </label>
              <Textarea
                rows={3}
                placeholder={dialog.action === 'approve' ? 'Commentaire facultatif…' : 'Expliquez la raison du rejet…'}
                value={dialog.comment}
                onChange={e => setDialog(prev => ({ ...prev, comment: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setDialog({ open: false, job: null, action: '', comment: '' })}>{t('common.cancel')}</Button>
            <Button
              disabled={submitting}
              className={dialog.action === 'approve' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}
              onClick={handleModerate}
            >
              {submitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin"/> : null}
              {dialog.action === 'approve' ? 'Confirmer l\'approbation' : 'Confirmer le rejet'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default JobsModerationPage;
