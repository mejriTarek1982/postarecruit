import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/AuthContext';
import {
  Users, Briefcase, FileText, TrendingUp,
  Activity, ArrowUpRight, ArrowDownRight,
  Shield, CheckCircle, Clock, AlertTriangle,
  Calendar, MoreVertical, Loader2, UserPlus
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  AreaChart, Area, PieChart, Pie, Cell, Legend
} from 'recharts';
import { useNavigate } from 'react-router-dom';
import adminService from '../../services/adminService';
import { toast } from 'sonner';

const AdminDashboard = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    overview: {
      totalUsers: 0,
      totalJobs: 0,
      totalApplications: 0,
      activeUsers: 0,
      newUsersThisWeek: 0,
      newJobsThisWeek: 0,
      newApplicationsThisWeek: 0,
      activeJobs: 0
    },
    users: {
      candidates: 0,
      recruiters: 0,
      admins: 0
    },
    jobs: {
      active: 0,
      draft: 0,
      closed: 0
    },
    applications: {
      pending: 0,
      accepted: 0,
      rejected: 0
    },
    insights: {
      topCompanies: [],
      topSkills: []
    },
    trends: {
      users: [],
      jobs: [],
      applications: []
    }
  });

  const [systemStats, setSystemStats] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [dashboardRes, systemRes] = await Promise.all([
          adminService.getDashboard(),
          adminService.getStats()
        ]);

        if (dashboardRes.success) {
          setStats(dashboardRes.dashboard);
        } else {
          toast.error(dashboardRes.message || 'Erreur lors du chargement du tableau de bord');
        }

        if (systemRes.success) {
          setSystemStats(systemRes.systemStats ?? systemRes.data ?? null);
        }
      } catch (error) {
        console.error('Erreur dashboard:', error);
        toast.error("Erreur lors du chargement du tableau de bord");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Format data for charts
  const monthlyData = stats.trends.users.map((item, index) => {
    const monthNames = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'];
    return {
      name: `${monthNames[item._id.month - 1]}`,
      users: item.users,
      jobs: stats.trends.jobs.find(j => j._id.month === item._id.month)?.jobs || 0,
      applications: stats.trends.applications.find(a => a._id.month === item._id.month)?.applications || 0
    };
  });

  const StatCard = ({ title, value, subtext, icon: Icon, trend, color, onClick }) => (
    <div
      className={`bg-white p-6 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow cursor-pointer`}
      onClick={onClick}
    >
      <div className="flex justify-between items-start mb-4">
        <div className={`p-3 rounded-lg ${color}`}>
          <Icon className="w-6 h-6 text-white" />
        </div>
        {trend && (
          <div className={`flex items-center text-sm ${trend >= 0 ? 'text-green-600' : 'text-red-600'}`}>
            {trend >= 0 ? <ArrowUpRight className="w-4 h-4 mr-1" /> : <ArrowDownRight className="w-4 h-4 mr-1" />}
            {Math.abs(trend)}%
          </div>
        )}
      </div>
      <h3 className="text-gray-500 text-sm font-medium mb-1">{title}</h3>
      <div className="flex items-baseline gap-2">
        <h2 className="text-2xl font-bold text-gray-900">{value}</h2>
        {subtext && <span className="text-xs text-gray-400">{subtext}</span>}
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-12 h-12 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('admin.dashboard.title')}</h1>
          <p className="text-gray-500">Vue d'ensemble de l'activité de la plateforme</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1 bg-green-50 text-green-700 rounded-full text-sm font-medium border border-green-100">
            <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
            Système opérationnel
          </div>
          <p className="text-sm text-gray-500">
            Dernière màj: {new Date().toLocaleTimeString()}
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Utilisateurs Totaux"
          value={stats.overview?.totalUsers ?? 0}
          subtext={`+${stats.overview?.newUsersThisWeek ?? 0} cette semaine`}
          icon={Users}
          trend={12} // Calculated trend could be added if backend provides prev period
          color="bg-blue-500"
          onClick={() => navigate('/admin/users')}
        />
        <StatCard
          title="Offres Actives"
          value={stats.jobs?.active ?? stats.overview?.activeJobs ?? 0}
          subtext={`+${stats.overview?.newJobsThisWeek ?? 0} cette semaine`}
          icon={Briefcase}
          trend={8}
          color="bg-purple-500"
          onClick={() => navigate('/admin/jobs')}
        />
        <StatCard
          title="Candidatures"
          value={stats.overview?.totalApplications ?? 0}
          subtext={`+${stats.overview?.newApplicationsThisWeek ?? 0} cette semaine`}
          icon={FileText}
          trend={24}
          color="bg-pink-500"
          onClick={() => navigate('/admin/stats')}
        />
        <StatCard
          title="Taux de Conversion"
          value={`${
            (stats.overview?.totalApplications ?? 0) > 0
              ? (((stats.applications?.accepted ?? 0) / stats.overview.totalApplications) * 100).toFixed(1)
              : 0
          }%`}
          subtext="Candidatures acceptées"
          icon={TrendingUp}
          trend={-2}
          color="bg-green-500"
          onClick={() => navigate('/admin/stats')}
        />
      </div>

      {/* Activity Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Chart */}
        <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-bold text-gray-900">Activité de la Plateforme</h3>
            <select className="text-sm border-gray-200 rounded-lg focus:ring-blue-500">
              <option>Derniers 6 mois</option>
              <option>Cette année</option>
            </select>
          </div>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyData}>
                <defs>
                  <linearGradient id="colorUsers" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.1} />
                    <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorApps" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#EC4899" stopOpacity={0.1} />
                    <stop offset="95%" stopColor="#EC4899" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#9CA3AF' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#9CA3AF' }} />
                <Tooltip
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="users"
                  name="Nouveaux Utilisateurs"
                  stroke="#3B82F6"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorUsers)"
                />
                <Area
                  type="monotone"
                  dataKey="applications"
                  name="Candidatures"
                  stroke="#EC4899"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorApps)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* User Distribution */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h3 className="text-lg font-bold text-gray-900 mb-6">Répartition Utilisateurs</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={[
                    { name: 'Candidats', value: stats.users.candidates },
                    { name: 'Recruteurs', value: stats.users.recruiters },
                    { name: 'Admins', value: stats.users.admins }
                  ]}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  <Cell fill="#10B981" />
                  <Cell fill="#3B82F6" />
                  <Cell fill="#8B5CF6" />
                </Pie>
                <Tooltip />
                <Legend verticalAlign="bottom" height={36} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 space-y-3">
            <div className="flex justify-between items-center text-sm">
              <span className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-green-500"></span>
                Candidats
              </span>
              <span className="font-semibold">{stats.users.candidates}</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-blue-500"></span>
                Recruteurs
              </span>
              <span className="font-semibold">{stats.users.recruiters}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions & Recent Activity (Placeholder as real backend activity log endpoint is separate usually) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Actions Rapides</h3>
          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={() => navigate('/admin/users')}
              className="p-4 border border-gray-100 rounded-xl hover:bg-gray-50 flex flex-col items-center gap-2 transition-colors"
            >
              <div className="p-3 bg-blue-100 text-blue-600 rounded-full">
                <UserPlus className="w-5 h-5" />
              </div>
              <span className="text-sm font-medium text-gray-700">Ajouter Utilisateur</span>
            </button>
            <button
              onClick={() => navigate('/admin/jobs')}
              className="p-4 border border-gray-100 rounded-xl hover:bg-gray-50 flex flex-col items-center gap-2 transition-colors"
            >
              <div className="p-3 bg-purple-100 text-purple-600 rounded-full">
                <Shield className="w-5 h-5" />
              </div>
              <span className="text-sm font-medium text-gray-700">Modérer Offres</span>
            </button>
            <button
              className="p-4 border border-gray-100 rounded-xl hover:bg-gray-50 flex flex-col items-center gap-2 transition-colors"
            >
              <div className="p-3 bg-orange-100 text-orange-600 rounded-full">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <span className="text-sm font-medium text-gray-700">Signalements</span>
            </button>
            <button
              className="p-4 border border-gray-100 rounded-xl hover:bg-gray-50 flex flex-col items-center gap-2 transition-colors"
            >
              <div className="p-3 bg-green-100 text-green-600 rounded-full">
                <FileText className="w-5 h-5" />
              </div>
              <span className="text-sm font-medium text-gray-700">Rapports</span>
            </button>
          </div>
        </div>

        {/* Top Companies (from Insights) */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Top Entreprises</h3>
          <div className="space-y-4">
            {stats.insights.topCompanies.length > 0 ? (
              stats.insights.topCompanies.map((company, i) => (
                <div key={i} className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center font-bold text-gray-600">
                      {company._id.substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h4 className="font-medium text-gray-900">{company._id}</h4>
                      <p className="text-xs text-gray-500">{company.jobCount} offres actives</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="px-2 py-1 bg-green-100 text-green-700 text-xs font-medium rounded-full">
                      Top {i + 1}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-gray-500 text-center py-4">{t('common.noData')}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
