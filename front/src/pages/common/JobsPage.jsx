import React, { useState, useEffect } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Search,
  Loader2,
  MapPin,
  Clock,
  Briefcase,
  Eye,
  Plus,
  Building,
  Banknote
} from 'lucide-react';
import { jobService } from '../../services/api';
import SearchFilters from '../../components/SearchFilters';

const TYPES = ['Titulaire','Contractuel','CDD','Stage PFE','Stage Professionnel','Temps partiel'];

const JobsPage = () => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, isCandidate } = useAuth();
  const navigate = useNavigate();

  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({});
  const [error, setError] = useState(null);

  const [filters, setFilters] = useState({
    query: searchParams.get('search') || '',
    location: searchParams.get('location') || '',
    contractType: searchParams.get('type') || '',
    workMode: '',
    experience: '',
    education: '',
    salaryMin: '',
    salaryMax: '',
    skills: [],
    company: '',
    isRemote: false,
    isUrgent: false,
    postedWithin: ''
  });

  useEffect(() => {
    fetchJobs(filters);
  }, []);

  const fetchJobs = async (currentFilters = filters) => {
    try {
      setLoading(true);
      setError(null);

      const params = {};
      if (currentFilters.query)        params.q = currentFilters.query;
      if (currentFilters.location)     params.location = currentFilters.location;
      if (currentFilters.contractType) params.type = currentFilters.contractType;
      if (currentFilters.experience)   params.experience = currentFilters.experience;
      if (currentFilters.company)      params.company = currentFilters.company;
      if (currentFilters.salaryMin)    params.salaryMin = currentFilters.salaryMin;
      if (currentFilters.salaryMax)    params.salaryMax = currentFilters.salaryMax;
      if (currentFilters.skills && currentFilters.skills.length > 0)
        params.skills = currentFilters.skills.join(',');

      const response = await jobService.getJobs(params);

      if (response.success) {
        setJobs(response.data || []);
      } else {
        setError("Impossible de charger les offres.");
      }
    } catch (err) {
      console.error("Erreur chargement offres:", err);
      setError("Erreur de connexion au serveur.");
    } finally {
      setLoading(false);
    }
  };

  const handleFiltersChange = (newFilters) => {
    setFilters(newFilters);
  };

  const handleSearch = (searchFilters) => {
    const params = new URLSearchParams();
    if (searchFilters.query) params.set('search', searchFilters.query);
    if (searchFilters.location) params.set('location', searchFilters.location);
    setSearchParams(params);
    setFilters(searchFilters);
    fetchJobs(searchFilters);
  };

  const formatSalary = (salary) => {
    if (!salary) return 'Non spécifié';
    if (typeof salary === 'string') return salary;
    if (salary.min && salary.max) return `${salary.min}–${salary.max} TND`;
    if (salary.min) return `À partir de ${salary.min} TND`;
    return 'Non spécifié';
  };

  const typeColor = (type) => {
    const colors = {
      'Titulaire': 'bg-green-100 text-green-800',
      'Contractuel': 'bg-blue-100 text-blue-800',
      'CDD': 'bg-orange-100 text-orange-800',
      'Stage PFE': 'bg-purple-100 text-purple-800',
      'Stage Professionnel': 'bg-pink-100 text-pink-800',
      'Temps partiel': 'bg-gray-100 text-gray-800',
    };
    return colors[type] || 'bg-gray-100 text-gray-700';
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header banner */}
      <div className="py-8 px-4" style={{ background: 'linear-gradient(135deg, #0f1c56 0%, #1B2B7A 100%)' }}>
        <div className="max-w-7xl mx-auto">
          <h1 className="text-2xl font-extrabold text-white mb-1">{t('jobs.title')}</h1>
          <p style={{ color: '#FFD100' }} className="text-sm font-medium">La Poste Tunisienne — البريد التونسي</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Filtres */}
        <div className="mb-8">
          <SearchFilters
            filters={filters}
            onFiltersChange={handleFiltersChange}
            onSearch={handleSearch}
            loading={loading}
          />
        </div>

        {/* Résultats */}
        {loading ? (
          <div className="text-center py-16">
            <div className="animate-spin rounded-full h-12 w-12 border-4 mx-auto mb-4"
              style={{ borderColor: '#1B2B7A', borderTopColor: '#FFD100' }} />
            <p className="text-gray-600">{t('common.loading')}</p>
          </div>
        ) : error ? (
          <div className="text-center py-16">
            <div className="text-red-500 mb-4 text-lg">⚠️ {error}</div>
            <button
              onClick={() => fetchJobs(filters)}
              className="px-6 py-2 rounded-lg font-medium border-2 transition-all hover:bg-gray-50"
              style={{ borderColor: '#1B2B7A', color: '#1B2B7A' }}
            >
              {t('common.retry')}
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Compteur */}
            <div className="flex items-center justify-between mb-4">
              <p className="text-gray-600 text-sm">
                {t('jobs.found', { count: jobs.length })}
              </p>
            </div>

            {jobs.length > 0 ? jobs.map((job) => (
              <Card key={job._id} data-link-to={"\/jobs\/" + job._id} className="hover:shadow-lg transition-all duration-200 border border-gray-100 rounded-xl overflow-hidden">
                <CardContent className="p-6">
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    <div className="flex-1">
                      {/* Titre + badges */}
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        {job.urgent && (
                          <span className="text-xs font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded-full">🔴 {t('jobs.card.urgent')}</span>
                        )}
                        {job.featured && (
                          <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ backgroundColor: '#FFD100', color: '#1B2B7A' }}>⭐ En vedette</span>
                        )}
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${typeColor(job.type)}`}>
                          {job.type}
                        </span>
                      </div>

                      <h3 className="text-lg font-bold mb-1" style={{ color: '#1B2B7A' }}>
                        {job.title}
                      </h3>

                      <p className="text-gray-600 text-sm flex items-center mb-3">
                        <Building className="h-4 w-4 mr-1.5 flex-shrink-0" />
                        {job.company}
                      </p>

                      <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500 mb-3">
                        <span className="flex items-center">
                          <MapPin className="h-4 w-4 mr-1 flex-shrink-0" style={{ color: '#1B2B7A' }} />
                          {job.location}
                        </span>
                        {job.salary && (
                          <span className="flex items-center font-medium" style={{ color: '#1B2B7A' }}>
                            <Banknote className="h-4 w-4 mr-1 flex-shrink-0" />
                            {formatSalary(job.salary)}
                          </span>
                        )}
                        <span className="flex items-center">
                          <Clock className="h-4 w-4 mr-1 flex-shrink-0" />
                          {new Date(job.createdAt || Date.now()).toLocaleDateString('fr-TN')}
                        </span>
                        {job.experience && (
                          <span className="flex items-center">
                            <Briefcase className="h-4 w-4 mr-1 flex-shrink-0" />
                            {job.experience}
                          </span>
                        )}
                      </div>

                      <p className="text-gray-700 text-sm line-clamp-2 mb-3">
                        {job.description}
                      </p>

                      {job.requirements && (
                        <div className="flex flex-wrap gap-1.5">
                          {(Array.isArray(job.requirements)
                            ? job.requirements
                            : job.requirements.split('\n')
                          ).slice(0, 4).filter(r => r.trim()).map((req, i) => (
                            <span key={i} className="text-xs px-2 py-0.5 rounded-full border"
                              style={{ borderColor: '#1B2B7A', color: '#1B2B7A' }}>
                              {req.trim()}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex flex-row lg:flex-col gap-2 lg:min-w-[130px]">
                      {isCandidate() ? (
                        <>
                          <button
                            onClick={() => navigate(`/jobs/${job._id}/apply`)}
                            className="flex-1 lg:flex-none h-10 px-4 rounded-lg text-sm font-bold flex items-center justify-center gap-1 transition-all hover:opacity-90"
                            style={{ backgroundColor: '#1B2B7A', color: '#fff' }}
                          >
                            <Plus className="h-4 w-4" /> {t('jobs.card.apply')}
                          </button>
                          <button
                            onClick={() => navigate(`/jobs/${job._id}`)} /* Link: to={`/jobs/${job._id}`} */ data-href={`/jobs/${job._id}`}
                            className="flex-1 lg:flex-none h-10 px-4 rounded-lg text-sm font-medium flex items-center justify-center gap-1 border-2 transition-all hover:bg-gray-50"
                            style={{ borderColor: '#1B2B7A', color: '#1B2B7A' }}
                          >
                            <Eye className="h-4 w-4" /> {t('jobs.card.viewDetails')}
                          </button>
                        </>
                      ) : !user ? (
                        <>
                          <Link
                            to="/login"
                            className="flex-1 lg:flex-none h-10 px-4 rounded-lg text-sm font-bold flex items-center justify-center gap-1 transition-all hover:opacity-90"
                            style={{ backgroundColor: '#1B2B7A', color: '#fff' }}
                          >
                            <Plus className="h-4 w-4" /> {t('jobs.card.apply')}
                          </Link>
                          <button
                            onClick={() => navigate(`/jobs/${job._id}`)} data-href={`/jobs/${job._id}`}
                            className="flex-1 lg:flex-none h-10 px-4 rounded-lg text-sm font-medium flex items-center justify-center gap-1 border-2 transition-all hover:bg-gray-50"
                            style={{ borderColor: '#1B2B7A', color: '#1B2B7A' }}
                          >
                            <Eye className="h-4 w-4" /> {t('jobs.card.viewDetails')}
                          </button>
                        </>
                      ) : (
                        <button
                          onClick={() => navigate(`/jobs/${job._id}`)} data-href={`/jobs/${job._id}`}
                          className="flex-1 lg:flex-none h-10 px-4 rounded-lg text-sm font-medium flex items-center justify-center gap-1 border-2 transition-all hover:bg-gray-50"
                          style={{ borderColor: '#1B2B7A', color: '#1B2B7A' }}
                        >
                          <Eye className="h-4 w-4" /> {t('jobs.card.viewDetails')}
                        </button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )) : (
              <Card className="rounded-xl border border-gray-100">
                <CardContent className="text-center py-16">
                  <Search className="h-14 w-14 mx-auto mb-4 opacity-20" style={{ color: '#1B2B7A' }} />
                  <h3 className="text-lg font-bold mb-2" style={{ color: '#1B2B7A' }}>{t('jobs.noResults')}</h3>
                  <p className="text-gray-500 mb-6">{t('jobs.noResultsHint')}</p>
                  <button
                    onClick={() => { setFilters({ query: '', location: '', contractType: '', workMode: '', experience: '', education: '', salaryMin: '', salaryMax: '', skills: [], company: '', isRemote: false, isUrgent: false, postedWithin: '' }); fetchJobs({}); }}
                    className="px-6 py-2.5 rounded-lg font-bold text-sm transition-all hover:opacity-90"
                    style={{ backgroundColor: '#1B2B7A', color: '#fff' }}
                  >
                    {t('common.seeAll')}
                  </button>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default JobsPage;
