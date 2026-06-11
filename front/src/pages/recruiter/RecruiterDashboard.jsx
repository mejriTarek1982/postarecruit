import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Briefcase,
  Users,
  Eye,
  Plus,
  TrendingUp,
  Clock,
  CheckCircle,
  FileText,
  BarChart3,
  Calendar,
  MapPin,
  Euro,
  ArrowRight,
  AlertCircle,
  Loader2
} from 'lucide-react';
import { jobService, applicationService } from '../../services/api';
import { toast } from 'sonner';

const RecruiterDashboard = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [recentApplications, setRecentApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Charger les offres et les candidatures en parallèle
      const [jobsResponse, applicationsResponse] = await Promise.all([
        jobService.getMyJobs(),
        applicationService.getRecruiterApplications()
      ]);

      if (jobsResponse.success) {
        setJobs(jobsResponse.data || []);
      }

      if (applicationsResponse.success) {
        const apps = applicationsResponse.data || [];
        setApplications(apps);

        // Trier par date pour obtenir les plus récentes
        const sortedApps = [...apps].sort((a, b) =>
          new Date(b.createdAt) - new Date(a.createdAt)
        );
        setRecentApplications(sortedApps.slice(0, 5));
      }

    } catch (err) {
      console.error('Erreur chargement dashboard:', err);
      setError('Impossible de charger les données du tableau de bord.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [user.id]);

  const handleUpdateStatus = async (applicationId, newStatus) => {
    try {
      const response = await applicationService.updateApplicationStatus(applicationId, { status: newStatus });
      if (response.success) {
        toast.success(`Candidature ${newStatus === 'accepted' ? 'acceptée' : 'refusée'}`);
        // Rafraîchir les données
        fetchDashboardData();
      }
    } catch (error) {
      console.error(error);
      toast.error("Erreur lors de la mise à jour du statut");
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'pending':
        return <span className="status-warning text-xs px-2.5 py-1 rounded-full font-medium">En attente</span>;
      case 'accepted':
        return <span className="status-accepted text-xs px-2.5 py-1 rounded-full font-medium">Acceptée</span>;
      case 'rejected':
        return <span className="status-rejected text-xs px-2.5 py-1 rounded-full font-medium">Refusée</span>;
      default:
        return <span className="status-pending text-xs px-2.5 py-1 rounded-full font-medium">Inconnue</span>;
    }
  };

  const stats = [
    {
      title: 'Offres publiées',
      value: jobs.length,
      icon: Briefcase,
      color: 'text-poste-navy',
      bgColor: 'stat-card-navy',
      trend: 'Total actif'
    },
    {
      title: 'Candidatures reçues',
      value: applications.length,
      icon: FileText,
      color: 'text-green-700',
      bgColor: 'stat-card-green',
      trend: 'Total reçu'
    },
    {
      title: 'En attente de réponse',
      value: applications.filter(app => app.status === 'pending').length,
      icon: Clock,
      color: 'text-amber-700',
      bgColor: 'stat-card-yellow',
      trend: 'À traiter'
    },
    {
      title: 'Candidats acceptés',
      value: applications.filter(app => app.status === 'accepted').length,
      icon: CheckCircle,
      color: 'text-poste-navy',
      bgColor: 'stat-card-navy',
      trend: 'Total acceptés'
    }
  ];

  if (loading) {
    return (
      <div className="min-h-screen page-bg flex items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin" style={{color:'#1B2B7A'}} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen page-bg flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6 text-center">
            <AlertCircle className="h-12 w-12 mx-auto mb-4" style={{color:'#dc2626'}} />
            <h3 className="text-lg font-medium mb-2" style={{color:'#1B2B7A'}}>Erreur</h3>
            <p className="text-gray-600 mb-4">{error}</p>
            <Button onClick={fetchDashboardData} style={{backgroundColor:'#1B2B7A',color:'#fff'}}>{t('common.retry')}</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen page-bg">
      <div className="page-header">
        <div className="max-w-7xl mx-auto flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-bold">{t('recruiter.dashboard.title')}</h1>
            <p style={{color:'rgba(255,255,255,0.75)'}}>Bonjour {user.firstName}, gérez vos offres et candidatures</p>
          </div>
          <Button asChild style={{backgroundColor:'#FFD100',color:'#1B2B7A',fontWeight:700}}>
            <Link to="/recruiter/jobs/new"><Plus className="h-4 w-4 mr-2" />Nouvelle offre</Link>
          </Button>
        </div>
      </div>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Statistiques */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {stats.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <Card key={index} className="card-hover" style={{borderColor:'#dde3f0'}}>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className={`${stat.bgColor} rounded-xl p-3`}>
                      <Icon className={`h-6 w-6 ${stat.color}`} />
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold" style={{color:'#1B2B7A'}}>{stat.value}</p>
                      <p className="text-sm text-gray-500">{stat.title}</p>
                    </div>
                  </div>
                  <div className="flex items-center text-sm text-gray-400">
                    <TrendingUp className="h-4 w-4 mr-1" />
                    {stat.trend}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Actions rapides */}
          <div className="lg:col-span-1">
            <Card style={{borderColor:'#dde3f0'}}>
              <CardHeader style={{borderBottom:'1px solid #eef0f9'}}>
                <CardTitle className="flex items-center" style={{color:'#1B2B7A'}}>
                  <BarChart3 className="h-5 w-5 mr-2" style={{color:'#FFD100'}} />
                  Actions rapides
                </CardTitle>
                <CardDescription>Gérez vos recrutements efficacement</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 pt-4">
                <Button asChild className="w-full justify-start" style={{backgroundColor:'#1B2B7A',color:'#fff'}}>
                  <Link to="/recruiter/jobs/new"><Plus className="h-4 w-4 mr-2" />Publier une offre</Link>
                </Button>
                <Button asChild variant="outline" className="w-full justify-start" style={{borderColor:'#1B2B7A',color:'#1B2B7A'}}>
                  <Link to="/recruiter/jobs"><Briefcase className="h-4 w-4 mr-2" />Mes offres</Link>
                </Button>
                <Button asChild variant="outline" className="w-full justify-start" style={{borderColor:'#1B2B7A',color:'#1B2B7A'}}>
                  <Link to="/recruiter/applications"><Users className="h-4 w-4 mr-2" />Candidatures</Link>
                </Button>
              </CardContent>
            </Card>

            <Card className="mt-6" style={{borderColor:'#dde3f0',backgroundColor:'rgba(27,43,122,0.03)'}}>
              <CardHeader>
                <CardTitle className="flex items-center" style={{color:'#1B2B7A'}}>
                  <AlertCircle className="h-5 w-5 mr-2" style={{color:'#FFD100'}} />
                  Conseil du jour
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600 mb-4">
                  Répondez rapidement aux candidatures pour améliorer votre taux de conversion.
                </p>
                <Button asChild size="sm" variant="outline" style={{borderColor:'#1B2B7A',color:'#1B2B7A'}}>
                  <Link to="/recruiter/applications">Voir les candidatures <ArrowRight className="h-4 w-4 ml-2" /></Link>
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Candidatures récentes */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center">
                      <Users className="h-5 w-5 mr-2" />
                      Candidatures récentes
                    </CardTitle>
                    <CardDescription>
                      Les dernières candidatures reçues
                    </CardDescription>
                  </div>
                  <Button asChild variant="outline" size="sm">
                    <Link to="/recruiter/applications">
                      {t('common.seeAll')}
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </Link>
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {recentApplications.length > 0 ? (
                  <div className="space-y-4">
                    {recentApplications.map((application) => (
                      <div key={application._id || application.id} className="border rounded-lg p-4 hover:bg-gray-50 transition-colors">
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <h4 className="font-medium text-gray-900">
                              {application.candidate?.firstName} {application.candidate?.lastName}
                            </h4>
                            <p className="text-sm text-gray-600">
                              Candidature pour : {application.job?.title}
                            </p>
                          </div>
                          {getStatusBadge(application.status)}
                        </div>
                        <div className="flex items-center text-sm text-gray-500 space-x-4 mb-3">
                          <span className="flex items-center">
                            <Calendar className="h-4 w-4 mr-1" />
                            {new Date(application.createdAt).toLocaleDateString('fr-FR')}
                          </span>
                          <span>{application.candidate?.email}</span>
                        </div>
                        {application.coverLetter && (
                          <p className="text-sm text-gray-600 line-clamp-2 mb-3">
                            {application.coverLetter}
                          </p>
                        )}
                        <div className="flex gap-2">
                          <Button size="sm" variant="outline" asChild>
                            <Link to={`/recruiter/candidate/${application._id || application.id}`}>
                              <Eye className="h-4 w-4 mr-1" />
                              Voir le profil
                            </Link>
                          </Button>
                          {application.status === 'pending' && (
                            <>
                              <Button
                                size="sm"
                                style={{backgroundColor:'#155724',color:'#fff'}}
                                onClick={() => handleUpdateStatus(application._id || application.id, 'accepted')}
                              >
                                Accepter
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                style={{color:'#721c24',borderColor:'#f5c6cb'}}
                                onClick={() => handleUpdateStatus(application._id || application.id, 'rejected')}
                              >
                                Refuser
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                   <Users className="h-12 w-12 mx-auto mb-4" style={{color:'#c5cfe8'}} />
                   <h3 className="text-lg font-medium mb-2" style={{color:'#1B2B7A'}}>Aucune candidature pour le moment</h3>
                   <p className="text-gray-500 mb-4">Publiez des offres pour commencer à recevoir des candidatures</p>
                   <Button asChild style={{backgroundColor:'#1B2B7A',color:'#fff'}}>
                     <Link to="/recruiter/jobs/new"><Plus className="h-4 w-4 mr-2" />Publier une offre</Link>
                   </Button>
                 </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Mes offres actives */}
        <Card className="mt-8" style={{borderColor:'#dde3f0'}}>
          <CardHeader style={{borderBottom:'1px solid #eef0f9'}}>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center" style={{color:'#1B2B7A'}}>
                  <Briefcase className="h-5 w-5 mr-2" style={{color:'#FFD100'}} />
                  Mes offres actives
                </CardTitle>
                <CardDescription>Gérez vos offres d'emploi publiées</CardDescription>
              </div>
              <Button asChild variant="outline" size="sm" style={{borderColor:'#1B2B7A',color:'#1B2B7A'}}>
                <Link to="/recruiter/jobs">Gérer toutes les offres <ArrowRight className="h-4 w-4 ml-2" /></Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {jobs.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {jobs.slice(0, 6).map((job) => (
                  <div key={job._id || job.id} className="border rounded-xl p-4 card-hover" style={{borderColor:'#dde3f0'}}>
                    <div className="flex justify-between items-start mb-3">
                      <span className="text-xs px-2.5 py-1 rounded-full font-medium" style={{backgroundColor:'rgba(27,43,122,0.08)',color:'#1B2B7A'}}>{job.type}</span>
                      <span className="text-xs text-gray-400">{new Date(job.createdAt).toLocaleDateString('fr-FR')}</span>
                    </div>
                    <h4 className="font-semibold mb-2" style={{color:'#1B2B7A'}}>{job.title}</h4>
                    <div className="space-y-2 mb-4">
                      <div className="flex items-center text-sm text-gray-600">
                        <MapPin className="h-4 w-4 mr-2" />
                        {job.location}
                      </div>
                      {job.salary && (
                        <div className="flex items-center text-sm text-gray-600">
                          <Euro className="h-4 w-4 mr-2" />
                          {job.salary.min ? `${job.salary.min} - ${job.salary.max || ''}` : 'Non spécifié'}
                        </div>
                      )}
                      <div className="flex items-center text-sm text-gray-600">
                        <Users className="h-4 w-4 mr-2" />
                        {job.applicationCount || 0} candidature{job.applicationCount > 1 ? 's' : ''}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" className="flex-1" asChild>
                        <Link to={`/jobs/${job._id || job.id}`}>
                          <Eye className="h-4 w-4 mr-1" />
                          Voir
                        </Link>
                      </Button>
                      <Button size="sm" className="flex-1" asChild>
                        <Link to={`/recruiter/applications?jobId=${job._id || job.id}`}>
                          Candidatures
                        </Link>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Briefcase className="h-12 w-12 mx-auto mb-4" style={{color:'#c5cfe8'}} />
                <h3 className="text-lg font-medium mb-2" style={{color:'#1B2B7A'}}>Aucune offre publiée</h3>
                <p className="text-gray-500 mb-4">Commencez par publier votre première offre d'emploi</p>
                <Button asChild style={{backgroundColor:'#1B2B7A',color:'#fff'}}>
                  <Link to="/recruiter/jobs/new"><Plus className="h-4 w-4 mr-2" />Publier une offre</Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default RecruiterDashboard;
