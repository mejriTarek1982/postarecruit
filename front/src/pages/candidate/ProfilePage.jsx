import React, { useState, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  User, Mail, Phone, Briefcase, GraduationCap,
  Save, Upload, FileText, X, Plus, CheckCircle,
  AlertCircle, Download, Loader2, Eye
} from 'lucide-react';
import { authService, uploadService } from '../../services/api';
import { toast } from 'sonner';

const API_BASE = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

const ProfilePage = () => {
  const { t } = useTranslation();
  const { user, updateUser } = useAuth();
  const resumeRef = useRef(null);
  const pictureRef = useRef(null);

  const [formData, setFormData] = useState({
    firstName: user?.firstName || '',
    lastName:  user?.lastName  || '',
    phone:     user?.phone     || '',
    skills:    user?.skills    || [],
    experience: user?.experience || '',
    education:  user?.education  || '',
  });
  const [newSkill, setNewSkill] = useState('');
  const [saving, setSaving]     = useState(false);
  const [uploading, setUploading] = useState({ resume: false, picture: false });
  const [errors, setErrors]     = useState({});

  // ── Calcul complétude ──────────────────────────────────────────────────────
  const completion = (() => {
    const checks = [
      !!formData.firstName,
      !!formData.lastName,
      !!user?.email,
      !!formData.phone,
      formData.skills.length > 0,
      !!formData.experience,
      !!formData.education,
      !!user?.resume,
    ];
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  })();

  // ── Handlers champs ────────────────────────────────────────────────────────
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
  };

  const addSkill = () => {
    const s = newSkill.trim();
    if (s && !formData.skills.includes(s)) {
      setFormData(prev => ({ ...prev, skills: [...prev.skills, s] }));
    }
    setNewSkill('');
  };
  const removeSkill = (s) => setFormData(prev => ({ ...prev, skills: prev.skills.filter(x => x !== s) }));

  // ── Sauvegarde profil ──────────────────────────────────────────────────────
  const handleSave = async () => {
    const errs = {};
    if (!formData.firstName.trim()) errs.firstName = 'Prénom requis';
    if (!formData.lastName.trim())  errs.lastName  = 'Nom requis';
    if (Object.keys(errs).length)   { setErrors(errs); return; }
    setSaving(true);
    try {
      const response = await authService.updateProfile(formData);
      if (response.success) {
        if (typeof updateUser === 'function') updateUser(response.user);
        toast.success('Profil mis à jour avec succès');
      } else {
        toast.error(response.message || 'Erreur lors de la sauvegarde');
      }
    } catch (err) {
      toast.error(err.message || 'Erreur serveur');
    } finally {
      setSaving(false);
    }
  };

  // ── Upload CV ──────────────────────────────────────────────────────────────
  const handleResumeUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { toast.error('Fichier trop volumineux (max 5 Mo)'); return; }
    setUploading(prev => ({ ...prev, resume: true }));
    try {
      const response = await uploadService.uploadResume(file);
      if (response.success) {
        if (typeof updateUser === 'function') updateUser(response.data?.user || { ...user, resume: response.data?.resume });
        toast.success('CV uploadé avec succès');
      } else {
        toast.error(response.message || 'Erreur upload CV');
      }
    } catch (err) {
      toast.error(err.message || 'Erreur lors de l\'upload');
    } finally {
      setUploading(prev => ({ ...prev, resume: false }));
      e.target.value = '';
    }
  };

  // ── Upload photo ───────────────────────────────────────────────────────────
  const handlePictureUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { toast.error('Image trop volumineuse (max 2 Mo)'); return; }
    setUploading(prev => ({ ...prev, picture: true }));
    try {
      const response = await uploadService.uploadProfilePicture(file);
      if (response.success) {
        if (typeof updateUser === 'function') updateUser(response.data?.user || { ...user, profilePicture: response.data?.profilePicture });
        toast.success('Photo mise à jour');
      } else {
        toast.error(response.message || 'Erreur upload photo');
      }
    } catch (err) {
      toast.error(err.message || 'Erreur lors de l\'upload');
    } finally {
      setUploading(prev => ({ ...prev, picture: false }));
      e.target.value = '';
    }
  };

  const resumeUrl = user?.resume ? (user.resume.startsWith('http') ? user.resume : `${API_BASE}/${user.resume.replace(/^\//, '')}`) : null;
  const pictureUrl = user?.profilePicture ? (user.profilePicture.startsWith('http') ? user.profilePicture : `${API_BASE}/${user.profilePicture.replace(/^\//, '')}`) : null;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 py-8">

        {/* Header */}
        <div className="mb-8 flex items-start justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{t('candidate.profile.title')}</h1>
            <p className="text-gray-600 mt-1">Complétez votre profil pour augmenter vos chances</p>
          </div>
          <Button onClick={handleSave} disabled={saving} className="bg-yellow-500 hover:bg-yellow-600 text-white">
            {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin"/> : <Save className="h-4 w-4 mr-2"/>}
            {t('common.save')}
          </Button>
        </div>

        {/* Completion */}
        <Card className="mb-6">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-700">Complétude du profil</span>
              <span className="text-sm font-bold text-yellow-600">{completion}%</span>
            </div>
            <Progress value={completion} className="h-2"/>
            {completion < 100 && (
              <p className="text-xs text-gray-500 mt-2">
                {!user?.resume && '• Ajoutez votre CV '}
                {formData.skills.length === 0 && '• Ajoutez vos compétences '}
                {!formData.phone && '• Ajoutez votre téléphone '}
              </p>
            )}
          </CardContent>
        </Card>

        <Tabs defaultValue="info">
          <TabsList className="mb-6">
            <TabsTrigger value="info"><User className="h-4 w-4 mr-2"/>Informations</TabsTrigger>
            <TabsTrigger value="skills"><Briefcase className="h-4 w-4 mr-2"/>Compétences</TabsTrigger>
            <TabsTrigger value="documents"><FileText className="h-4 w-4 mr-2"/>CV & Photo</TabsTrigger>
          </TabsList>

          {/* ── Onglet Informations ── */}
          <TabsContent value="info">
            <Card>
              <CardHeader><CardTitle>Informations personnelles</CardTitle></CardHeader>
              <CardContent className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="firstName">Prénom *</Label>
                    <Input id="firstName" name="firstName" className="mt-1" value={formData.firstName} onChange={handleChange}/>
                    {errors.firstName && <p className="text-red-500 text-xs mt-1">{errors.firstName}</p>}
                  </div>
                  <div>
                    <Label htmlFor="lastName">Nom *</Label>
                    <Input id="lastName" name="lastName" className="mt-1" value={formData.lastName} onChange={handleChange}/>
                    {errors.lastName && <p className="text-red-500 text-xs mt-1">{errors.lastName}</p>}
                  </div>
                </div>
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" className="mt-1 bg-gray-50" value={user?.email || ''} disabled/>
                  <p className="text-xs text-gray-400 mt-1">L'email ne peut pas être modifié</p>
                </div>
                <div>
                  <Label htmlFor="phone"><Phone className="h-3.5 w-3.5 inline mr-1"/>Téléphone</Label>
                  <Input id="phone" name="phone" className="mt-1" placeholder="+216 XX XXX XXX" value={formData.phone} onChange={handleChange}/>
                </div>
                <div>
                  <Label htmlFor="experience"><Briefcase className="h-3.5 w-3.5 inline mr-1"/>Expérience professionnelle</Label>
                  <Textarea id="experience" name="experience" rows={4} className="mt-1" placeholder="Décrivez votre parcours professionnel…" value={formData.experience} onChange={handleChange}/>
                </div>
                <div>
                  <Label htmlFor="education"><GraduationCap className="h-3.5 w-3.5 inline mr-1"/>Formation</Label>
                  <Textarea id="education" name="education" rows={3} className="mt-1" placeholder="Diplômes, certifications…" value={formData.education} onChange={handleChange}/>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ── Onglet Compétences ── */}
          <TabsContent value="skills">
            <Card>
              <CardHeader><CardTitle>Compétences</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-2">
                  <Input placeholder="Ex: JavaScript, MongoDB, Gestion de projet…" value={newSkill} onChange={e => setNewSkill(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addSkill())} className="flex-1"/>
                  <Button onClick={addSkill} variant="outline"><Plus className="h-4 w-4 mr-1"/>Ajouter</Button>
                </div>
                {formData.skills.length === 0 ? (
                  <p className="text-sm text-gray-400 text-center py-4">Aucune compétence ajoutée</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {formData.skills.map((skill, i) => (
                      <Badge key={i} variant="secondary" className="pl-3 pr-1 py-1 flex items-center gap-1 text-sm">
                        {skill}
                        <button onClick={() => removeSkill(skill)} className="ml-1 hover:text-red-500 rounded-full">
                          <X className="h-3 w-3"/>
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}
                <p className="text-xs text-gray-400">{formData.skills.length} compétence{formData.skills.length !== 1 ? 's' : ''} — appuyez sur Entrée ou cliquez Ajouter</p>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ── Onglet Documents ── */}
          <TabsContent value="documents">
            <div className="space-y-4">

              {/* CV */}
              <Card>
                <CardHeader><CardTitle className="flex items-center gap-2"><FileText className="h-5 w-5 text-yellow-500"/>Curriculum Vitae</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  {resumeUrl ? (
                    <Alert className="border-green-200 bg-green-50">
                      <CheckCircle className="h-4 w-4 text-green-600"/>
                      <AlertDescription className="ml-2 flex items-center justify-between flex-wrap gap-2">
                        <span className="text-green-800 text-sm font-medium">CV enregistré</span>
                        <div className="flex gap-2">
                          <Button variant="outline" size="sm" asChild>
                            <a href={resumeUrl} target="_blank" rel="noopener noreferrer"><Eye className="h-3.5 w-3.5 mr-1"/>Visualiser</a>
                          </Button>
                          <Button variant="outline" size="sm" asChild>
                            <a href={resumeUrl} download><Download className="h-3.5 w-3.5 mr-1"/>Télécharger</a>
                          </Button>
                        </div>
                      </AlertDescription>
                    </Alert>
                  ) : (
                    <Alert className="border-yellow-200 bg-yellow-50">
                      <AlertCircle className="h-4 w-4 text-yellow-600"/>
                      <AlertDescription className="ml-2 text-yellow-800 text-sm">Aucun CV enregistré</AlertDescription>
                    </Alert>
                  )}
                  <input ref={resumeRef} type="file" accept=".pdf,.doc,.docx" onChange={handleResumeUpload} className="hidden"/>
                  <Button variant="outline" className="w-full" onClick={() => resumeRef.current?.click()} disabled={uploading.resume}>
                    {uploading.resume ? <Loader2 className="h-4 w-4 mr-2 animate-spin"/> : <Upload className="h-4 w-4 mr-2"/>}
                    {resumeUrl ? 'Remplacer le CV' : 'Uploader mon CV'}
                  </Button>
                  <p className="text-xs text-gray-400 text-center">PDF, DOC, DOCX — max 5 Mo</p>
                </CardContent>
              </Card>

              {/* Photo de profil */}
              <Card>
                <CardHeader><CardTitle className="flex items-center gap-2"><User className="h-5 w-5 text-yellow-500"/>Photo de profil</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-4">
                    {pictureUrl ? (
                      <img src={pictureUrl} alt="Profil" className="h-20 w-20 rounded-full object-cover border-2 border-yellow-200"/>
                    ) : (
                      <div className="h-20 w-20 rounded-full bg-yellow-100 flex items-center justify-center border-2 border-yellow-200">
                        <span className="text-2xl font-bold text-yellow-600">
                          {(user?.firstName?.[0] || '') + (user?.lastName?.[0] || '')}
                        </span>
                      </div>
                    )}
                    <div className="flex-1">
                      <input ref={pictureRef} type="file" accept="image/*" onChange={handlePictureUpload} className="hidden"/>
                      <Button variant="outline" onClick={() => pictureRef.current?.click()} disabled={uploading.picture}>
                        {uploading.picture ? <Loader2 className="h-4 w-4 mr-2 animate-spin"/> : <Upload className="h-4 w-4 mr-2"/>}
                        {pictureUrl ? 'Changer la photo' : 'Ajouter une photo'}
                      </Button>
                      <p className="text-xs text-gray-400 mt-2">JPG, PNG — max 2 Mo</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default ProfilePage;
