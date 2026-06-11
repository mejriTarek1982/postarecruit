import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import {
  Search,
  Filter,
  X,
  ChevronDown,
  ChevronUp,
  MapPin,
  Building,
  Calendar,
  Clock,
  Star
} from 'lucide-react';

const SearchFilters = ({
  filters,
  onFiltersChange,
  onSearch,
  loading = false,
  className = ""
}) => {
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);
  const [localFilters, setLocalFilters] = useState(filters);

  /* ===== Données La Poste Tunisienne ===== */
  const contractTypes = [
    { value: 'Titulaire',           label: 'Titulaire' },
    { value: 'Contractuel',         label: 'Contractuel' },
    { value: 'CDD',                 label: 'CDD' },
    { value: 'Stage PFE',           label: 'Stage PFE' },
    { value: 'Stage Professionnel', label: 'Stage Professionnel' },
    { value: 'Temps partiel',       label: 'Temps partiel' },
    { value: 'CDI',                 label: 'CDI' },
    { value: 'Alternance',          label: 'Alternance' }
  ];

  const gouvernorats = [
    'Tunis', 'Ariana', 'Ben Arous', 'Manouba', 'Nabeul',
    'Zaghouan', 'Bizerte', 'Béja', 'Jendouba', 'Kef',
    'Siliana', 'Sousse', 'Monastir', 'Mahdia', 'Sfax',
    'Kairouan', 'Kasserine', 'Sidi Bouzid', 'Gabès', 'Médenine',
    'Tataouine', 'Gafsa', 'Tozeur', 'Kébili'
  ];

  const experienceLevels = [
    { value: 'Débutant',          label: 'Débutant' },
    { value: 'Junior (1-3 ans)',  label: 'Junior (1–3 ans)' },
    { value: 'Confirmé (3-5 ans)', label: 'Confirmé (3–5 ans)' },
    { value: 'Senior (5+ ans)',   label: 'Senior (5+ ans)' },
    { value: 'Expert (10+ ans)',  label: 'Expert (10+ ans)' }
  ];

  const educationLevels = [
    { value: 'Bac',    label: 'Baccalauréat' },
    { value: 'Bac+2',  label: 'Bac+2 (BTS, DUT…)' },
    { value: 'Bac+3',  label: 'Bac+3 (Licence)' },
    { value: 'Bac+5',  label: 'Bac+5 (Master, Ingénieur)' },
    { value: 'Doctorat', label: 'Doctorat' }
  ];

  const popularSkills = [
    'Service client', 'Gestion d\'équipe', 'Comptabilité', 'Informatique',
    'SQL', 'Excel', 'React', 'Node.js', 'Python', 'Sécurité',
    'Réseau', 'Distribution', 'Finance', 'Communication', 'Management'
  ];

  const handleFilterChange = (key, value) => {
    // Convert "all" sentinel back to empty string for the actual filter
    const realValue = value === 'all' ? '' : value;
    const newFilters = { ...localFilters, [key]: realValue };
    setLocalFilters(newFilters);
    onFiltersChange(newFilters);
  };

  const handleSkillToggle = (skill) => {
    const currentSkills = localFilters.skills || [];
    const newSkills = currentSkills.includes(skill)
      ? currentSkills.filter(s => s !== skill)
      : [...currentSkills, skill];
    const newFilters = { ...localFilters, skills: newSkills };
    setLocalFilters(newFilters);
    onFiltersChange(newFilters);
  };

  const removeSkill = (skillToRemove) => {
    const newSkills = (localFilters.skills || []).filter(skill => skill !== skillToRemove);
    handleFilterChange('skills', newSkills);
  };

  const clearAllFilters = () => {
    const clearedFilters = {
      query: '', location: '', contractType: '', workMode: '',
      experience: '', education: '', salaryMin: '', salaryMax: '',
      skills: [], company: '', isRemote: false, isUrgent: false, postedWithin: ''
    };
    setLocalFilters(clearedFilters);
    onFiltersChange(clearedFilters);
  };

  const getActiveFiltersCount = () => {
    let count = 0;
    if (localFilters.location)    count++;
    if (localFilters.contractType) count++;
    if (localFilters.experience)  count++;
    if (localFilters.education)   count++;
    if (localFilters.salaryMin || localFilters.salaryMax) count++;
    if (localFilters.skills && localFilters.skills.length > 0) count++;
    if (localFilters.company)     count++;
    if (localFilters.isUrgent)    count++;
    if (localFilters.postedWithin) count++;
    return count;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSearch(localFilters);
  };

  // Helper: select value (use 'all' as sentinel for empty)
  const sv = (val) => val || 'all';

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center" style={{ color: '#1B2B7A' }}>
            <Search className="h-5 w-5 mr-2" />
            Recherche d'offres d'emploi
          </div>
          {getActiveFiltersCount() > 0 && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="text-sm text-red-600 hover:text-red-700 flex items-center gap-1"
            >
              <X className="h-3.5 w-3.5" />
              Effacer ({getActiveFiltersCount()})
            </button>
          )}
        </CardTitle>
        <CardDescription>Trouvez un poste à La Poste Tunisienne</CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-5">

          {/* Recherche principale */}
          <div className="flex gap-2">
            <div className="flex-1">
              <Input
                placeholder="Titre du poste, compétence, direction..."
                value={localFilters.query || ''}
                onChange={(e) => handleFilterChange('query', e.target.value)}
              />
            </div>
            <div className="w-56">
              <Input
                placeholder="Gouvernorat, ville..."
                value={localFilters.location || ''}
                onChange={(e) => handleFilterChange('location', e.target.value)}
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 rounded-md text-white font-medium transition-all hover:opacity-90 disabled:opacity-60"
              style={{ backgroundColor: '#1B2B7A' }}
            >
              {loading
                ? <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                : <Search className="h-4 w-4" />
              }
            </button>
          </div>

          {/* Filtres rapides */}
          <div className="flex flex-wrap gap-2">
            {/* Type de contrat */}
            <Select value={sv(localFilters.contractType)} onValueChange={(v) => handleFilterChange('contractType', v)}>
              <SelectTrigger className="w-44">
                <SelectValue placeholder="Type de contrat" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les types</SelectItem>
                {contractTypes.map((t) => (
                  <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Expérience */}
            <Select value={sv(localFilters.experience)} onValueChange={(v) => handleFilterChange('experience', v)}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Expérience" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Toute expérience</SelectItem>
                {experienceLevels.map((l) => (
                  <SelectItem key={l.value} value={l.value}>{l.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Niveau d'études */}
            <Select value={sv(localFilters.education)} onValueChange={(v) => handleFilterChange('education', v)}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Niveau d'études" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tout niveau</SelectItem>
                {educationLevels.map((l) => (
                  <SelectItem key={l.value} value={l.value}>{l.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Urgent */}
            <div className="flex items-center space-x-2">
              <Checkbox
                id="isUrgent"
                checked={localFilters.isUrgent || false}
                onCheckedChange={(checked) => handleFilterChange('isUrgent', checked)}
              />
              <Label htmlFor="isUrgent" className="text-sm cursor-pointer">Urgent</Label>
            </div>
          </div>

          {/* Compétences sélectionnées */}
          {localFilters.skills && localFilters.skills.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {localFilters.skills.map((skill, i) => (
                <Badge key={i} className="flex items-center gap-1 text-white" style={{ backgroundColor: '#1B2B7A' }}>
                  {skill}
                  <X className="h-3 w-3 cursor-pointer" onClick={() => removeSkill(skill)} />
                </Badge>
              ))}
            </div>
          )}

          {/* Filtres avancés */}
          <Collapsible open={isAdvancedOpen} onOpenChange={setIsAdvancedOpen}>
            <CollapsibleTrigger asChild>
              <button type="button" className="w-full flex items-center justify-between text-sm font-medium py-2 border-t"
                style={{ color: '#1B2B7A' }}>
                <span className="flex items-center">
                  <Filter className="h-4 w-4 mr-2" />
                  Filtres avancés
                  {getActiveFiltersCount() > 0 && (
                    <Badge className="ml-2 text-xs" style={{ backgroundColor: '#FFD100', color: '#1B2B7A' }}>
                      {getActiveFiltersCount()}
                    </Badge>
                  )}
                </span>
                {isAdvancedOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </button>
            </CollapsibleTrigger>

            <CollapsibleContent className="space-y-5 mt-4">
              {/* Salaire TND */}
              <div className="space-y-2">
                <Label className="flex items-center text-sm font-medium">
                  <span className="mr-1 font-bold" style={{ color: '#1B2B7A' }}>TND</span>
                  Fourchette salariale (TND/mois)
                </Label>
                <div className="grid grid-cols-2 gap-2">
                  <Input type="number" placeholder="Minimum" value={localFilters.salaryMin || ''}
                    onChange={(e) => handleFilterChange('salaryMin', e.target.value)} />
                  <Input type="number" placeholder="Maximum" value={localFilters.salaryMax || ''}
                    onChange={(e) => handleFilterChange('salaryMax', e.target.value)} />
                </div>
              </div>

              {/* Direction */}
              <div className="space-y-2">
                <Label className="flex items-center text-sm">
                  <Building className="h-4 w-4 mr-1" />
                  Direction / Service
                </Label>
                <Input placeholder="Direction des SI, Direction RH..." value={localFilters.company || ''}
                  onChange={(e) => handleFilterChange('company', e.target.value)} />
              </div>

              {/* Date de publication */}
              <div className="space-y-2">
                <Label className="flex items-center text-sm">
                  <Calendar className="h-4 w-4 mr-1" />
                  Publié dans les
                </Label>
                <Select value={sv(localFilters.postedWithin)} onValueChange={(v) => handleFilterChange('postedWithin', v)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Toutes les dates" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Toutes les dates</SelectItem>
                    <SelectItem value="1">24 dernières heures</SelectItem>
                    <SelectItem value="3">3 derniers jours</SelectItem>
                    <SelectItem value="7">7 derniers jours</SelectItem>
                    <SelectItem value="14">14 derniers jours</SelectItem>
                    <SelectItem value="30">30 derniers jours</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Compétences */}
              <div className="space-y-2">
                <Label className="flex items-center text-sm">
                  <Star className="h-4 w-4 mr-1" />
                  Compétences
                </Label>
                <div className="flex flex-wrap gap-2">
                  {popularSkills.map((skill) => {
                    const isSelected = (localFilters.skills || []).includes(skill);
                    return (
                      <button
                        key={skill}
                        type="button"
                        onClick={() => handleSkillToggle(skill)}
                        className="px-3 py-1 rounded-full text-xs border font-medium transition-all"
                        style={isSelected
                          ? { backgroundColor: '#1B2B7A', color: '#fff', borderColor: '#1B2B7A' }
                          : { backgroundColor: '#fff', color: '#1B2B7A', borderColor: '#1B2B7A' }}
                      >
                        {skill}
                      </button>
                    );
                  })}
                </div>
              </div>
            </CollapsibleContent>
          </Collapsible>

          {/* Actions */}
          <div className="flex gap-2 pt-2 border-t">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 h-11 rounded-lg font-bold text-sm flex items-center justify-center gap-2 transition-all hover:opacity-90 disabled:opacity-60"
              style={{ backgroundColor: '#1B2B7A', color: '#fff' }}
            >
              {loading
                ? <><div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />Recherche...</>
                : <><Search className="h-4 w-4" />Rechercher</>
              }
            </button>
            {getActiveFiltersCount() > 0 && (
              <button type="button" onClick={clearAllFilters}
                className="px-4 h-11 rounded-lg font-medium text-sm border-2 transition-all hover:bg-gray-50"
                style={{ borderColor: '#1B2B7A', color: '#1B2B7A' }}>
                Réinitialiser
              </button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
};

export default SearchFilters;
