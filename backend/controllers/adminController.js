import User from '../models/User.js';
import Job from '../models/Job.js';
import Application from '../models/Application.js';

// @desc    Obtenir le tableau de bord administrateur
// @route   GET /api/admin/dashboard
// @access  Private (Admin only)
export const getAdminDashboard = async (req, res) => {
  try {
    // Statistiques générales
    const totalUsers = await User.countDocuments();
    const totalJobs = await Job.countDocuments();
    const totalApplications = await Application.countDocuments();

    // Statistiques par rôle
    const candidatesCount = await User.countDocuments({ role: 'candidate' });
    const recruitersCount = await User.countDocuments({ role: 'recruiter' });
    const adminsCount = await User.countDocuments({ role: 'admin' });

    // Statistiques des offres
    const activeJobs = await Job.countDocuments({ status: 'active' });
    const draftJobs = await Job.countDocuments({ status: 'draft' });
    const closedJobs = await Job.countDocuments({ status: 'closed' });

    // Statistiques des candidatures
    const pendingApplications = await Application.countDocuments({ status: 'pending' });
    const acceptedApplications = await Application.countDocuments({ status: 'accepted' });
    const rejectedApplications = await Application.countDocuments({ status: 'rejected' });

    // Utilisateurs actifs (connectés dans les 30 derniers jours)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const activeUsers = await User.countDocuments({
      lastLogin: { $gte: thirtyDaysAgo }
    });

    // Nouveaux utilisateurs cette semaine
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    const newUsersThisWeek = await User.countDocuments({
      createdAt: { $gte: oneWeekAgo }
    });

    // Nouvelles offres cette semaine
    const newJobsThisWeek = await Job.countDocuments({
      createdAt: { $gte: oneWeekAgo }
    });

    // Nouvelles candidatures cette semaine
    const newApplicationsThisWeek = await Application.countDocuments({
      createdAt: { $gte: oneWeekAgo }
    });

    // Top 5 des entreprises par nombre d'offres
    const topCompanies = await Job.aggregate([
      { $match: { status: 'active' } },
      { $group: { _id: '$company', jobCount: { $sum: 1 } } },
      { $sort: { jobCount: -1 } },
      { $limit: 5 }
    ]);

    // Top 5 des compétences les plus demandées
    const topSkills = await Job.aggregate([
      { $match: { status: 'active' } },
      { $unwind: '$skills' },
      { $group: { _id: '$skills', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    // Statistiques mensuelles (derniers 6 mois)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const monthlyUserStats = await User.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          users: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    const monthlyJobStats = await Job.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          jobs: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    const monthlyApplicationStats = await Application.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          applications: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    res.status(200).json({
      success: true,
      dashboard: {
        overview: {
          totalUsers,
          totalJobs,
          totalApplications,
          activeUsers,
          newUsersThisWeek,
          newJobsThisWeek,
          newApplicationsThisWeek
        },
        users: {
          total: totalUsers,
          candidates: candidatesCount,
          recruiters: recruitersCount,
          admins: adminsCount,
          active: activeUsers
        },
        jobs: {
          total: totalJobs,
          active: activeJobs,
          draft: draftJobs,
          closed: closedJobs
        },
        applications: {
          total: totalApplications,
          pending: pendingApplications,
          accepted: acceptedApplications,
          rejected: rejectedApplications
        },
        insights: {
          topCompanies,
          topSkills
        },
        trends: {
          users: monthlyUserStats,
          jobs: monthlyJobStats,
          applications: monthlyApplicationStats
        }
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération du dashboard admin:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors de la récupération du dashboard'
    });
  }
};

// @desc    Obtenir tous les utilisateurs avec filtres et pagination
// @route   GET /api/admin/users
// @access  Private (Admin only)
export const getAllUsers = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      role,
      isActive,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    // Construction du filtre
    const filter = {};

    if (role) {
      filter.role = role;
    }

    if (isActive !== undefined) {
      filter.isActive = isActive === 'true';
    }

    if (search) {
      filter.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { company: { $regex: search, $options: 'i' } }
      ];
    }

    // Configuration de la pagination
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    // Configuration du tri
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

    // Exécution de la requête
    const users = await User.find(filter)
      .select('-password')
      .sort(sortOptions)
      .skip(skip)
      .limit(limitNum)
      .lean();

    // Compter le total
    const total = await User.countDocuments(filter);

    // Calculer les informations de pagination
    const totalPages = Math.ceil(total / limitNum);

    res.status(200).json({
      success: true,
      data: users,
      pagination: {
        currentPage: pageNum,
        totalPages,
        totalUsers: total,
        hasNextPage: pageNum < totalPages,
        hasPrevPage: pageNum > 1,
        limit: limitNum
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des utilisateurs:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors de la récupération des utilisateurs'
    });
  }
};

// @desc    Obtenir un utilisateur par ID
// @route   GET /api/admin/users/:id
// @access  Private (Admin only)
export const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Utilisateur non trouvé'
      });
    }

    // Statistiques supplémentaires selon le rôle
    let additionalStats = {};

    if (user.role === 'candidate') {
      const applicationCount = await Application.countDocuments({ candidateId: user._id });
      const acceptedApplications = await Application.countDocuments({
        candidateId: user._id,
        status: 'accepted'
      });

      additionalStats = {
        totalApplications: applicationCount,
        acceptedApplications,
        successRate: applicationCount > 0 ? ((acceptedApplications / applicationCount) * 100).toFixed(1) : 0
      };
    } else if (user.role === 'recruiter') {
      const jobCount = await Job.countDocuments({ recruiterId: user._id });
      const activeJobs = await Job.countDocuments({ recruiterId: user._id, status: 'active' });
      const jobIds = await Job.find({ recruiterId: user._id }).distinct('_id');
      const totalApplications = await Application.countDocuments({ jobId: { $in: jobIds } });

      additionalStats = {
        totalJobs: jobCount,
        activeJobs,
        totalApplicationsReceived: totalApplications
      };
    }

    res.status(200).json({
      success: true,
      data: {
        ...user.toObject(),
        stats: additionalStats
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération de l\'utilisateur:', error);

    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'ID utilisateur invalide'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors de la récupération de l\'utilisateur'
    });
  }
};

// @desc    Mettre à jour un utilisateur
// @route   PUT /api/admin/users/:id
// @access  Private (Admin only)
export const updateUser = async (req, res) => {
  try {
    const allowedFields = [
      'firstName', 'lastName', 'email', 'phone', 'role', 'isActive',
      'skills', 'experience', 'education', 'company', 'companyDescription'
    ];

    const updates = {};

    // Filtrer les champs autorisés
    Object.keys(req.body).forEach(key => {
      if (allowedFields.includes(key)) {
        updates[key] = req.body[key];
      }
    });

    // Empêcher la modification de son propre statut actif
    if (req.params.id === req.user.id && updates.hasOwnProperty('isActive')) {
      delete updates.isActive;
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      updates,
      {
        new: true,
        runValidators: true
      }
    ).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Utilisateur non trouvé'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Utilisateur mis à jour avec succès',
      data: user
    });
  } catch (error) {
    console.error('Erreur lors de la mise à jour de l\'utilisateur:', error);

    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'ID utilisateur invalide'
      });
    }

    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: 'Erreurs de validation',
        errors: messages
      });
    }

    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'Un utilisateur avec cet email existe déjà'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors de la mise à jour de l\'utilisateur'
    });
  }
};

// @desc    Supprimer un utilisateur
// @route   DELETE /api/admin/users/:id
// @access  Private (Admin only)
export const deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Utilisateur non trouvé'
      });
    }

    // Empêcher la suppression de son propre compte
    if (req.params.id === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'Vous ne pouvez pas supprimer votre propre compte'
      });
    }

    // Supprimer les données associées selon le rôle
    if (user.role === 'candidate') {
      // Supprimer toutes les candidatures du candidat
      await Application.deleteMany({ candidateId: req.params.id });
    } else if (user.role === 'recruiter') {
      // Supprimer toutes les offres et candidatures associées
      const jobIds = await Job.find({ recruiterId: req.params.id }).distinct('_id');
      await Application.deleteMany({ jobId: { $in: jobIds } });
      await Job.deleteMany({ recruiterId: req.params.id });
    }

    // Supprimer l'utilisateur
    await User.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Utilisateur supprimé avec succès'
    });
  } catch (error) {
    console.error('Erreur lors de la suppression de l\'utilisateur:', error);

    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'ID utilisateur invalide'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors de la suppression de l\'utilisateur'
    });
  }
};

// @desc    Obtenir toutes les offres d'emploi (admin)
// @route   GET /api/admin/jobs
// @access  Private (Admin only)
export const getAllJobs = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      status,
      company,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    // Construction du filtre
    const filter = {};

    if (status) {
      filter.status = status;
    }

    if (company) {
      filter.company = { $regex: company, $options: 'i' };
    }

    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { company: { $regex: search, $options: 'i' } },
        { location: { $regex: search, $options: 'i' } }
      ];
    }

    // Configuration de la pagination
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    // Configuration du tri
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

    // Exécution de la requête
    const jobs = await Job.find(filter)
      .populate('recruiterId', 'firstName lastName email company')
      .sort(sortOptions)
      .skip(skip)
      .limit(limitNum)
      .lean();

    // Compter le total
    const total = await Job.countDocuments(filter);

    // Calculer les informations de pagination
    const totalPages = Math.ceil(total / limitNum);

    res.status(200).json({
      success: true,
      data: jobs,
      pagination: {
        currentPage: pageNum,
        totalPages,
        totalJobs: total,
        hasNextPage: pageNum < totalPages,
        hasPrevPage: pageNum > 1,
        limit: limitNum
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des offres:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors de la récupération des offres'
    });
  }
};

// @desc    Obtenir toutes les candidatures (admin)
// @route   GET /api/admin/applications
// @access  Private (Admin only)
export const getAllApplications = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      status,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    // Construction du filtre
    const filter = {};

    if (status) {
      filter.status = status;
    }

    // Configuration de la pagination
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    // Configuration du tri
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

    // Exécution de la requête avec recherche
    let query = Application.find(filter)
      .populate('jobId', 'title company location')
      .populate('candidateId', 'firstName lastName email')
      .sort(sortOptions)
      .skip(skip)
      .limit(limitNum);

    // Ajouter la recherche si spécifiée
    if (search) {
      // Pour la recherche, nous devons d'abord populer puis filtrer
      const applications = await Application.find(filter)
        .populate('jobId', 'title company location')
        .populate('candidateId', 'firstName lastName email')
        .lean();

      const filteredApplications = applications.filter(app => {
        const searchLower = search.toLowerCase();
        return (
          app.jobId?.title?.toLowerCase().includes(searchLower) ||
          app.jobId?.company?.toLowerCase().includes(searchLower) ||
          app.candidateId?.firstName?.toLowerCase().includes(searchLower) ||
          app.candidateId?.lastName?.toLowerCase().includes(searchLower) ||
          app.candidateId?.email?.toLowerCase().includes(searchLower)
        );
      });

      const total = filteredApplications.length;
      const paginatedApplications = filteredApplications
        .sort((a, b) => {
          const aValue = a[sortBy];
          const bValue = b[sortBy];
          return sortOrder === 'desc' ?
            (bValue > aValue ? 1 : -1) :
            (aValue > bValue ? 1 : -1);
        })
        .slice(skip, skip + limitNum);

      return res.status(200).json({
        success: true,
        data: paginatedApplications,
        pagination: {
          currentPage: pageNum,
          totalPages: Math.ceil(total / limitNum),
          totalApplications: total,
          hasNextPage: pageNum < Math.ceil(total / limitNum),
          hasPrevPage: pageNum > 1,
          limit: limitNum
        }
      });
    }

    const applications = await query.lean();
    const total = await Application.countDocuments(filter);

    res.status(200).json({
      success: true,
      data: applications,
      pagination: {
        currentPage: pageNum,
        totalPages: Math.ceil(total / limitNum),
        totalApplications: total,
        hasNextPage: pageNum < Math.ceil(total / limitNum),
        hasPrevPage: pageNum > 1,
        limit: limitNum
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des candidatures:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors de la récupération des candidatures'
    });
  }
};

// @desc    Obtenir les statistiques système
// @route   GET /api/admin/system-stats
// @access  Private (Admin only)
export const getSystemStats = async (req, res) => {
  try {
    // Statistiques de performance
    const dbStats = {
      collections: {
        users: await User.estimatedDocumentCount(),
        jobs: await Job.estimatedDocumentCount(),
        applications: await Application.estimatedDocumentCount()
      }
    };

    // Statistiques d'activité récente (dernières 24h)
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    const recentActivity = {
      newUsers: await User.countDocuments({ createdAt: { $gte: yesterday } }),
      newJobs: await Job.countDocuments({ createdAt: { $gte: yesterday } }),
      newApplications: await Application.countDocuments({ createdAt: { $gte: yesterday } }),
      activeUsers: await User.countDocuments({ lastLogin: { $gte: yesterday } })
    };

    // Statistiques de santé du système
    const healthStats = {
      activeJobs: await Job.countDocuments({ status: 'active' }),
      expiredJobs: await Job.countDocuments({
        applicationDeadline: { $lt: new Date() },
        status: 'active'
      }),
      pendingApplications: await Application.countDocuments({ status: 'pending' }),
      inactiveUsers: await User.countDocuments({ isActive: false })
    };

    res.status(200).json({
      success: true,
      systemStats: {
        database: dbStats,
        recentActivity,
        health: healthStats,
        timestamp: new Date()
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des statistiques système:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors de la récupération des statistiques système'
    });
  }
};


// @desc    Créer un nouvel utilisateur (admin)
// @route   POST /api/admin/users
// @access  Private (Admin only)
export const createUser = async (req, res) => {
  try {
    const { firstName, lastName, email, password, role, company } = req.body;

    // Validation basique
    if (!firstName || !lastName || !email || !password || !role) {
      return res.status(400).json({
        success: false,
        message: 'Tous les champs obligatoires sont requis'
      });
    }

    // Vérifier si l'utilisateur existe déjà
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Un utilisateur avec cet email existe déjà'
      });
    }

    // Créer l'utilisateur
    const userData = {
      firstName,
      lastName,
      email,
      password,
      role,
      isActive: true,
      emailVerified: true // Admin-created users are verified by default
    };

    if (role === 'recruiter' && company) {
      userData.company = company;
    }

    const user = await User.create(userData);

    res.status(201).json({
      success: true,
      message: 'Utilisateur créé avec succès',
      data: user
    });
  } catch (error) {
    console.error('Erreur lors de la création de l\'utilisateur:', error);
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'Cet email est déjà utilisé'
      });
    }
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: 'Erreur de validation',
        errors: messages
      });
    }
    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors de la création de l\'utilisateur'
    });
  }
};

// @desc    Modérer une offre d'emploi (approuver ou rejeter)
// @route   PUT /api/admin/jobs/:id/moderate
// @access  Private (Admin only)
export const moderateJob = async (req, res) => {
  try {
    const { id } = req.params;
    const { action, comment } = req.body;

    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({
        success: false,
        message: 'Action invalide. Utilisez "approve" ou "reject"'
      });
    }

    const job = await Job.findById(id);
    if (!job) {
      return res.status(404).json({ success: false, message: 'Offre non trouvée' });
    }

    job.moderationStatus = action === 'approve' ? 'approved' : 'rejected';
    job.moderationComment = comment || '';
    job.moderatedBy = req.user.id;
    job.moderatedAt = new Date();

    // Si rejetée, passer en statut draft pour que le recruteur puisse la corriger
    if (action === 'reject') {
      job.status = 'draft';
    }

    await job.save();

    // Créer une notification pour le recruteur
    const Notification = (await import('../models/Notification.js')).default;
    await Notification.create({
      recipient: job.recruiterId,
      type: 'system',
      title: action === 'approve' ? 'Offre approuvée' : 'Offre rejetée',
      message: action === 'approve'
        ? `Votre offre "${job.title}" a été approuvée et est maintenant visible.`
        : `Votre offre "${job.title}" a été rejetée. ${comment ? 'Raison : ' + comment : ''}`,
      actionUrl: `/recruiter/jobs`,
      priority: 'high',
      relatedId: job._id
    });

    res.status(200).json({
      success: true,
      message: `Offre ${action === 'approve' ? 'approuvée' : 'rejetée'} avec succès`,
      data: job
    });
  } catch (error) {
    console.error('Erreur modération offre:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur lors de la modération' });
  }
};
