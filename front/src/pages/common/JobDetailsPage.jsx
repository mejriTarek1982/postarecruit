import React, { useState, useEffect } from 'react';

const BLUE = '#1B2B7A';
const YELLOW = '#FFD100';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
    ArrowLeft,
    MapPin,
    Calendar,
    Building,
    Euro,
    Clock,
    Briefcase,
    Globe,
    Users,
    CheckCircle,
    AlertCircle
} from 'lucide-react';
import { jobService } from '../../services/api';

const JobDetailsPage = () => {
    const { t } = useTranslation();
    const { id } = useParams();
    const navigate = useNavigate();
    const { user, isCandidate } = useAuth();

    const [job, setJob] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        loadJobDetails();
    }, [id]);

    const loadJobDetails = async () => {
        try {
            setLoading(true);
            setError('');

            const response = await jobService.getJobById(id);

            if (response.success) {
                setJob(response.data);
            } else {
                setError(response.message || 'Offre d\'emploi non trouvée');
            }
        } catch (error) {
            setError('Erreur lors du chargement de l\'offre');
            console.error('Erreur:', error);
        } finally {
            setLoading(false);
        }
    };

    const formatSalary = (salary) => {
        if (!salary) return null;
        if (typeof salary === 'string') return salary;
        if (!salary.min && !salary.max) return null;

        const formatAmount = (amount) => {
            return new Intl.NumberFormat('fr-FR').format(amount);
        };

        if (salary.min && salary.max) {
            return `${formatAmount(salary.min)} - ${formatAmount(salary.max)} ${salary.currency || '€'}`;
        } else if (salary.min) {
            return `À partir de ${formatAmount(salary.min)} ${salary.currency || '€'}`;
        } else {
            return `Jusqu'à ${formatAmount(salary.max)} ${salary.currency || '€'}`;
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                    <p className="text-gray-600">{t('common.loading')}</p>
                </div>
            </div>
        );
    }

    if (error || !job) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <Card className="max-w-md">
                    <CardContent className="text-center p-6">
                        <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
                        <h2 className="text-lg font-semibold mb-2">Erreur</h2>
                        <p className="text-gray-600 mb-4">{error || 'Offre introuvable'}</p>
                        <Button onClick={() => navigate('/jobs')}>
                            {t('common.back')}
                        </Button>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 py-8">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <Button
                    variant="ghost"
                    onClick={() => navigate('/jobs')}
                    className="mb-6"
                >
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    {t('common.back')}
                </Button>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Contenu principal */}
                    <div className="lg:col-span-2 space-y-6">
                        {/* En-tête de l'offre */}
                        <Card>
                            <CardContent className="p-6">
                                <div className="flex justify-between items-start">
                                    <div>
                                        <h1 className="text-2xl font-bold text-gray-900 mb-2">{job.title}</h1>
                                        <div className="flex items-center text-gray-600 mb-4">
                                            <Building className="h-5 w-5 mr-2" />
                                            <span className="font-medium mr-4">{job.company}</span>
                                            <MapPin className="h-5 w-5 mr-2" />
                                            <span>{job.location}</span>
                                        </div>
                                        <div className="flex flex-wrap gap-2">
                                            <Badge variant="secondary">{job.type}</Badge>
                                            {job.remote && <Badge variant="outline">Télétravail possible</Badge>}
                                        </div>
                                    </div>
                                    {/* Bouton Postuler pour Desktop */}
                                    <div className="hidden md:block">
                                        {isCandidate() ? (
                                            <Button size="lg" onClick={() => navigate(`/jobs/${job.id}/apply`)}>
                                                {t('jobs.details.applyNow')}
                                            </Button>
                                        ) : !user ? (
                                            <Button size="lg" asChild>
                                                <Link to="/login">{t('jobs.details.applyNow')}</Link>
                                            </Button>
                                        ) : null}
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Description */}
                        <Card>
                            <CardHeader>
                                <CardTitle>Description du poste</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="prose max-w-none text-gray-700 whitespace-pre-line">
                                    {job.description}
                                </div>
                            </CardContent>
                        </Card>

                        {/* Prérequis */}
                        {job.requirements && (
                            <Card>
                                <CardHeader>
                                    <CardTitle>Exigences et qualifications</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="prose max-w-none text-gray-700 whitespace-pre-line">
                                        {Array.isArray(job.requirements)
                                            ? job.requirements.join('\n')
                                            : job.requirements}
                                    </div>
                                </CardContent>
                            </Card>
                        )}
                    </div>

                    {/* Sidebar */}
                    <div className="lg:col-span-1 space-y-6">
                        {/* Résumé */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg">Détails de l'offre</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {job.salary && (
                                    <div className="flex items-start">
                                        <Euro className="h-5 w-5 text-gray-400 mr-3 mt-0.5" />
                                        <div>
                                            <p className="text-sm font-medium text-gray-500">Salaire</p>
                                            <p className="text-gray-900 font-medium">{formatSalary(job.salary)}</p>
                                        </div>
                                    </div>
                                )}

                                <div className="flex items-start">
                                    <Clock className="h-5 w-5 text-gray-400 mr-3 mt-0.5" />
                                    <div>
                                        <p className="text-sm font-medium text-gray-500">Date de publication</p>
                                        <p className="text-gray-900">
                                            {new Date(job.createdAt).toLocaleDateString('fr-FR')}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-start">
                                    <Briefcase className="h-5 w-5 text-gray-400 mr-3 mt-0.5" />
                                    <div>
                                        <p className="text-sm font-medium text-gray-500">Type de contrat</p>
                                        <p className="text-gray-900">{job.type}</p>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Card Entreprise (Simplifiée si pas de détails entreprise) */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg">À propos de l'entreprise</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex items-center mb-2">
                                    <div className="h-10 w-10 bg-gray-200 rounded-full flex items-center justify-center text-gray-500 font-bold text-xl mr-3">
                                        {job.company.charAt(0).toUpperCase()}
                                    </div>
                                    <h3 className="font-bold text-gray-900">{job.company}</h3>
                                </div>
                                {/* Placeholder pour site web ou taille si dispo dans le futur */}
                            </CardContent>
                        </Card>

                        {/* Bouton Postuler Mobile */}
                        <div className="md:hidden">
                            {isCandidate() ? (
                                <Button size="lg" className="w-full" onClick={() => navigate(`/jobs/${job.id}/apply`)}>
                                    {t('jobs.details.applyNow')}
                                </Button>
                            ) : !user ? (
                                <Button size="lg" className="w-full" asChild>
                                    <Link to="/login">{t('jobs.details.applyNow')}</Link>
                                </Button>
                            ) : null}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

// Loader2 spinner on loading state
export default JobDetailsPage;
