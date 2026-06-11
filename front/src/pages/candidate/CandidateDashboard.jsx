import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Search, FileText, User, Clock, CheckCircle, XCircle,
  Eye, MapPin, Briefcase, ArrowRight, Plus, Loader2,
  AlertCircle, TrendingUp, Star, Calendar
} from 'lucide-react';
import { jobService, applicationService } from '../../services/api';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';

const STATUS_ICONS = {
  pending:     { color: 'status-warning',  Icon: Clock },
  reviewed:    { color: 'status-review',   Icon: Eye },
  shortlisted: { color: 'status-pending',  Icon: Star },
  interview:   { color: 'status-pending',  Icon: Calendar },
  accepted:    { color: 'status-accepted', Icon: CheckCircle },
  rejected:    { color: 'status-rejected', Icon: XCircle },
  withdrawn:   { color: 'status-warning',  Icon: XCircle },
};

const CandidateDashboard = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [applications, setApplications] = useState([]);
  const [stats, setStats]               = useState(null);
  const [recentJobs, setRecentJobs]     = useState([]);
  const [recommended, setRecommended]   = useState([]);
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState(null);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      try {
        setLoading(true);
        setError(null);

        const [appRes, statsRes, jobsRes] = await Promise.all([
          applicationService.getMyCandidateApplications({ limit: 5 }),
          applicationService.getCandidateStats(),
          jobService.getJobs({ limit: 4, sortBy: 'createdAt', sortOrder: 'desc' }),
        ]);

        if (appRes.success)   setApplications(appRes.data || []);
        if (statsRes.success) setStats(statsRes.data || statsRes.stats || null);
        if (jobsRes.success)  setRecentJobs(jobsRes.data || []);

        // Recommandations si le candidat a des compétences
        if (user.skills?.length > 0) {
          try {
            const recRes = await jobService.getRecommendations({ limit: 3 });
            if (recRes.success) setRecommended(recRes.data || []);
          } catch (_) { /* pas bloquant */ }
        }
      } catch (err) {
        setError(t('candidate.dashboard.error'));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user]);

  // Calcul complétude profil
  const profileCompletion = (() => {
    if (!user) return 0;
    const fields = ['firstName','lastName','email','phone','skills','experience','education','resume'];
    const done = fields.filter(f => {
      const v = user[f];
      return v && (Array.isArray(v) ? v.length > 0 : true);
    });
    return Math.round((done.length / fields.length) * 100);
  })();

  const statCards = [
    { label: t('candidate.dashboard.stats.total'),     value: stats?.total ?? applications.length,                                                icon: FileText,    color: 'text-poste-navy',  bg: 'stat-card-navy' },
    { label: t('candidate.dashboard.stats.pending'),   value: stats?.byStatus?.pending ?? applications.filter(a=>a.status==='pending').length,    icon: Clock,       color: 'text-amber-700',   bg: 'stat-card-yellow' },
    { label: t('candidate.dashboard.stats.interviews'),value: stats?.byStatus?.interview ?? applications.filter(a=>a.status==='interview').length, icon: Calendar,    color: 'text-poste-navy',  bg: 'stat-card-navy' },
    { label: t('candidate.dashboard.stats.accepted'),  value: stats?.byStatus?.accepted ?? applications.filter(a=>a.status==='accepted').length,  icon: CheckCircle, color: 'text-green-700',   bg: 'stat-card-green' },
  ];

  if (loading) return (
    <div className="min-h-screen page-bg flex items-center justify-center">
      <Loader2 className="h-10 w-10 animate-spin text-poste-navy" style={{color:'#1B2B7A'}}/>
    </div>
  );

  if (error) return (
    <div className="min-h-screen page-bg flex items-center justify-center p-4">
      <Card className="max-w-md w-full">
        <CardContent className="pt-6 text-center">
          <AlertCircle className="h-10 w-10 mx-auto mb-3" style={{color:'#dc2626'}}/>
          <p className="text-gray-700 mb-4">{error}</p>
          <Button onClick={() => window.location.reload()} style={{backgroundColor:'#1B2B7A',color:'#fff'}}>{t('common.retry')}</Button>
        </CardContent>
      </Card>
    </div>
  );

  return (
    <div className="min-h-screen page-bg">
      {/* Bannière header */}
      <div className="page-header">
        <div className="max-w-7xl mx-auto flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-bold">{t('candidate.dashboard.greeting', { name: user?.firstName })}</h1>
            <p className="mt-1" style={{color:'rgba(255,255,255,0.75)'}}>{t('candidate.dashboard.subtitle')}</p>
          </div>
          <Button asChild style={{backgroundColor:'#FFD100',color:'#1B2B7A',fontWeight:700}}>
            <Link to="/jobs"><Search className="h-4 w-4 mr-2"/>{t('candidate.dashboard.searchBtn')}</Link>
          </Button>
        </div>
      </div>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">

        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {statCards.map((s, i) => {
            const Icon = s.icon;
            return (
              <Card key={i} className="card-hover border" style={{borderColor:'#dde3f0'}}>
                <CardContent className="p-5">
                  <div className={`${s.bg} rounded-xl w-11 h-11 flex items-center justify-center mb-3`}>
                    <Icon className={`h-5 w-5 ${s.color}`}/>
                  </div>
                  <p className="text-2xl font-bold" style={{color:'#1B2B7A'}}>{s.value ?? 0}</p>
                  <p className="text-sm text-gray-500 mt-0.5">{s.label}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* Colonne gauche */}
          <div className="lg:col-span-1 space-y-6">

            {/* Complétude profil */}
            <Card style={{borderColor:'#dde3f0'}}>
              <CardHeader className="pb-3" style={{borderBottom:'1px solid #eef0f9'}}>
                <CardTitle className="text-base flex items-center gap-2" style={{color:'#1B2B7A'}}>
                  <User className="h-4 w-4" style={{color:'#FFD100'}}/>{t('candidate.dashboard.profile.title')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-gray-600">{t('candidate.dashboard.profile.completion')}</span>
                  <span className="text-sm font-bold" style={{color: profileCompletion >= 80 ? '#155724' : '#1B2B7A'}}>{profileCompletion}%</span>
                </div>
                <Progress value={profileCompletion} className="h-2 mb-3"/>
                {profileCompletion < 100 && (
                  <p className="text-xs text-gray-400 mb-3">
                    {!user?.resume      && `• ${t('candidate.dashboard.profile.addCV')}  `}
                    {!(user?.phone)     && `• ${t('candidate.profile.sections.phone')} manquant  `}
                    {!(user?.skills?.length > 0) && `• ${t('candidate.profile.sections.skills')}`}
                  </p>
                )}
                <Button asChild size="sm" className="w-full" style={{backgroundColor:'#1B2B7A',color:'#fff'}}>
                  <Link to="/candidate/profile"><User className="h-4 w-4 mr-2"/>{t('candidate.dashboard.profile.complete')}</Link>
                </Button>
              </CardContent>
            </Card>

            {/* Actions rapides */}
            <Card style={{borderColor:'#dde3f0'}}>
              <CardHeader className="pb-3" style={{borderBottom:'1px solid #eef0f9'}}>
                <CardTitle className="text-base flex items-center gap-2" style={{color:'#1B2B7A'}}>
                  <TrendingUp className="h-4 w-4" style={{color:'#FFD100'}}/>{t('candidate.dashboard.quickActions.title')}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button asChild variant="outline" className="w-full justify-start" size="sm" style={{borderColor:'#1B2B7A',color:'#1B2B7A'}}>
                  <Link to="/jobs"><Search className="h-4 w-4 mr-2"/>{t('candidate.dashboard.quickActions.findJob')}</Link>
                </Button>
                <Button asChild variant="outline" className="w-full justify-start" size="sm" style={{borderColor:'#1B2B7A',color:'#1B2B7A'}}>
                  <Link to="/candidate/applications"><FileText className="h-4 w-4 mr-2"/>{t('candidate.dashboard.quickActions.myApplications')}</Link>
                </Button>
                <Button asChild variant="outline" className="w-full justify-start" size="sm" style={{borderColor:'#1B2B7A',color:'#1B2B7A'}}>
                  <Link to="/candidate/profile"><User className="h-4 w-4 mr-2"/>{t('candidate.dashboard.quickActions.myProfile')}</Link>
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Colonne droite */}
          <div className="lg:col-span-2 space-y-6">

            {/* Candidatures récentes */}
            <Card style={{borderColor:'#dde3f0'}}>
              <CardHeader style={{borderBottom:'1px solid #eef0f9'}}>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2" style={{color:'#1B2B7A'}}>
                    <FileText className="h-5 w-5" style={{color:'#1B2B7A'}}/>{t('candidate.dashboard.recentApplications.title')}
                  </CardTitle>
                  <Button asChild variant="ghost" size="sm" style={{color:'#1B2B7A'}}>
                    <Link to="/candidate/applications">{t('common.seeAll')} <ArrowRight className="h-4 w-4 ml-1"/></Link>
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {applications.length === 0 ? (
                  <div className="text-center py-8">
                    <FileText className="h-10 w-10 mx-auto mb-3" style={{color:'#c5cfe8'}}/>
                    <p className="text-gray-500 mb-4">{t('candidate.dashboard.recentApplications.empty')}</p>
                    <Button asChild size="sm" style={{backgroundColor:'#1B2B7A',color:'#fff'}}>
                      <Link to="/jobs"><Plus className="h-4 w-4 mr-2"/>{t('candidate.dashboard.recentApplications.applyBtn')}</Link>
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {applications.map(app => {
                      const cfg = STATUS_ICONS[app.status] || STATUS_ICONS.pending;
                      const Icon = cfg.Icon;
                      const statusLabel = t(`status.${app.status}`) || app.status;
                      const job = app.jobId || {};
                      return (
                        <div key={app._id} className="flex items-center justify-between p-3 rounded-lg border transition-colors" style={{borderColor:'#eef0f9'}} onMouseEnter={e=>e.currentTarget.style.backgroundColor='#f4f6fb'} onMouseLeave={e=>e.currentTarget.style.backgroundColor=''}>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm truncate" style={{color:'#1B2B7A'}}>{job.title || 'Offre supprimée'}</p>
                            <div className="flex items-center gap-3 text-xs text-gray-500 mt-0.5">
                              {job.company && <span className="flex items-center gap-1"><Briefcase className="h-3 w-3"/>{job.company}</span>}
                              {job.location && <span className="flex items-center gap-1"><MapPin className="h-3 w-3"/>{job.location}</span>}
                              <span>{new Date(app.createdAt).toLocaleDateString('fr-FR')}</span>
                            </div>
                          </div>
                          <span className={`${cfg.color} flex items-center gap-1 text-xs ml-3 flex-shrink-0 px-2.5 py-1 rounded-full font-medium`}>
                            <Icon className="h-3 w-3"/>{statusLabel}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Offres recommandées */}
            {(recommended.length > 0 || recentJobs.length > 0) && (
              <Card style={{borderColor:'#dde3f0'}}>
                <CardHeader style={{borderBottom:'1px solid #eef0f9'}}>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2" style={{color:'#1B2B7A'}}>
                      <Star className="h-5 w-5" style={{color:'#FFD100'}}/>
                      {recommended.length > 0 ? t('candidate.dashboard.recommended.title') : t('home.featured.title')}
                    </CardTitle>
                    <Button asChild variant="ghost" size="sm" style={{color:'#1B2B7A'}}>
                      <Link to="/jobs">{t('common.seeAll')} <ArrowRight className="h-4 w-4 ml-1"/></Link>
                    </Button>
                  </div>
                  {recommended.length > 0 && <CardDescription>{t('candidate.dashboard.recommended.basedOn')} : {user?.skills?.slice(0,3).join(', ')}</CardDescription>}
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {(recommended.length > 0 ? recommended : recentJobs).map(job => (
                      <div key={job._id} className="flex items-center justify-between p-3 rounded-lg border transition-colors" style={{borderColor:'#eef0f9'}} onMouseEnter={e=>e.currentTarget.style.backgroundColor='#f4f6fb'} onMouseLeave={e=>e.currentTarget.style.backgroundColor=''}>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm truncate" style={{color:'#1B2B7A'}}>{job.title}</p>
                          <div className="flex items-center gap-3 text-xs text-gray-500 mt-0.5">
                            <span className="flex items-center gap-1"><Briefcase className="h-3 w-3"/>{job.company}</span>
                            <span className="flex items-center gap-1"><MapPin className="h-3 w-3"/>{job.location}</span>
                            <span className="text-xs px-2 py-0.5 rounded border" style={{borderColor:'#dde3f0',color:'#6b7280'}}>{job.type}</span>
                          </div>
                        </div>
                        <Button asChild size="sm" className="ml-3 flex-shrink-0" style={{backgroundColor:'#1B2B7A',color:'#fff'}}>
                          <Link to={`/jobs/${job._id}`}><Eye className="h-3.5 w-3.5 mr-1"/>{t('common.view')}</Link>
                        </Button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CandidateDashboard;
