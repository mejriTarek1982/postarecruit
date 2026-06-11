import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Mail, ArrowLeft, CheckCircle, Loader2 } from 'lucide-react';
import { authService } from '../../services/api';
import { useTranslation } from 'react-i18next';

const ForgotPasswordPage = () => {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [devUrl, setDevUrl] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) { setError('Veuillez saisir votre email.'); return; }
    setLoading(true);
    setError('');
    try {
      const response = await authService.forgotPassword(email.trim());
      if (response.success) {
        setSuccess(true);
        if (response.devResetUrl) setDevUrl(response.devResetUrl);
      } else {
        setError(response.message || 'Erreur lors de la demande.');
      }
    } catch (err) {
      setError(err.message || 'Erreur serveur.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <img src="/logo-poste.svg" alt="La Poste Tunisienne" className="h-16 mx-auto mb-4" onError={(e) => e.target.style.display = 'none'} />
          <h1 className="text-2xl font-bold text-gray-900">Portail Recrutement</h1>
          <p className="text-gray-600 text-sm">La Poste Tunisienne</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5 text-yellow-500" />
              {t('auth.forgot.title')}
            </CardTitle>
            <CardDescription>
              {t('auth.forgot.subtitle')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {success ? (
              <div className="text-center py-4">
                <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
                <p className="text-gray-700 mb-2 font-medium">{t('auth.forgot.successTitle')}</p>
                <p className="text-sm text-gray-500 mb-4">{t('auth.forgot.successMsg')}</p>
                {devUrl && (
                  <Alert className="mb-4 text-left">
                    <AlertDescription className="text-xs break-all">
                      <strong>[Mode développement]</strong> Lien de reset :{' '}
                      <Link to={devUrl.replace(window.location.origin, '')} className="text-blue-600 underline break-all">
                        {devUrl}
                      </Link>
                    </AlertDescription>
                  </Alert>
                )}
                <Button asChild variant="outline" className="w-full">
                  <Link to="/login"><ArrowLeft className="h-4 w-4 mr-2" />{t('auth.forgot.backToLogin')}</Link>
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <Alert variant="destructive">
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}
                <div>
                  <Label htmlFor="email">{t('auth.forgot.email')}</Label>
                  <Input
                    id="email" type="email" placeholder="votre@email.com"
                    value={email} onChange={(e) => setEmail(e.target.value)}
                    className="mt-1" required
                  />
                </div>
                <Button type="submit" className="w-full bg-yellow-500 hover:bg-yellow-600 text-white" disabled={loading}>
                  {loading ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />{t('common.loading')}</> : t('auth.forgot.submit')}
                </Button>
                <Button asChild variant="ghost" className="w-full">
                  <Link to="/login"><ArrowLeft className="h-4 w-4 mr-2" />{t('auth.forgot.backToLogin')}</Link>
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
