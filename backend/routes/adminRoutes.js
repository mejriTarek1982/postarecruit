import express from 'express';
import {
  getAdminDashboard,
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
  getAllJobs,
  getAllApplications,
  getSystemStats,
  createUser,
  moderateJob
} from '../controllers/adminController.js';
import {
  protect,
  checkAdminAccess,
  authorize
} from '../middleware/auth.js';
import {
  validatePagination,
  validateMongoId,
  validateUpdateProfile,
  validateCreateUserByAdmin,
  handleValidationErrors
} from '../middleware/validation.js';

const router = express.Router();

// Toutes les routes nécessitent une authentification et le rôle admin
router.use(protect);
router.use(checkAdminAccess);
router.use(authorize('admin'));

// Dashboard administrateur
router.get('/dashboard', getAdminDashboard);

// Gestion des utilisateurs
router.get('/users', validatePagination, getAllUsers);
router.post('/users', validateCreateUserByAdmin, createUser);
router.get('/users/:id', validateMongoId('id'), getUserById);
router.put('/users/:id', validateMongoId('id'), validateUpdateProfile, updateUser);
router.delete('/users/:id', validateMongoId('id'), deleteUser);

// Gestion des offres d'emploi
router.get('/jobs', validatePagination, getAllJobs);
router.put('/jobs/:id/moderate', validateMongoId('id'), moderateJob);

// Gestion des candidatures
router.get('/applications', validatePagination, getAllApplications);

// Statistiques système
router.get('/stats', getSystemStats);
router.get('/system-stats', getSystemStats); // alias

// Route pour créer un utilisateur admin (super admin seulement)
router.post('/users/create-admin', async (req, res) => {
  try {
    // Vérifier si l'utilisateur actuel est un super admin
    // (vous pouvez ajouter un champ isSuperAdmin au modèle User)
    if (req.user.email !== 'admin@jobconnect.com') {
      return res.status(403).json({
        success: false,
        message: 'Seul le super administrateur peut créer des comptes admin'
      });
    }

    const { firstName, lastName, email, password } = req.body;

    if (!firstName || !lastName || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Tous les champs sont requis'
      });
    }

    const { User } = await import('../models/User.js');

    // Vérifier si l'utilisateur existe déjà
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Un utilisateur avec cet email existe déjà'
      });
    }

    // Créer l'utilisateur admin
    const adminUser = await User.create({
      firstName,
      lastName,
      email,
      password,
      role: 'admin',
      isActive: true,
      emailVerified: true
    });

    res.status(201).json({
      success: true,
      message: 'Compte administrateur créé avec succès',
      data: adminUser.getPublicProfile()
    });
  } catch (error) {
    console.error('Erreur lors de la création de l\'admin:', error);

    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: 'Erreurs de validation',
        errors: messages
      });
    }

    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors de la création de l\'admin'
    });
  }
});

// Route pour obtenir les logs d'activité (à implémenter selon vos besoins)
router.get('/activity-logs', async (req, res) => {
  try {
    // Cette route peut être étendue pour inclure un système de logs
    // Pour l'instant, on retourne les activités récentes basées sur les timestamps

    const { page = 1, limit = 20 } = req.query;
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const { User, Job, Application } = await import('../models/User.js');

    // Récupérer les activités récentes
    const recentUsers = await User.find()
      .select('firstName lastName email role createdAt lastLogin')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();

    const recentJobs = await Job.find()
      .populate('recruiterId', 'firstName lastName company')
      .select('title company status createdAt')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();

    const recentApplications = await Application.find()
      .populate('jobId', 'title company')
      .populate('candidateId', 'firstName lastName')
      .select('status createdAt')
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    // Formater les activités
    const activities = [
      ...recentUsers.map(user => ({
        type: 'user_registration',
        description: `Nouvel utilisateur: ${user.firstName} ${user.lastName} (${user.role})`,
        timestamp: user.createdAt,
        data: user
      })),
      ...recentJobs.map(job => ({
        type: 'job_created',
        description: `Nouvelle offre: ${job.title} chez ${job.company}`,
        timestamp: job.createdAt,
        data: job
      })),
      ...recentApplications.map(app => ({
        type: 'application_submitted',
        description: `Nouvelle candidature de ${app.candidateId?.firstName} ${app.candidateId?.lastName} pour ${app.jobId?.title}`,
        timestamp: app.createdAt,
        data: app
      }))
    ].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(skip, skip + limitNum);

    res.status(200).json({
      success: true,
      data: activities,
      pagination: {
        currentPage: pageNum,
        limit: limitNum,
        total: activities.length
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des logs:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors de la récupération des logs'
    });
  }
});

// Route pour les actions en lot
router.post('/bulk-actions', async (req, res) => {
  try {
    const { action, type, ids } = req.body;

    if (!action || !type || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Action, type et IDs sont requis'
      });
    }

    let result = {};

    switch (type) {
      case 'users':
        const { User } = await import('../models/User.js');

        if (action === 'activate') {
          result = await User.updateMany(
            { _id: { $in: ids } },
            { isActive: true }
          );
        } else if (action === 'deactivate') {
          // Empêcher la désactivation de son propre compte
          const filteredIds = ids.filter(id => id !== req.user.id);
          result = await User.updateMany(
            { _id: { $in: filteredIds } },
            { isActive: false }
          );
        } else if (action === 'delete') {
          // Empêcher la suppression de son propre compte
          const filteredIds = ids.filter(id => id !== req.user.id);
          result = await User.deleteMany({ _id: { $in: filteredIds } });
        }
        break;

      case 'jobs':
        const { Job } = await import('../models/Job.js');

        if (action === 'activate') {
          result = await Job.updateMany(
            { _id: { $in: ids } },
            { status: 'active' }
          );
        } else if (action === 'deactivate') {
          result = await Job.updateMany(
            { _id: { $in: ids } },
            { status: 'paused' }
          );
        } else if (action === 'close') {
          result = await Job.updateMany(
            { _id: { $in: ids } },
            { status: 'closed' }
          );
        }
        break;

      default:
        return res.status(400).json({
          success: false,
          message: 'Type non supporté'
        });
    }

    res.status(200).json({
      success: true,
      message: `Action ${action} appliquée à ${result.modifiedCount || result.deletedCount || 0} élément(s)`,
      result
    });
  } catch (error) {
    console.error('Erreur lors de l\'action en lot:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors de l\'action en lot'
    });
  }
});

export default router;

