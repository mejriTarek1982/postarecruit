import React, { createContext, useContext, useState, useEffect } from 'react';
import { authService, isAuthenticated, getCurrentUser } from '../services/api';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);

  // ── Vérification du token au démarrage ─────────────────────────────────────
  useEffect(() => {
    const storedToken = localStorage.getItem('authToken'); // lu au démarrage
    const checkAuth = async () => {
      try {
        if (isAuthenticated()) {
          try {
            const response = await authService.verifyToken();
            if (response.success) {
              setUser(response.user);
              // Synchroniser le localStorage avec les données fraîches du serveur
              localStorage.setItem('user', JSON.stringify(response.user));
            } else {
              _clearStorage();
            }
          } catch {
            _clearStorage();
          }
        }
      } catch (err) {
        console.error('Erreur vérification auth:', err);
      } finally {
        setLoading(false);
      }
    };
    checkAuth();
  }, []);

  const _clearStorage = () => {
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
    setUser(null);
  };

  // ── Connexion ───────────────────────────────────────────────────────────────
  const login = async (credentials) => {
    try {
      setLoading(true);
      setError(null);
      const response = await authService.login(credentials);
      if (response.success) {
        setUser(response.user);
        return { success: true, user: response.user };
      }
      setError(response.message || 'Identifiants incorrects');
      return { success: false, message: response.message };
    } catch (err) {
      const msg = err.message || 'Erreur de connexion';
      setError(msg);
      return { success: false, message: msg };
    } finally {
      setLoading(false);
    }
  };

  // ── Inscription ─────────────────────────────────────────────────────────────
  // FIX BUG 2 : authService.register ne sauvegardait pas le token.
  // Maintenant on sauvegarde le token + user dans localStorage après inscription.
  const register = async (userData) => {
    try {
      setLoading(true);
      setError(null);
      const response = await authService.register(userData);
      if (response.success) {
        // Sauvegarder le token (l'inscription crée aussi une session)
        if (response.token) {
          localStorage.setItem('authToken', response.token);
          localStorage.setItem('user', JSON.stringify(response.user));
        }
        setUser(response.user);
        return { success: true, user: response.user };
      }
      // Afficher le premier message d'erreur de validation si présent
      const msg = _extractErrorMessage(response);
      setError(msg);
      return { success: false, message: msg };
    } catch (err) {
      const msg = _extractErrorMessage(err);
      setError(msg);
      return { success: false, message: msg };
    } finally {
      setLoading(false);
    }
  };

  // ── Déconnexion ─────────────────────────────────────────────────────────────
  const logout = async () => {
    try {
      setLoading(true);
      await authService.logout();
    } catch (err) {
      console.error('Erreur déconnexion:', err);
    } finally {
      _clearStorage();
      setError(null);
      setLoading(false);
    }
  };

  // ── Mise à jour du profil (appel API) ───────────────────────────────────────
  const updateProfile = async (profileData) => {
    try {
      setError(null);
      const response = await authService.updateProfile(profileData);
      if (response.success) {
        setUser(response.user);
        localStorage.setItem('user', JSON.stringify(response.user));
        return { success: true, user: response.user };
      }
      setError(response.message || 'Erreur mise à jour');
      return { success: false, message: response.message };
    } catch (err) {
      const msg = err.message || 'Erreur mise à jour du profil';
      setError(msg);
      return { success: false, message: msg };
    }
  };

  // FIX BUG 1 : updateUser manquait dans le context.
  // Permet de mettre à jour le user local sans appel API (ex: après upload CV/photo).
  const updateUser = (updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem('user', JSON.stringify(updatedUser));
  };

  // ── Changement de mot de passe ──────────────────────────────────────────────
  const changePassword = async (passwordData) => {
    try {
      setError(null);
      const response = await authService.changePassword(passwordData);
      if (response.success) return { success: true, message: response.message };
      setError(response.message || 'Erreur changement mot de passe');
      return { success: false, message: response.message };
    } catch (err) {
      const msg = err.message || 'Erreur changement mot de passe';
      setError(msg);
      return { success: false, message: msg };
    }
  };

  // ── Rafraîchissement du profil ──────────────────────────────────────────────
  const refreshProfile = async () => {
    try {
      const response = await authService.getProfile();
      if (response.success) {
        setUser(response.user);
        localStorage.setItem('user', JSON.stringify(response.user));
      }
    } catch (err) {
      console.error('Erreur rafraîchissement profil:', err);
    }
  };

  // ── Suppression de compte ───────────────────────────────────────────────────
  const deleteAccount = async (password) => {
    try {
      setError(null);
      const response = await authService.deleteAccount(password);
      if (response.success) {
        _clearStorage();
        return { success: true };
      }
      setError(response.message);
      return { success: false, message: response.message };
    } catch (err) {
      const msg = err.message || 'Erreur suppression du compte';
      setError(msg);
      return { success: false, message: msg };
    }
  };

  // ── Helpers ─────────────────────────────────────────────────────────────────
  const _extractErrorMessage = (responseOrError) => {
    // Le backend renvoie errors comme tableau de strings ou d'objets
    if (responseOrError?.errors?.length > 0) {
      const first = responseOrError.errors[0];
      // String array (ex: ["CIN: 8 chiffres"]) ou object array (ex: [{message:"..."}])
      return typeof first === 'string' ? first : (first?.message || 'Erreur de validation');
    }
    return responseOrError?.message || 'Une erreur est survenue';
  };

  const isLoggedIn   = () => !!user;
  const hasRole      = (role) => user?.role === role;
  const isCandidate  = () => hasRole('candidate');
  const isRecruiter  = () => hasRole('recruiter');
  const isAdmin      = () => hasRole('admin');

  return (
    <AuthContext.Provider value={{
      user, loading, error,
      login, register, logout,
      updateProfile, updateUser,
      changePassword, refreshProfile, deleteAccount,
      isLoggedIn, hasRole, isCandidate, isRecruiter, isAdmin,
      setError,
    }}>
      {children}
    </AuthContext.Provider>
  );
};
