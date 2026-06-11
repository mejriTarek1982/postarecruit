import express from 'express';
import {
  createApplication,
  getCandidateApplications,
  getRecruiterApplications,
  getApplicationById,
  updateApplicationStatus,
  withdrawApplication,
  getCandidateApplicationStats,
  getRecruiterApplicationStats,
  markAllApplicationsAsRead
} from '../controllers/applicationController.js';
import {
  protect,
  authorize,
  checkCandidateAccess,
  checkRecruiterAccess
} from '../middleware/auth.js';
import {
  validateCreateApplication,
  validateUpdateApplication,
  validatePagination,
  validateMongoId,
  handleValidationErrors
} from '../middleware/validation.js';
import {
  uploadDocuments,
  handleUploadError,
  uploadApplicationDocs,
} from '../middleware/upload.js';

const router = express.Router();

// Toutes les routes nécessitent une authentification
router.use(protect);

// Routes pour les candidats
router.post('/', checkCandidateAccess, uploadApplicationDocs, handleUploadError, validateCreateApplication, createApplication);
router.get('/candidate/my-applications', checkCandidateAccess, validatePagination, getCandidateApplications);
router.get('/candidate/stats', checkCandidateAccess, getCandidateApplicationStats);
router.put('/:id/withdraw', checkCandidateAccess, validateMongoId('id'), withdrawApplication);

// Routes pour les recruteurs
router.get('/recruiter/received', checkRecruiterAccess, validatePagination, getRecruiterApplications);
router.get('/recruiter/stats', checkRecruiterAccess, getRecruiterApplicationStats);
router.put('/recruiter/mark-all-read', checkRecruiterAccess, markAllApplicationsAsRead);

// Routes communes (avec vérification de permissions dans le contrôleur)
router.get('/:id', validateMongoId('id'), getApplicationById);
router.put('/:id/status', validateUpdateApplication, updateApplicationStatus);

// Upload de documents pour une candidature
router.post('/:id/documents', validateMongoId('id'), uploadDocuments, handleUploadError, async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Aucun fichier fourni'
      });
    }

    const { Application } = await import('../models/Application.js');
    const application = await Application.findById(req.params.id);

    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Candidature non trouvée'
      });
    }

    // Vérifier si l'utilisateur est le propriétaire de la candidature
    if (application.candidateId.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Accès refusé'
      });
    }

    // Préparer les documents à ajouter
    const newDocuments = req.files.map(file => ({
      name: file.originalname,
      url: `${req.protocol}://${req.get('host')}/${file.path.replace(/\\/g, '/')}`,
      type: file.mimetype.includes('pdf') ? 'pdf' : 
            file.mimetype.includes('doc') ? 'doc' : 
            file.mimetype.includes('image') ? 'image' : 'txt',
      size: file.size
    }));

    // Ajouter les nouveaux documents
    application.additionalDocuments.push(...newDocuments);
    await application.save();

    res.status(200).json({
      success: true,
      message: `${newDocuments.length} document(s) ajouté(s) avec succès`,
      data: {
        documents: newDocuments,
        totalDocuments: application.additionalDocuments.length
      }
    });
  } catch (error) {
    console.error('Erreur lors de l\'upload des documents:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors de l\'upload des documents'
    });
  }
});

// Supprimer un document d'une candidature
router.delete('/:id/documents/:documentId', validateMongoId('id'), async (req, res) => {
  try {
    const { Application } = await import('../models/Application.js');
    const application = await Application.findById(req.params.id);

    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Candidature non trouvée'
      });
    }

    // Vérifier si l'utilisateur est le propriétaire de la candidature
    if (application.candidateId.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Accès refusé'
      });
    }

    // Trouver et supprimer le document
    const documentIndex = application.additionalDocuments.findIndex(
      doc => doc._id.toString() === req.params.documentId
    );

    if (documentIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Document non trouvé'
      });
    }

    const removedDocument = application.additionalDocuments[documentIndex];
    application.additionalDocuments.splice(documentIndex, 1);
    await application.save();

    // Optionnel: supprimer le fichier physique
    // const { deleteFile } = await import('../middleware/upload.js');
    // await deleteFile(removedDocument.url);

    res.status(200).json({
      success: true,
      message: 'Document supprimé avec succès'
    });
  } catch (error) {
    console.error('Erreur lors de la suppression du document:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors de la suppression du document'
    });
  }
});

export default router;

