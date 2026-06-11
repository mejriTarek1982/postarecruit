import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/AuthContext';
import { jobService } from '../../services/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Search,
  Plus,
  Edit,
  Trash2,
  Eye,
  Users,
  Calendar,
  MapPin,
  Euro,
  Briefcase,
  Filter,
  Copy,
  TrendingUp,
  RefreshCw,
  AlertTriangle,
  Loader2
} from 'lucide-react';
import { toast } from 'sonner';

const STATUS_CFG = {
  active:  { label: 'نشطة',    color: 'bg-green-100 text-green-800' },
  draft:   { label: 'مسودة',   color: 'bg-gray-100 text-gray-600' },
  paused:  { label: 'موقوفة',  color: 'bg-yellow-100 text-yellow-800' },
  closed:  { label: 'مغلقة',   color: 'bg-red-100 text-red-700' },
};

const MOD_CFG = {
  pending:  { label: 'قيد المراجعة', color: 'bg-blue-100 text-blue-800' },
  approved: { label: 'موافق عليها',  color: 'bg-green-100 text-green-800' },
  rejected: { label: 'مرفوضة',       color: 'bg-red-100 text-red-700' },
};

const JobsManagementPage = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [jobs, setJobs] = useState([]);
  const [filteredJobs, setFilteredJobs] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [sortBy, setSortBy] = useState('date');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deleteJobId, setDeleteJobId] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    loadJobs();
  }, [user.id]);

  useEffect(() => {
    filterAndSortJobs();
  }, [searchTerm, statusFilter, typeFilter, sortBy, jobs]);

  const loadJobs = async () => {
    if (!user) return;
    try {
      setLoading(true);
      setError(null);
      const response = await jobService.getMyJobs();
      if (response.success) {
        setJobs(response.data || []);
      } else {
        setError(response.message || 'Erreur lors du chargement des offres');
        toast.error("Erreur lors du chargement des offres");
      }
    } catch (error) {
      console.error('Erreur lors du chargement des offres:', error);
      setError('Impossible de charger les offres d\'emploi. Veuillez réessayer.');
      toast.error("Impossible de charger vos offres");
    } finally {
      setLoading(false);
    }
  };

  const filterAndSortJobs = () => {
    let filtered = [...jobs];

    // Filtrer par terme de recherche
    if (searchTerm) {
      filtered = filtered.filter(job =>
        job.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (job.description && job.description.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (job.requirements && job.requirements.some && job.requirements.some(req => req.toLowerCase().includes(searchTerm.toLowerCase())))
      );
    }

    // Filtrer par statut
    if (statusFilter !== 'all') {
      filtered = filtered.filter(job => job.status === statusFilter);
    }

    // Filtrer par type
    if (typeFilter !== 'all') {
      filtered = filtered.filter(job => job.type === typeFilter || job.contractType === typeFilter);
    }

    // Trier
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'date':
          return new Date(b.createdAt) - new Date(a.createdAt);
        case 'title':
          return a.title.localeCompare(b.title);
        case 'applications':
          return (b.applicationsCount || 0) - (a.applicationsCount || 0);
        default:
          return 0;
      }
    });

    setFilteredJobs(filtered);
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'active':
        return <span className="status-active text-xs px-2.5 py-1 rounded-full font-medium">Active</span>;
      case 'draft':
        return <span className="status-draft text-xs px-2.5 py-1 rounded-full font-medium">Brouillon</span>;
      case 'closed':
      case 'expired':
        return <span className="status-rejected text-xs px-2.5 py-1 rounded-full font-medium">Expirée</span>;
      default:
        return <span className="status-pending text-xs px-2.5 py-1 rounded-full font-medium">Inconnue</span>;
    }
  };

  const getJobsByStatus = (status) => {
    if (status === 'expired') {
      return jobs.filter(job => job.status === 'expired' || job.status === 'closed');
    }
    return jobs.filter(job => job.status === status);
  };

  const statusCounts = {
    all: jobs.length,
    active: getJobsByStatus('active').length,
    draft: getJobsByStatus('draft').length,
    expired: getJobsByStatus('expired').length
  };

  const handleDeleteJob = async (jobId) => {
    try {
      setIsDeleting(true);
      const response = await jobService.deleteJob(jobId);
      if (response.success) {
        setJobs(prev => prev.filter(job => (job.id || job._id) !== jobId));
        setDeleteJobId(null);
        toast.success("Offre supprimée avec succès");
      } else {
        toast.error(response.message || 'Erreur lors de la suppression');
      }
    } catch (error) {
      console.error('Erreur lors de la suppression:', error);
      toast.error('Impossible de supprimer l\'offre');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDuplicateJob = async (job) => {
    try {
      // Préparer les données pour la duplication
      // On retire les champs système (id, createdAt, etc.)
      const { _id, id, createdAt, updatedAt, applicationsCount, __v, ...jobData } = job;

      const newJobData = {
        ...jobData,
        title: `${jobData.title} (Copie)`,
        status: 'draft' // On met en brouillon par défaut
      };

      const response = await jobService.createJob(newJobData);
      if (response.success) {
        toast.success("Offre dupliquée avec succès");
        await loadJobs(); // Recharger la liste
      } else {
        toast.error(response.message || 'Erreur lors de la duplication');
      }
    } catch (error) {
      console.error('Erreur lors de la duplication:', error);
      toast.error('Impossible de dupliquer l\'offre');
    }
  };

  const handleEditJob = (jobId) => {
    navigate(`/recruiter/jobs/edit/${jobId}`);
  };

  const handleViewJob = (jobId) => {
    navigate(`/jobs/${jobId}`);
  };

  const handleViewApplications = (jobId) => {
    navigate(`/recruiter/applications?jobId=${jobId}`);
  };

  return (
    <div className="min-h-screen page-bg">
      <div className="page-header">
        <div className="max-w-7xl mx-auto flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-bold">{t('recruiter.jobs.title')}</h1>
            <p style={{color:'rgba(255,255,255,0.75)'}}>Gérez toutes vos offres d'emploi publiées</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={loadJobs} disabled={loading} style={{backgroundColor:'rgba(255,255,255,0.1)',color:'#fff',borderColor:'rgba(255,255,255,0.3)'}}>
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />Actualiser
            </Button>
            <Button asChild style={{backgroundColor:'#FFD100',color:'#1B2B7A',fontWeight:700}}>
              <Link to="/recruiter/jobs/new"><Plus className="h-4 w-4 mr-2" />Nouvelle offre</Link>
            </Button>
          </div>
        </div>
      </div>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Affichage des erreurs */}
        {error && (
          <Alert className="mb-6" variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              {error}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setError(null)}
                className="ml-2 bg-white/10 hover:bg-white/20 border-white/20 text-white"
              >
                Fermer
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {/* Loading state */}
        {loading && jobs.length === 0 ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600 mr-3" />
            <span className="text-gray-600">{t('common.loading')}</span>
          </div>
        ) : (
          <>
            {/* Statistiques rapides */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              <Card style={{borderColor:'#dde3f0'}}>
                <CardContent className="p-4 text-center">
                  <div className="text-2xl font-bold" style={{color:'#1B2B7A'}}>{statusCounts.all}</div>
                  <div className="text-sm text-gray-500">Total</div>
                </CardContent>
              </Card>
              <Card style={{borderColor:'#dde3f0'}}>
                <CardContent className="p-4 text-center">
                  <div className="text-2xl font-bold" style={{color:'#155724'}}>{statusCounts.active}</div>
                  <div className="text-sm text-gray-500">Actives</div>
                </CardContent>
              </Card>
              <Card style={{borderColor:'#dde3f0'}}>
                <CardContent className="p-4 text-center">
                  <div className="text-2xl font-bold" style={{color:'#856404'}}>{statusCounts.draft}</div>
                  <div className="text-sm text-gray-500">Brouillons</div>
                </CardContent>
              </Card>
              <Card style={{borderColor:'#dde3f0'}}>
                <CardContent className="p-4 text-center">
                  <div className="text-2xl font-bold" style={{color:'#721c24'}}>{statusCounts.expired}</div>
                  <div className="text-sm text-gray-500">Expirées</div>
                </CardContent>
              </Card>
            </div>

            {/* Filtres et recherche */}
            <Card className="mb-6">
              <CardContent className="p-6">
                <div className="flex flex-col md:flex-row gap-4">
                  <div className="flex-1 relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                    <Input
                      placeholder="Rechercher par titre, description ou compétences..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-full md:w-48">
                      <SelectValue placeholder="Filtrer par statut" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tous les statuts</SelectItem>
                      <SelectItem value="active">Actives</SelectItem>
                      <SelectItem value="draft">Brouillons</SelectItem>
                      <SelectItem value="expired">Expirées</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={typeFilter} onValueChange={setTypeFilter}>
                    <SelectTrigger className="w-full md:w-48">
                      <SelectValue placeholder="Type de contrat" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tous les types</SelectItem>
                      <SelectItem value="CDI">CDI</SelectItem>
                      <SelectItem value="CDD">CDD</SelectItem>
                      <SelectItem value="Freelance">Freelance</SelectItem>
                      <SelectItem value="Stage">Stage</SelectItem>
                      <SelectItem value="Alternance">Alternance</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={sortBy} onValueChange={setSortBy}>
                    <SelectTrigger className="w-full md:w-48">
                      <SelectValue placeholder="Trier par" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="date">Date de publication</SelectItem>
                      <SelectItem value="title">Titre</SelectItem>
                      <SelectItem value="applications">Nombre de candidatures</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            {/* Onglets par statut */}
            <Tabs value={statusFilter} onValueChange={setStatusFilter} className="mb-6">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="all">
                  Toutes ({statusCounts.all})
                </TabsTrigger>
                <TabsTrigger value="active">
                  Actives ({statusCounts.active})
                </TabsTrigger>
                <TabsTrigger value="draft">
                  Brouillons ({statusCounts.draft})
                </TabsTrigger>
                <TabsTrigger value="expired">
                  Expirées ({statusCounts.expired})
                </TabsTrigger>
              </TabsList>
            </Tabs>

            {/* Liste des offres */}
            <div className="space-y-4">
              {filteredJobs.length > 0 ? (
                filteredJobs.map((job) => (
                  <Card key={job._id || job.id} className="card-hover" style={{borderColor:'#dde3f0'}}>
                    <CardContent className="p-6">
                      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex-1">
                          <div className="flex items-start justify-between mb-4">
                            <div>
                              <div className="flex items-center gap-3 mb-2">
                                <h3 className="text-xl font-semibold" style={{color:'#1B2B7A'}}>{job.title}</h3>
                                <span className="text-xs px-2.5 py-1 rounded-full" style={{backgroundColor:'rgba(27,43,122,0.08)',color:'#1B2B7A'}}>{job.type || job.contractType}</span>
                                {getStatusBadge(job.status)}
                              </div>
                              <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500 mb-3">
                                <span className="flex items-center">
                                  <MapPin className="h-4 w-4 mr-1" />
                                  {job.location}
                                </span>
                                {job.salary && (
                                  <span className="flex items-center">
                                    <Euro className="h-4 w-4 mr-1" />
                                    {typeof job.salary === 'object'
                                      ? `${job.salary.min}${job.salary.max ? ' - ' + job.salary.max : ''}`
                                      : job.salary}
                                  </span>
                                )}
                                <span className="flex items-center">
                                  <Calendar className="h-4 w-4 mr-1" />
                                  Publié le {new Date(job.createdAt).toLocaleDateString('fr-FR')}
                                </span>
                                <span className="flex items-center">
                                  <Users className="h-4 w-4 mr-1" />
                                  {job.applicationCount || 0} candidature{(job.applicationCount || 0) > 1 ? 's' : ''}
                                </span>
                              </div>
                            </div>
                          </div>

                          <p className="text-gray-700 mb-4 line-clamp-2">
                            {job.description}
                          </p>

                          <div className="flex flex-wrap gap-2 mb-4">
                            {(() => {
                              const reqs = Array.isArray(job.requirements)
                                ? job.requirements
                                : (job.requirements ? job.requirements.split('\n').filter(Boolean) : []);

                              return (
                                <>
                                  {reqs.slice(0, 4).map((req, index) => (
                                    <Badge key={index} variant="outline" className="text-xs">
                                      {req}
                                    </Badge>
                                  ))}
                                  {reqs.length > 4 && (
                                    <Badge variant="outline" className="text-xs">
                                      +{reqs.length - 4}
                                    </Badge>
                                  )}
                                </>
                              );
                            })()}
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row lg:flex-col gap-2 lg:ml-6">
                          <Button
                            variant="outline"
                            size="sm"
                            className="w-full lg:w-32"
                            onClick={() => handleViewJob(job._id || job.id)}
                          >
                            <Eye className="h-4 w-4 mr-2" />
                            {t('common.view')}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="w-full lg:w-32"
                            onClick={() => handleViewApplications(job._id || job.id)}
                          >
                            <Users className="h-4 w-4 mr-2" />
                            Candidatures
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="w-full lg:w-32"
                            onClick={() => handleEditJob(job._id || job.id)}
                          >
                            <Edit className="h-4 w-4 mr-2" />
                            {t('common.edit')}
                          </Button>

                          {/* Menu d'actions supplémentaires */}
                          <div className="flex gap-1">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleDuplicateJob(job)}
                              className="flex-1"
                              disabled={loading}
                            >
                              <Copy className="h-4 w-4 mr-1" />
                              Dupliquer
                            </Button>
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="text-red-600 border-red-200 hover:bg-red-50"
                                  onClick={() => setDeleteJobId(job._id || job.id)}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </DialogTrigger>
                              <DialogContent>
                                <DialogHeader>
                                  <DialogTitle>Confirmer la suppression</DialogTitle>
                                  <DialogDescription>
                                    Êtes-vous sûr de vouloir supprimer l'offre "{job.title}" ?
                                    Cette action est irréversible et supprimera également toutes les candidatures associées.
                                  </DialogDescription>
                                </DialogHeader>
                                <DialogFooter>
                                  <Button
                                    variant="outline"
                                    onClick={() => setDeleteJobId(null)}
                                    disabled={isDeleting}
                                  >
                                    {t('common.cancel')}
                                  </Button>
                                  <Button
                                    variant="destructive"
                                    onClick={() => handleDeleteJob(job._id || job.id)}
                                    disabled={isDeleting}
                                  >
                                    {isDeleting ? (
                                      <>
                                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                        Suppression...
                                      </>
                                    ) : (
                                      <>
                                        <Trash2 className="h-4 w-4 mr-2" />
                                        {t('common.delete')}
                                      </>
                                    )}
                                  </Button>
                                </DialogFooter>
                              </DialogContent>
                            </Dialog>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              ) : (
                <Card>
                  <CardContent className="text-center py-12">
                    <Briefcase className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      {statusFilter === 'all'
                        ? 'Aucune offre pour le moment'
                        : `Aucune offre ${statusFilter === 'active' ? 'active' : statusFilter === 'draft' ? 'en brouillon' : 'expirée'}`
                      }
                    </h3>
                    <p className="text-gray-600 mb-4">
                      {statusFilter === 'all'
                        ? 'Commencez par publier votre première offre d\'emploi'
                        : 'Modifiez vos filtres pour voir d\'autres offres'
                      }
                    </p>
                    {statusFilter === 'all' ? (
                      <Button asChild>
                        <Link to="/recruiter/jobs/new">
                          <Plus className="h-4 w-4 mr-2" />
                          Publier une offre
                        </Link>
                      </Button>
                    ) : (
                      <Button variant="outline" onClick={() => setStatusFilter('all')}>
                        Voir toutes les offres
                      </Button>
                    )}
                  </CardContent>
                </Card>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

// moderationStatus display handled via MOD_CFG
export default JobsManagementPage;
