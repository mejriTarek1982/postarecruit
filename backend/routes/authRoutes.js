import express from 'express';
import {
  register,
  login,
  logout,
  getMe,
  updateProfile,
  changePassword,
  verifyToken,
  getUserStats,
  deleteAccount,
  getRecruiterStats,
  forgotPassword,
  resetPassword
} from '../controllers/authController.js';
import {
  protect,
  authorize,
  updateLastLogin
} from '../middleware/auth.js';
import {
  validateRegister,
  validateLogin,
  validateUserProfile,
  handleValidationErrors
} from '../middleware/validation.js';
import {
  uploadProfilePicture,
  handleUploadError
} from '../middleware/upload.js';

const router = express.Router();

// Routes publiques
router.post('/register', validateRegister, register);
router.post('/login', validateLogin, login);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password/:token', resetPassword);

// Routes protégées
router.use(protect); // Toutes les routes suivantes nécessitent une authentification

router.post('/logout', logout);
router.get('/me', updateLastLogin, getMe);
router.get('/verify', verifyToken);

// Mise à jour du profil
router.put('/profile', validateUserProfile, updateProfile);

// Upload de photo de profil
router.post('/profile/picture', uploadProfilePicture, handleUploadError, async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Aucun fichier fourni'
      });
    }

    // Construire l'URL de la photo
    const profilePictureUrl = `${req.protocol}://${req.get('host')}/${req.file.path.replace(/\\/g, '/')}`;

    // Mettre à jour l'utilisateur avec la nouvelle photo
    const { User } = await import('../models/User.js');
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { profilePicture: profilePictureUrl },
      { new: true }
    ).select('-password');

    res.status(200).json({
      success: true,
      message: 'Photo de profil mise à jour avec succès',
      data: {
        profilePicture: profilePictureUrl,
        user: user.getPublicProfile()
      }
    });
  } catch (error) {
    console.error('Erreur lors de l\'upload de la photo:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors de l\'upload de la photo'
    });
  }
});

// Changement de mot de passe
router.put('/password', [
  express.json(),
  (req, res, next) => {
    const { currentPassword, newPassword } = req.body;
    
    if (!currentPassword) {
      return res.status(400).json({
        success: false,
        message: 'Le mot de passe actuel est requis'
      });
    }
    
    if (!newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Le nouveau mot de passe est requis'
      });
    }
    
    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Le nouveau mot de passe doit contenir au moins 6 caractères'
      });
    }
    
    next();
  }
], changePassword);

// Statistiques utilisateur (admin seulement)
router.get('/stats', authorize('admin'), getUserStats);

// Suppression de compte
router.delete('/account', [
  express.json(),
  (req, res, next) => {
    const { password } = req.body;
    
    if (!password) {
      return res.status(400).json({
        success: false,
        message: 'Le mot de passe est requis pour supprimer le compte'
      });
    }
    
    next();
  }
], deleteAccount);

// Statistiques recruteur
router.get('/recruiter/stats', authorize('recruiter'), getRecruiterStats);

export default router;

