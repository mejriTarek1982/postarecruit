import express from 'express';
import path from 'path';
import {
  protect,
  checkCandidateAccess
} from '../middleware/auth.js';
import User from '../models/User.js';
import {
  uploadResume,
  uploadProfilePicture,
  uploadMixed,
  handleUploadError,
  serveProtectedFile,
  getFileUrl
} from '../middleware/upload.js';

const router = express.Router();

// Servir les fichiers statiques (avec vérification d'autorisation)
router.get('/files/:filePath', serveProtectedFile);

// Toutes les autres routes nécessitent une authentification
router.use(protect);

// Upload de CV (candidats seulement)
router.post('/resume', checkCandidateAccess, uploadResume, handleUploadError, async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Aucun fichier CV fourni'
      });
    }

    // Construire l'URL du CV
    const resumeUrl = getFileUrl(req, req.file.path);

    // Mettre à jour l'utilisateur avec le nouveau CV
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { resume: resumeUrl },
      { new: true }
    ).select('-password');

    res.status(200).json({
      success: true,
      message: 'CV uploadé avec succès',
      data: {
        resume: resumeUrl,
        fileName: req.file.originalname,
        fileSize: req.file.size,
        user: user.getPublicProfile()
      }
    });
  } catch (error) {
    console.error('Erreur lors de l\'upload du CV:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors de l\'upload du CV'
    });
  }
});

// Upload de photo de profil
router.post('/profile-picture', uploadProfilePicture, handleUploadError, async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Aucune photo fournie'
      });
    }

    // Construire l'URL de la photo
    const profilePictureUrl = getFileUrl(req, req.file.path);

    // Mettre à jour l'utilisateur avec la nouvelle photo
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { profilePicture: profilePictureUrl },
      { new: true }
    ).select('-password');

    res.status(200).json({
      success: true,
      message: 'Photo de profil uploadée avec succès',
      data: {
        profilePicture: profilePictureUrl,
        fileName: req.file.originalname,
        fileSize: req.file.size,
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

// Upload multiple (CV + photo + documents)
router.post('/multiple', uploadMixed, handleUploadError, async (req, res) => {
  try {
    if (!req.files || Object.keys(req.files).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Aucun fichier fourni'
      });
    }

    const updates = {};
    const uploadedFiles = {};

    // Traiter le CV
    if (req.files.resume && req.files.resume[0]) {
      const resumeUrl = getFileUrl(req, req.files.resume[0].path);
      updates.resume = resumeUrl;
      uploadedFiles.resume = {
        url: resumeUrl,
        fileName: req.files.resume[0].originalname,
        fileSize: req.files.resume[0].size
      };
    }

    // Traiter la photo de profil
    if (req.files.profilePicture && req.files.profilePicture[0]) {
      const profilePictureUrl = getFileUrl(req, req.files.profilePicture[0].path);
      updates.profilePicture = profilePictureUrl;
      uploadedFiles.profilePicture = {
        url: profilePictureUrl,
        fileName: req.files.profilePicture[0].originalname,
        fileSize: req.files.profilePicture[0].size
      };
    }

    // Traiter les documents additionnels
    if (req.files.documents && req.files.documents.length > 0) {
      uploadedFiles.documents = req.files.documents.map(file => ({
        url: getFileUrl(req, file.path),
        fileName: file.originalname,
        fileSize: file.size,
        type: path.extname(file.originalname).toLowerCase()
      }));
    }

    // Traiter la lettre de motivation (fichier)
    if (req.files.coverLetterFile && req.files.coverLetterFile[0]) {
      const coverLetterUrl = getFileUrl(req, req.files.coverLetterFile[0].path);
      // Note: we don't necessarily update the user profile for this, as it might be per-application
      // But we return it in the response so the frontend can use it
      uploadedFiles.coverLetterFile = {
        url: coverLetterUrl,
        fileName: req.files.coverLetterFile[0].originalname,
        fileSize: req.files.coverLetterFile[0].size
      };
    }

    // Traiter le portfolio
    if (req.files.portfolio && req.files.portfolio[0]) {
      const portfolioUrl = getFileUrl(req, req.files.portfolio[0].path);
      uploadedFiles.portfolio = {
        url: portfolioUrl,
        fileName: req.files.portfolio[0].originalname,
        fileSize: req.files.portfolio[0].size
      };
    }

    // Mettre à jour l'utilisateur
    let user = null;
    if (Object.keys(updates).length > 0) {
      user = await User.findByIdAndUpdate(
        req.user.id,
        updates,
        { new: true }
      ).select('-password');
    }

    res.status(200).json({
      success: true,
      message: 'Fichiers uploadés avec succès',
      data: {
        uploadedFiles,
        user: user ? user.getPublicProfile() : null
      }
    });
  } catch (error) {
    console.error('Erreur lors de l\'upload multiple:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors de l\'upload multiple'
    });
  }
});

// Supprimer un fichier
router.delete('/file', async (req, res) => {
  try {
    const { fileType } = req.body; // 'resume' ou 'profilePicture'

    if (!fileType || !['resume', 'profilePicture'].includes(fileType)) {
      return res.status(400).json({
        success: false,
        message: 'Type de fichier invalide'
      });
    }

    const updates = {};
    updates[fileType] = null;

    const user = await User.findByIdAndUpdate(
      req.user.id,
      updates,
      { new: true }
    ).select('-password');

    res.status(200).json({
      success: true,
      message: `${fileType === 'resume' ? 'CV' : 'Photo de profil'} supprimé(e) avec succès`,
      data: {
        user: user.getPublicProfile()
      }
    });
  } catch (error) {
    console.error('Erreur lors de la suppression du fichier:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors de la suppression du fichier'
    });
  }
});

// Obtenir les informations d'un fichier
router.get('/file-info/:fileType', async (req, res) => {
  try {
    const { fileType } = req.params;

    if (!['resume', 'profilePicture'].includes(fileType)) {
      return res.status(400).json({
        success: false,
        message: 'Type de fichier invalide'
      });
    }

    const user = await User.findById(req.user.id).select(fileType);

    if (!user || !user[fileType]) {
      return res.status(404).json({
        success: false,
        message: 'Fichier non trouvé'
      });
    }

    // Extraire les informations du fichier depuis l'URL
    const fileUrl = user[fileType];
    const fileName = path.basename(fileUrl);

    res.status(200).json({
      success: true,
      data: {
        url: fileUrl,
        fileName,
        type: fileType,
        uploadedAt: user.updatedAt
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des infos du fichier:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors de la récupération des infos du fichier'
    });
  }
});

export default router;

