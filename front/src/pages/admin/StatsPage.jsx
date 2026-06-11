import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, AreaChart, Area
} from 'recharts';
import {
  Users, Briefcase, TrendingUp, TrendingDown, Eye, UserCheck,
  Building, MapPin, Calendar, Download, RefreshCw, Activity,
  Target, Award, Clock, Loader2
} from 'lucide-react';
import adminService from '../../services/adminService';
import { toast } from 'sonner';

const StatsPage = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('30d');
  const [stats, setStats] = useState(null);

  // Default mock fallback for missing data (Geo, Funnel) to keep UI robust
  const fallbackGeographicData = [
    { city: 'Paris', jobs: 89, applications: 567 },
    { city: 'Lyon', jobs: 45, applications: 234 },
    { city: 'Marseille', jobs: 34, applications: 189 },
    { city: 'Toulouse', jobs: 28, applications: 156 },
    { city: 'Bordeaux', jobs: 23, applications: 134 }
  ];

  const fallbackFunnel = [
    { stage: 'Visiteurs', count: 1500, percentage: 100 },
    { stage: 'Inscriptions', count: 0, percentage: 0 }, // Will update with real active users
    { stage: 'Candidatures', count: 0, percentage: 0 }, // Will update with real apps
    { stage: 'Entretiens', count: 45, percentage: 3.0 }, // Simulated
    { stage: 'Embauches', count: 12, percentage: 0.8 }   // Simulated
  ];

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoading(true);
        const response = await adminService.getDashboard();

        if (response.success) {
          setStats(response.dashboard);
        } else {
          toast.error(response.message);
        }
      } catch (error) {
        console.error('Erreur stats:', error);
        toast.error("Erreur lors du chargement des statistiques");
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [timeRange]);

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8'];

  const exportStats = () => {
    if (!stats) return;
    const report = {
      generatedAt: new Date().toISOString(),
      timeRange,
      overview: stats.overview,
      trends: stats.trends
    };

    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stats-report-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Prepare Chart Data
  const getTrendsData = () => {
    if (!stats || !stats.trends || !stats.trends.users) return [];

    // Merge trends arrays. Assuming they are sorted by year/month. 
    // This is a simplification. A robust merge would map by YYYY-MM key.
    const monthNames = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'];

    // Use users array as base
    return stats.trends.users.map((u, i) => {
      const jobsItem = stats.trends.jobs.find(j => j._id.year === u._id.year && j._id.month === u._id.month);
      const appsItem = stats.trends.applications.find(a => a._id.year === u._id.year && a._id.month === u._id.month);

      return {
        date: `${monthNames[u._id.month - 1]} ${u._id.year}`,
        users: u.users,
        jobs: jobsItem ? jobsItem.jobs : 0,
        applications: appsItem ? appsItem.applications : 0
      };
    });
  };

  const trendsData = getTrendsData();

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-blue-600" />
          <p className="text-gray-600">Chargement des statistiques...</p>
        </div>
      </div>
    );
  }

  // If failed to load stats, show error or empty state (handled by toast/loader usually)
  if (!stats) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* En-tête */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                {t('admin.stats.title')}
              </h1>
              <p className="text-gray-600">
                {t('admin.stats.subtitle')}
              </p>
            </div>
            <div className="flex items-center gap-4">
              <Select value={timeRange} onValueChange={setTimeRange}>
                <SelectTrigger className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7d">7 derniers jours</SelectItem>
                  <SelectItem value="30d">30 derniers jours</SelectItem>
                  <SelectItem value="90d">90 derniers jours</SelectItem>
                  <SelectItem value="1y">1 an</SelectItem>
                </SelectContent>
              </Select>
              <Button onClick={exportStats} variant="outline">
                <Download className="h-4 w-4 mr-2" />
                {t('common.export')}
              </Button>
            </div>
          </div>
        </div>

        {/* Métriques principales */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <Users className="h-8 w-8 text-blue-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Utilisateurs totaux</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.users.total}</p>
                  <div className="flex items-center mt-1">
                    <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
                    <span className="text-sm text-green-500">+{stats.overview.newUsersThisWeek} cette sem.</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <Briefcase className="h-8 w-8 text-green-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Offres d'emploi</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.jobs.total}</p>
                  <div className="flex items-center mt-1">
                    <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
                    <span className="text-sm text-green-500">+{stats.overview.newJobsThisWeek} cette sem.</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <UserCheck className="h-8 w-8 text-purple-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Candidatures</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.applications.total}</p>
                  <div className="flex items-center mt-1">
                    <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
                    <span className="text-sm text-green-500">+{stats.overview.newApplicationsThisWeek} cette sem.</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <Building className="h-8 w-8 text-orange-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Recruteurs</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.users.recruiters}</p>
                  <div className="flex items-center mt-1">
                    <span className="text-sm text-blue-500">Actifs: {stats.users.active}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="overview">{t('admin.stats.overview')}</TabsTrigger>
            <TabsTrigger value="users">{t('admin.stats.users')}</TabsTrigger>
            <TabsTrigger value="jobs">{t('admin.stats.jobs')}</TabsTrigger>
            <TabsTrigger value="applications">{t('admin.stats.applications')}</TabsTrigger>
            <TabsTrigger value="geography">{t('admin.stats.geography')}</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            {/* Évolution temporelle */}
            <Card>
              <CardHeader>
                <CardTitle>Évolution des métriques clés</CardTitle>
                <CardDescription>
                  Tendances des utilisateurs, emplois et candidatures au fil du temps
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <LineChart data={trendsData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="users" stroke="#8884d8" name="Utilisateurs" />
                    <Line type="monotone" dataKey="jobs" stroke="#82ca9d" name="Emplois" />
                    <Line type="monotone" dataKey="applications" stroke="#ffc658" name="Candidatures" />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Funnel de conversion (Mocked partly) */}
            <Card>
              <CardHeader>
                <CardTitle>Funnel de conversion (Estimé)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {[
                    { stage: 'Visiteurs', count: Math.round(stats.users.total * 5), percentage: 100 },
                    { stage: 'Inscriptions', count: stats.users.total, percentage: 20 },
                    { stage: 'Candidatures', count: stats.applications.total, percentage: stats.users.total > 0 ? (stats.applications.total / stats.users.total * 10).toFixed(1) : '0.0' },
                    { stage: 'Embauches', count: stats.applications.accepted || 0, percentage: stats.applications.total > 0 ? ((stats.applications.accepted || 0) / stats.applications.total * 100).toFixed(1) : '0.0' }
                  ].map((stage, index) => (
                    <div key={stage.stage} className="flex items-center gap-4">
                      <div className="w-32 text-sm font-medium">{stage.stage}</div>
                      <div className="flex-1">
                        <Progress
                          value={Math.min(100, parseFloat(stage.percentage))}
                          className="h-6"
                        />
                      </div>
                      <div className="w-20 text-right">
                        <span className="text-lg font-bold">{stage.count.toLocaleString()}</span>
                        <div className="text-xs text-gray-500">{stage.percentage}%</div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="users" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Répartition des utilisateurs */}
              <Card>
                <CardHeader>
                  <CardTitle>Répartition des utilisateurs</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={[
                          { name: 'Candidats', value: stats.users.candidates, color: '#0088FE' },
                          { name: 'Recruteurs', value: stats.users.recruiters, color: '#00C49F' },
                          { name: 'Admins', value: stats.users.admins, color: '#FFBB28' }
                        ]}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {[
                          { name: 'Candidats', value: stats.users.candidates, color: '#0088FE' },
                          { name: 'Recruteurs', value: stats.users.recruiters, color: '#00C49F' },
                          { name: 'Admins', value: stats.users.admins, color: '#FFBB28' }
                        ].map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Statistiques utilisateurs */}
              <Card>
                <CardHeader>
                  <CardTitle>Activité des utilisateurs</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
                    <div className="flex items-center">
                      <Users className="h-5 w-5 text-blue-600 mr-2" />
                      <span className="font-medium">Nouveaux ce mois</span>
                    </div>
                    {/* Approximation using weekly data * 4 or similar, or just showing weekly */}
                    <Badge variant="secondary">{stats.overview.newUsersThisWeek} (cette semaine)</Badge>
                  </div>
                  <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg">
                    <div className="flex items-center">
                      <Activity className="h-5 w-5 text-green-600 mr-2" />
                      <span className="font-medium">Utilisateurs actifs</span>
                    </div>
                    <Badge variant="secondary">{stats.users.active}</Badge>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="jobs" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Statut des emplois */}
              <Card>
                <CardHeader>
                  <CardTitle>Statut des offres d'emploi</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart
                      data={[
                        { name: 'Actives', count: stats.jobs.active },
                        { name: 'Brouillon', count: stats.jobs.draft },
                        { name: 'Clôturées', count: stats.jobs.closed }
                      ]}
                    >
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="count" fill="#8884d8" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Top Compétences (Replacing Categories) */}
              <Card>
                <CardHeader>
                  <CardTitle>Top Compétences Demandées</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {stats.insights?.topSkills?.map((skill, index) => (
                      <div key={skill._id} className="flex items-center justify-between">
                        <div className="flex items-center">
                          <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center mr-3">
                            <span className="text-sm font-bold text-blue-600">{index + 1}</span>
                          </div>
                          <span className="font-medium">{skill._id}</span>
                        </div>
                        <Badge variant="outline">{skill.count} offres</Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="applications" className="space-y-6">
            {/* Statut des candidatures */}
            <Card>
              <CardHeader>
                <CardTitle>Statut des candidatures</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={[
                        { name: 'En attente', value: stats.applications.pending, color: '#FFBB28' },
                        { name: 'Acceptées', value: stats.applications.accepted, color: '#00C49F' },
                        { name: 'Rejetées', value: stats.applications.rejected, color: '#FF8042' }
                      ]}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {[
                        { name: 'En attente', value: stats.applications.pending, color: '#FFBB28' },
                        { name: 'Acceptées', value: stats.applications.accepted, color: '#00C49F' },
                        { name: 'Rejetées', value: stats.applications.rejected, color: '#FF8042' }
                      ].map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="geography" className="space-y-6">
            {/* Répartition géographique (Simulated) */}
            <Card>
              <CardHeader>
                <CardTitle>Répartition géographique des emplois (Données simulées)</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={fallbackGeographicData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="city" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="jobs" fill="#8884d8" name="Offres d'emploi" />
                    <Bar dataKey="applications" fill="#82ca9d" name="Candidatures" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default StatsPage;
