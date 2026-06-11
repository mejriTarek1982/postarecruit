// Configuration de l'API — URL depuis variable d'environnement
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Configuration par défaut pour les requêtes
const defaultHeaders = {
  'Content-Type': 'application/json',
};

// Helper: construit une query string en ignorant les valeurs vides/undefined/null
const buildQuery = (params = {}) => {
  const clean = Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
  );
  return new URLSearchParams(clean).toString();
};

// Fonction utilitaire pour obtenir le token d'authentification
const getAuthToken = () => {
  return localStorage.getItem('authToken');
};

// Fonction utilitaire pour les headers avec authentification
const getAuthHeaders = () => {
  const token = getAuthToken();
  return {
    ...defaultHeaders,
    ...(token && { Authorization: `Bearer ${token}` }),
  };
};

// Fonction utilitaire pour gérer les réponses
const handleResponse = async (response) => {
  const data = await response.json();

  if (!response.ok) {
    // Si le token est expiré, rediriger vers la connexion
    if (response.status === 401) {
      // Ne rediriger que si un token existait (session expirée), pas lors d'une tentative de login
      const hadToken = !!localStorage.getItem('authToken');
      localStorage.removeItem('authToken');
      localStorage.removeItem('user');
      if (hadToken) {
        window.location.href = '/login';
      }
    }

    const error = new Error(data.message || 'Une erreur est survenue');
    error.data = data; // Attach full response data including validation errors
    error.status = response.status;
    throw error;
  }

  return data;
};

// Fonction utilitaire pour les requêtes fetch standard
const apiRequest = async (endpoint, options = {}) => {
  const url = `${API_BASE_URL}${endpoint}`;
  const config = {
    headers: getAuthHeaders(),
    ...options,
  };

  try {
    const response = await fetch(url, config);
    return await handleResponse(response);
  } catch (error) {
    console.error('Erreur API:', error);
    throw error;
  }
};

// Fonction dédiée aux uploads FormData — ne définit JAMAIS Content-Type
// (le navigateur le gère automatiquement avec le bon boundary multipart)
const uploadRequest = async (endpoint, formData) => {
  const url = `${API_BASE_URL}${endpoint}`;
  const token = getAuthToken();
  const headers = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: formData,
    });
    return await handleResponse(response);
  } catch (error) {
    console.error('Erreur upload:', error);
    throw error;
  }
};

// Services d'authentification
export const authService = {
  // Inscription
  register: async (userData) => {
    return apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  },

  // Connexion
  login: async (credentials) => {
    const response = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });

    // Sauvegarder le token et les informations utilisateur
    if (response.success && response.token) {
      localStorage.setItem('authToken', response.token);
      localStorage.setItem('user', JSON.stringify(response.user));
    }

    return response;
  },

  // Déconnexion
  logout: async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } finally {
      // Nettoyer le stockage local même si la requête échoue
      localStorage.removeItem('authToken');
      localStorage.removeItem('user');
    }
  },

  // Obtenir le profil utilisateur
  getProfile: async () => {
    return apiRequest('/auth/me');
  },

  // Mettre à jour le profil
  updateProfile: async (profileData) => {
    return apiRequest('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(profileData),
    });
  },

  // Changer le mot de passe
  changePassword: async (passwordData) => {
    return apiRequest('/auth/password', {
      method: 'PUT',
      body: JSON.stringify(passwordData),
    });
  },

  // Vérifier le token
  verifyToken: async () => {
    return apiRequest('/auth/verify');
  },

  // Supprimer le compte
  deleteAccount: async (password) => {
    return apiRequest('/auth/account', {
      method: 'DELETE',
      body: JSON.stringify({ password }),
    });
  },

  // Mot de passe oublié
  forgotPassword: async (email) => {
    return apiRequest('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  // Réinitialiser le mot de passe
  resetPassword: async (token, password) => {
    return apiRequest(`/auth/reset-password/${token}`, {
      method: 'POST',
      body: JSON.stringify({ password }),
    });
  },

  // Obtenir les statistiques du recruteur
  getRecruiterStats: async () => {
    return apiRequest('/auth/recruiter/stats');
  },
};

// Services des offres d'emploi
export const jobService = {
  // Obtenir toutes les offres avec filtres
  getJobs: async (params = {}) => {
    const queryString = buildQuery(params);
    return apiRequest(`/jobs${queryString ? `?${queryString}` : ''}`);
  },

  // Obtenir une offre par ID
  getJobById: async (id) => {
    return apiRequest(`/jobs/${id}`);
  },

  // Créer une nouvelle offre (recruteur)
  createJob: async (jobData) => {
    return apiRequest('/jobs/recruiter/create', {
      method: 'POST',
      body: JSON.stringify(jobData),
    });
  },

  // Mettre à jour une offre
  updateJob: async (id, jobData) => {
    return apiRequest(`/jobs/${id}`, {
      method: 'PUT',
      body: JSON.stringify(jobData),
    });
  },

  // Supprimer une offre
  deleteJob: async (id) => {
    return apiRequest(`/jobs/${id}`, {
      method: 'DELETE',
    });
  },

  // Obtenir les offres du recruteur connecté
  getMyJobs: async (params = {}) => {
    const queryString = buildQuery(params);
    return apiRequest(`/jobs/recruiter/my-jobs${queryString ? `?${queryString}` : ''}`);
  },

  // Obtenir les statistiques du recruteur
  getRecruiterStats: async () => {
    return apiRequest('/jobs/recruiter/stats');
  },

  // Obtenir les recommandations pour un candidat
  getRecommendations: async (params = {}) => {
    const queryString = buildQuery(params);
    return apiRequest(`/jobs/recommendations/for-me${queryString ? `?${queryString}` : ''}`);
  },

  // Recherche avancée
  advancedSearch: async (searchData) => {
    return apiRequest('/jobs/search', {
      method: 'POST',
      body: JSON.stringify(searchData),
    });
  },
};

// Services des candidatures
export const applicationService = {
  // Créer une candidature
  createApplication: async (applicationData) => {
    return apiRequest('/applications', {
      method: 'POST',
      body: JSON.stringify(applicationData),
    });
  },

  // Obtenir les candidatures du candidat connecté
  getMyCandidateApplications: async (params = {}) => {
    const queryString = buildQuery(params);
    return apiRequest(`/applications/candidate/my-applications${queryString ? `?${queryString}` : ''}`);
  },

  // Obtenir les candidatures reçues (recruteur)
  getRecruiterApplications: async (params = {}) => {
    const queryString = buildQuery(params);
    return apiRequest(`/applications/recruiter/received${queryString ? `?${queryString}` : ''}`);
  },

  // Obtenir une candidature par ID
  getApplicationById: async (id) => {
    return apiRequest(`/applications/${id}`);
  },

  // Mettre à jour le statut d'une candidature
  updateApplicationStatus: async (id, statusData) => {
    return apiRequest(`/applications/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify(statusData),
    });
  },

  // Retirer une candidature
  withdrawApplication: async (id) => {
    return apiRequest(`/applications/${id}/withdraw`, {
      method: 'PUT',
    });
  },

  // Obtenir les statistiques des candidatures (candidat)
  getCandidateStats: async () => {
    return apiRequest('/applications/candidate/stats');
  },

  // Obtenir les statistiques des candidatures (recruteur)
  getRecruiterStats: async () => {
    return apiRequest('/applications/recruiter/stats');
  },

  // Marquer toutes les candidatures comme lues
  markAllAsRead: async () => {
    return apiRequest('/applications/recruiter/mark-all-read', {
      method: 'PUT',
    });
  },
};

// Services d'administration
export const adminService = {
  // Obtenir le tableau de bord admin
  getDashboard: async () => {
    return apiRequest('/admin/dashboard');
  },

  // Gestion des utilisateurs
  getAllUsers: async (params = {}) => {
    const queryString = buildQuery(params);
    return apiRequest(`/admin/users${queryString ? `?${queryString}` : ''}`);
  },

  getUserById: async (id) => {
    return apiRequest(`/admin/users/${id}`);
  },

  updateUser: async (id, userData) => {
    return apiRequest(`/admin/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(userData),
    });
  },

  deleteUser: async (id) => {
    return apiRequest(`/admin/users/${id}`, {
      method: 'DELETE',
    });
  },

  createUser: async (userData) => {
    return apiRequest('/admin/users', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  },

  suspendUser: async (id, isCurrentlyActive) => {
    return apiRequest(`/admin/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ isActive: !isCurrentlyActive }),
    });
  },

  // Gestion des offres
  getAllJobs: async (params = {}) => {
    const queryString = buildQuery(params);
    return apiRequest(`/admin/jobs${queryString ? `?${queryString}` : ''}`);
  },

  // Gestion des candidatures
  getAllApplications: async (params = {}) => {
    const queryString = buildQuery(params);
    return apiRequest(`/admin/applications${queryString ? `?${queryString}` : ''}`);
  },

  // Statistiques système
  getSystemStats: async () => {
    return apiRequest('/admin/stats').catch(() => apiRequest('/admin/system-stats'));
  },

  // Modérer une offre (approuver ou rejeter)
  moderateJob: async (id, action, comment = '') => {
    return apiRequest(`/admin/jobs/${id}/moderate`, {
      method: 'PUT',
      body: JSON.stringify({ action, comment }),
    });
  },

  // Actions en lot
  bulkActions: async (actionData) => {
    return apiRequest('/admin/bulk-actions', {
      method: 'POST',
      body: JSON.stringify(actionData),
    });
  },
};

// Services d'upload de fichiers
export const uploadService = {
  // Upload de CV — utilise uploadRequest (pas de Content-Type JSON)
  uploadResume: async (file) => {
    const formData = new FormData();
    formData.append('resume', file);
    return uploadRequest('/upload/resume', formData);
  },

  // Upload de photo de profil
  uploadProfilePicture: async (file) => {
    const formData = new FormData();
    formData.append('profilePicture', file);
    return uploadRequest('/upload/profile-picture', formData);
  },

  // Supprimer un fichier
  deleteFile: async (fileType) => {
    return apiRequest('/upload/file', {
      method: 'DELETE',
      body: JSON.stringify({ fileType }),
    });
  },

  // Obtenir les informations d'un fichier
  getFileInfo: async (fileType) => {
    return apiRequest(`/upload/file-info/${fileType}`);
  },
};

// Services des notifications
export const notificationService = {
  // Obtenir mes notifications
  getMyNotifications: async () => {
    return apiRequest('/notifications');
  },

  // Marquer comme lue
  markAsRead: async (id) => {
    return apiRequest(`/notifications/${id}/read`, {
      method: 'PUT'
    });
  },

  // Tout marquer comme lu
  markAllAsRead: async () => {
    return apiRequest('/notifications/read-all', {
      method: 'PUT'
    });
  },

  // Supprimer une notification
  deleteNotification: async (id) => {
    return apiRequest(`/notifications/${id}`, {
      method: 'DELETE'
    });
  }
};

// Services des convocations
export const convocationService = {
  // Créer une convocation (recruteur/admin)
  createConvocation: async (data) => {
    return apiRequest('/convocations', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // Envoi groupé de convocations (recruteur/admin) — candidats acceptés
  createBulk: async (data) => {
    return apiRequest('/convocations/bulk', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // Mes convocations (candidat)
  getMyConvocations: async (params = {}) => {
    const queryString = buildQuery(params);
    return apiRequest(`/convocations/my${queryString ? `?${queryString}` : ''}`);
  },

  // Toutes les convocations (recruteur/admin)
  getAllConvocations: async (params = {}) => {
    const queryString = buildQuery(params);
    return apiRequest(`/convocations${queryString ? `?${queryString}` : ''}`);
  },

  // Détail d'une convocation
  getConvocationById: async (id) => {
    return apiRequest(`/convocations/${id}`);
  },

  // Modifier le statut d'une convocation
  updateConvocationStatus: async (id, status) => {
    return apiRequest(`/convocations/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
  },

  // Annuler une convocation
  cancelConvocation: async (id) => {
    return apiRequest(`/convocations/${id}`, { method: 'DELETE' });
  },
};

// Services des convocations individuelles (standalone)
export const standaloneConvocationService = {
  // Créer une convocation individuelle (recruteur/admin)
  create: async (data) => {
    return apiRequest('/standalone-convocations', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // Mes convocations (candidat connecté — par email)
  getMy: async () => {
    return apiRequest('/standalone-convocations/my');
  },

  // Lister les convocations individuelles (recruteur/admin)
  getAll: async (params = {}) => {
    const queryString = buildQuery(params);
    return apiRequest(`/standalone-convocations${queryString ? `?${queryString}` : ''}`);
  },

  // Récupérer par token d'impression (PUBLIQUE — sans auth)
  getByPrintToken: async (token) => {
    const url = `${API_BASE_URL}/standalone-convocations/print/${token}`;
    const response = await fetch(url);
    return handleResponse(response);
  },

  // Annuler une convocation individuelle
  cancel: async (id) => {
    return apiRequest(`/standalone-convocations/${id}`, { method: 'DELETE' });
  },

  // Créer des convocations en masse (collective)
  createBulk: async (data) => {
    return apiRequest('/standalone-convocations/bulk', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
};

// Fonction utilitaire pour vérifier si l'utilisateur est connecté
export const isAuthenticated = () => {
  const token = getAuthToken();
  const user = localStorage.getItem('user');
  return !!(token && user);
};

// Fonction utilitaire pour obtenir l'utilisateur connecté
export const getCurrentUser = () => {
  const userStr = localStorage.getItem('user');
  return userStr ? JSON.parse(userStr) : null;
};

// Fonction utilitaire pour vérifier le rôle de l'utilisateur
export const hasRole = (role) => {
  const user = getCurrentUser();
  return user && user.role === role;
};

// Fonction utilitaire pour formater les erreurs
export const formatError = (error) => {
  if (typeof error === 'string') {
    return error;
  }

  if (error.message) {
    return error.message;
  }

  return 'Une erreur inattendue est survenue';
};

export default {
  authService,
  jobService,
  applicationService,
  adminService,
  uploadService,
  notificationService,
  convocationService,
  isAuthenticated,
  getCurrentUser,
  hasRole,
  formatError,
};

