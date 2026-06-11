import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Search, Filter, Trash2, UserCheck, UserX, Mail, Building,
  ChevronLeft, ChevronRight, Loader2, Plus, X
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import adminService from '../../services/adminService';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const UsersManagementPage = () => {
  const { t } = useTranslation();
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState(null);

  // États pour les actions
  const [selectedUser, setSelectedUser] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // État pour la création
  const [newUser, setNewUser] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    role: 'candidate',
    company: ''
  });

  // Charger les utilisateurs
  const loadUsers = async (overrides = {}) => {
    try {
      setLoading(true);
      const params = {
        page:     overrides.page     ?? currentPage,
        limit:    10,
        search:   overrides.search   ?? searchTerm,
        role:     (overrides.role    ?? roleFilter)   !== 'all' ? (overrides.role ?? roleFilter) : undefined,
        isActive: (overrides.status  ?? statusFilter) !== 'all'
                    ? ((overrides.status ?? statusFilter) === 'active')
                    : undefined
      };

      // Nettoyer les clés undefined (URLSearchParams les ignore, mais par sécurité)
      Object.keys(params).forEach(k => params[k] === undefined && delete params[k]);

      const response = await adminService.getUsers(params);

      if (response.success) {
        setUsers(response.data);
        setPagination(response.pagination);
      } else {
        toast.error(response.message || 'Erreur lors du chargement');
      }
    } catch (error) {
      console.error('Erreur chargement utilisateurs:', error);
      toast.error('Erreur lors du chargement des utilisateurs');
    } finally {
      setLoading(false);
    }
  };

  // Rechargement quand page / filtre rôle / filtre statut changent
  useEffect(() => {
    loadUsers({ page: currentPage, role: roleFilter, status: statusFilter, search: searchTerm });
  }, [currentPage, roleFilter, statusFilter]);

  // Debounce sur la recherche texte
  useEffect(() => {
    const timer = setTimeout(() => {
      // Toujours revenir page 1 et passer la valeur fraîche de searchTerm
      setCurrentPage(1);
      loadUsers({ page: 1, role: roleFilter, status: statusFilter, search: searchTerm });
    }, 500);
    return () => clearTimeout(timer);
  }, [searchTerm]);


  const handleStatusChange = async () => {
    if (!selectedUser) return;

    try {
      const shouldSuspend = selectedUser.isActive;
      const response = await adminService.suspendUser(selectedUser._id, shouldSuspend);

      if (response.success) {
        toast.success(`Utilisateur ${shouldSuspend ? 'suspendu' : 'réactivé'} avec succès`);
        loadUsers();
        setShowStatusModal(false);
      } else {
        toast.error(response.message);
      }
    } catch (error) {
      toast.error("Erreur lors du changement de statut");
    }
  };

  const handleDeleteUser = async () => {
    if (!selectedUser) return;

    if (selectedUser._id === currentUser.id) {
      toast.error('Vous ne pouvez pas supprimer votre propre compte');
      return;
    }

    try {
      const response = await adminService.deleteUser(selectedUser._id);

      if (response.success) {
        toast.success("Utilisateur supprimé avec succès");
        loadUsers();
        setShowDeleteModal(false);
      } else {
        toast.error(response.message);
      }
    } catch (error) {
      toast.error("Erreur lors de la suppression");
    }
  };

  const handleCreateUser = async () => {
    try {
      // Basic validation
      if (!newUser.firstName || !newUser.lastName || !newUser.email || !newUser.password) {
        toast.error("Veuillez remplir tous les champs obligatoires");
        return;
      }
      if (newUser.password.length < 6) {
        toast.error("Le mot de passe doit contenir au moins 6 caractères");
        return;
      }

      const response = await adminService.createUser(newUser);

      if (response.success) {
        toast.success("Utilisateur créé avec succès");
        setShowCreateModal(false);
        setNewUser({
          firstName: '',
          lastName: '',
          email: '',
          password: '',
          role: 'candidate',
          company: ''
        });
        loadUsers();
      } else {
        toast.error(response.message || "Erreur lors de la création");
      }
    } catch (error) {
      console.error(error);
      // Afficher les erreurs de validation backend
      if (error.data?.errors && Array.isArray(error.data.errors)) {
        error.data.errors.forEach(e => toast.error(e.message || e));
      } else {
        toast.error(error.message || "Erreur lors de la création de l'utilisateur");
      }
    }
  };

  const getRoleBadgeColor = (role) => {
    switch (role) {
      case 'admin':
        return 'status-pending';
      case 'recruiter':
        return 'status-review';
      case 'candidate':
        return 'status-accepted';
      default:
        return 'status-warning';
    }
  };

  const getStatusBadgeColor = (isActive) => {
    return isActive ? 'status-accepted' : 'status-rejected';
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold" style={{color:'#1B2B7A'}}>{t('admin.users.title')}</h1>
          <p className="text-gray-500">Gérez les comptes candidats, recruteurs et administrateurs</p>
        </div>

        <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
          <DialogTrigger asChild>
            <Button style={{backgroundColor:'#1B2B7A',color:'#fff'}}>
              <Plus className="w-4 h-4 mr-2" />
              Ajouter un utilisateur
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Ajouter un nouvel utilisateur</DialogTitle>
              <DialogDescription>
                Créez un nouveau compte utilisateur manuellement.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="firstName">Prénom</Label>
                  <Input
                    id="firstName"
                    value={newUser.firstName}
                    onChange={(e) => setNewUser({ ...newUser, firstName: e.target.value })}
                    placeholder="Jean"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="lastName">Nom</Label>
                  <Input
                    id="lastName"
                    value={newUser.lastName}
                    onChange={(e) => setNewUser({ ...newUser, lastName: e.target.value })}
                    placeholder="Dupont"
                  />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={newUser.email}
                  onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                  placeholder="jean.dupont@exemple.com"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="password">Mot de passe</Label>
                <Input
                  id="password"
                  type="password"
                  value={newUser.password}
                  onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                  placeholder="********"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="role">Rôle</Label>
                <Select
                  value={newUser.role}
                  onValueChange={(value) => setNewUser({ ...newUser, role: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionner un rôle" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="candidate">Candidat</SelectItem>
                    <SelectItem value="recruiter">Recruteur</SelectItem>
                    <SelectItem value="admin">Administrateur</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {newUser.role === 'recruiter' && (
                <div className="grid gap-2">
                  <Label htmlFor="company">Entreprise</Label>
                  <Input
                    id="company"
                    value={newUser.company}
                    onChange={(e) => setNewUser({ ...newUser, company: e.target.value })}
                    placeholder="Nom de l'entreprise"
                  />
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowCreateModal(false)}>{t('common.cancel')}</Button>
              <Button onClick={handleCreateUser}>Créer le compte</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filtres et Recherche */}
      <div className="bg-white p-4 rounded-xl shadow-sm border flex flex-col md:flex-row gap-4 justify-between items-center" style={{borderColor:'#dde3f0'}}>
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Rechercher par nom, email ou entreprise..."
            className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:outline-none"
            style={{borderColor:'#dde3f0'}}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="flex gap-4 w-full md:w-auto">
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
            <select
              className="pl-9 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none appearance-none bg-white min-w-[150px]"
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="all">Tous les rôles</option>
              <option value="candidate">Candidats</option>
              <option value="recruiter">Recruteurs</option>
              <option value="admin">Administrateurs</option>
            </select>
          </div>

          <select
            className="px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
          >
            <option value="all">Tous les statuts</option>
            <option value="active">Actif</option>
            <option value="inactive">Suspendu/Inactif</option>
          </select>
        </div>
      </div>

      {/* Liste des utilisateurs */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
          <thead style={{backgroundColor:'rgba(27,43,122,0.05)',borderBottom:'1px solid #dde3f0'}}>
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider" style={{color:'#1B2B7A'}}>Utilisateur</th>
                <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider" style={{color:'#1B2B7A'}}>Rôle</th>
                <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider" style={{color:'#1B2B7A'}}>Statut</th>
                <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider" style={{color:'#1B2B7A'}}>Date d'inscription</th>
                <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-wider" style={{color:'#1B2B7A'}}>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan="5" className="px-6 py-12 text-center text-gray-500">
                    <div className="flex flex-col items-center justify-center">
                  <Loader2 className="w-8 h-8 animate-spin mb-2" style={{color:'#1B2B7A'}} />
                      <p>Chargement des utilisateurs...</p>
                    </div>
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-6 py-12 text-center text-gray-500">
                    Aucun utilisateur trouvé
                  </td>
                </tr>
              ) : (
                users.map((user) => (
                  <tr key={user._id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full flex items-center justify-center font-semibold text-white" style={{backgroundColor:'#1B2B7A'}}>
                          {(user.firstName?.[0] || '?')}{(user.lastName?.[0] || '')}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">
                            {user.firstName} {user.lastName}
                          </p>
                          <div className="flex items-center gap-1 text-sm text-gray-500">
                            <Mail className="w-3 h-3" />
                            {user.email}
                          </div>
                          {user.company && (
                            <div className="flex items-center gap-1 text-sm text-gray-500 mt-0.5">
                              <Building className="w-3 h-3" />
                              {user.company}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${getRoleBadgeColor(user.role)}`}>
                        {user.role === 'candidate' ? 'Candidat' :
                          user.role === 'recruiter' ? 'Recruteur' : 'Admin'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${getStatusBadgeColor(user.isActive)}`}>
                        {user.isActive ? 'Actif' : 'Suspendu'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {new Date(user.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => {
                            setSelectedUser(user);
                            setShowStatusModal(true);
                          }}
                          className={`p-2 rounded-lg hover:bg-gray-100 transition-colors ${user.isActive ? 'text-orange-600' : 'text-green-600'
                            }`}
                          title={user.isActive ? "Suspendre" : "Activer"}
                        >
                          {user.isActive ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                        </button>
                        <button
                          onClick={() => {
                            setSelectedUser(user);
                            setShowDeleteModal(true);
                          }}
                          className="p-2 text-red-600 rounded-lg hover:bg-red-50 transition-colors"
                          title="Supprimer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pagination && pagination.totalPages > 1 && (
          <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between">
            <p className="text-sm text-gray-500">
              Affichage de {((pagination.currentPage - 1) * pagination.limit) + 1} à {Math.min(pagination.currentPage * pagination.limit, pagination.totalUsers)} sur {pagination.totalUsers} utilisateurs
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={!pagination.hasPrevPage}
                className="p-2 border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={() => setCurrentPage(prev => Math.min(pagination.totalPages, prev + 1))}
                disabled={!pagination.hasNextPage}
                className="p-2 border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal Confirmation Suspension/Activation */}
      {showStatusModal && selectedUser && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-bold text-gray-900 mb-2">
              {selectedUser.isActive ? 'Suspendre' : 'Réactiver'} l'utilisateur ?
            </h3>
            <p className="text-gray-500 mb-6">
              Êtes-vous sûr de vouloir {selectedUser.isActive ? 'suspendre' : 'réactiver'} le compte de
              <span className="font-medium text-gray-900"> {selectedUser.firstName} {selectedUser.lastName}</span> ?
              {selectedUser.isActive && " L'utilisateur ne pourra plus se connecter."}
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowStatusModal(false)}
                className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              >
                {t('common.cancel')}
              </button>
              <button
                onClick={handleStatusChange}
                className={`px-4 py-2 text-white rounded-lg transition-colors shadow-sm ${selectedUser.isActive
                  ? 'bg-orange-600 hover:bg-orange-700'
                  : 'bg-green-600 hover:bg-green-700'
                  }`}
              >
                {t('common.confirm')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Confirmation Suppression */}
      {showDeleteModal && selectedUser && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full mx-4">
            <div className="flex items-center gap-3 text-red-600 mb-4">
              <div className="p-2 bg-red-100 rounded-lg">
                <Trash2 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-gray-900">Supprimer l'utilisateur ?</h3>
            </div>
            <p className="text-gray-500 mb-6">
              Cette action est irréversible. Toutes les données associées à
              <span className="font-medium text-gray-900"> {selectedUser.firstName} {selectedUser.lastName}</span> seront définitivement supprimées.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              >
                {t('common.cancel')}
              </button>
              <button
                onClick={handleDeleteUser}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors shadow-sm"
              >
                {t('common.delete')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UsersManagementPage;
