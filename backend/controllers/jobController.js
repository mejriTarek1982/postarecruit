import Job from '../models/Job.js';
import Application from '../models/Application.js';
import User from '../models/User.js';

// @desc    Obtenir toutes les offres d'emploi avec filtres et pagination
// @route   GET /api/jobs
// @access  Public
export const getJobs = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      q,
      location,
      type,
      experience,
      remote,
      salaryMin,
      salaryMax,
      skills,
      company,
      featured,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    // Construction du filtre de recherche
    const filter = { status: 'active', moderationStatus: 'approved' };

    // Recherche textuelle
    if (q) {
      filter.$text = { $search: q };
    }

    // Filtres spécifiques
    if (location) {
      filter.location = { $regex: location, $options: 'i' };
    }

    if (type) {
      filter.type = type;
    }

    if (experience) {
      filter.experience = experience;
    }

    if (remote) {
      filter.remote = remote;
    }

    if (company) {
      filter.company = { $regex: company, $options: 'i' };
    }

    if (featured === 'true') {
      filter.featured = true;
    }

    // Filtres de salaire
    if (salaryMin || salaryMax) {
      filter.$or = [];
      
      if (salaryMin) {
        filter.$or.push({ salaryMin: { $gte: parseInt(salaryMin) } });
      }
      
      if (salaryMax) {
        filter.$or.push({ salaryMax: { $lte: parseInt(salaryMax) } });
      }
    }

    // Filtre par compétences
    if (skills) {
      const skillsArray = Array.isArray(skills) ? skills : skills.split(',');
      filter.skills = { $in: skillsArray.map(skill => new RegExp(skill, 'i')) };
    }

    // Configuration de la pagination
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    // Configuration du tri
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

    // Si recherche textuelle, ajouter le score de pertinence
    if (q) {
      sortOptions.score = { $meta: 'textScore' };
    }

    // Exécution de la requête
    const jobs = await Job.find(filter)
      .populate('recruiterId', 'firstName lastName company')
      .sort(sortOptions)
      .skip(skip)
      .limit(limitNum)
      .lean();

    // Compter le total pour la pagination
    const total = await Job.countDocuments(filter);

    // Calculer les informations de pagination
    const totalPages = Math.ceil(total / limitNum);
    const hasNextPage = pageNum < totalPages;
    const hasPrevPage = pageNum > 1;

    res.status(200).json({
      success: true,
      data: jobs,
      pagination: {
        currentPage: pageNum,
        totalPages,
        totalJobs: total,
        hasNextPage,
        hasPrevPage,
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

// @desc    Obtenir une offre d'emploi par ID
// @route   GET /api/jobs/:id
// @access  Public
export const getJobById = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id)
      .populate('recruiterId', 'firstName lastName company companyDescription email phone');

    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Offre d\'emploi non trouvée'
      });
    }

    // Incrémenter le nombre de vues
    await job.incrementViews();

    res.status(200).json({
      success: true,
      data: job
    });
  } catch (error) {
    console.error('Erreur lors de la récupération de l\'offre:', error);
    
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'ID d\'offre invalide'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors de la récupération de l\'offre'
    });
  }
};

// @desc    Créer une nouvelle offre d'emploi
// @route   POST /api/jobs
// @access  Private (Recruiter only)
export const createJob = async (req, res) => {
  try {
    // Ajouter l'ID du recruteur
    req.body.recruiterId = req.user.id;

    // Si pas de company spécifiée, utiliser celle du recruteur
    if (!req.body.company && req.user.company) {
      req.body.company = req.user.company;
    }

    // Les nouvelles offres passent en attente de modération
    req.body.moderationStatus = 'pending';

    const job = await Job.create(req.body);

    // Populer les informations du recruteur
    await job.populate('recruiterId', 'firstName lastName company');

    res.status(201).json({
      success: true,
      message: 'Offre d\'emploi créée avec succès',
      data: job
    });
  } catch (error) {
    console.error('Erreur lors de la création de l\'offre:', error);
    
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
      message: 'Erreur serveur lors de la création de l\'offre'
    });
  }
};

// @desc    Mettre à jour une offre d'emploi
// @route   PUT /api/jobs/:id
// @access  Private (Recruiter owner or Admin)
export const updateJob = async (req, res) => {
  try {
    let job = await Job.findById(req.params.id);

    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Offre d\'emploi non trouvée'
      });
    }

    // Vérifier si l'utilisateur est propriétaire ou admin
    if (job.recruiterId.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Accès refusé. Vous ne pouvez modifier que vos propres offres.'
      });
    }

    // Champs non modifiables par les recruteurs
    const restrictedFields = ['recruiterId', 'views', 'applicationsCount'];
    if (req.user.role !== 'admin') {
      restrictedFields.forEach(field => {
        delete req.body[field];
      });
    }

    job = await Job.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true
      }
    ).populate('recruiterId', 'firstName lastName company');

    res.status(200).json({
      success: true,
      message: 'Offre d\'emploi mise à jour avec succès',
      data: job
    });
  } catch (error) {
    console.error('Erreur lors de la mise à jour de l\'offre:', error);
    
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'ID d\'offre invalide'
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

    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors de la mise à jour de l\'offre'
    });
  }
};

// @desc    Supprimer une offre d'emploi
// @route   DELETE /api/jobs/:id
// @access  Private (Recruiter owner or Admin)
export const deleteJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);

    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Offre d\'emploi non trouvée'
      });
    }

    // Vérifier si l'utilisateur est propriétaire ou admin
    if (job.recruiterId.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Accès refusé. Vous ne pouvez supprimer que vos propres offres.'
      });
    }

    // Supprimer toutes les candidatures associées
    await Application.deleteMany({ jobId: req.params.id });

    // Supprimer l'offre
    await Job.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Offre d\'emploi supprimée avec succès'
    });
  } catch (error) {
    console.error('Erreur lors de la suppression de l\'offre:', error);
    
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'ID d\'offre invalide'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors de la suppression de l\'offre'
    });
  }
};

// @desc    Obtenir les offres d'un recruteur
// @route   GET /api/jobs/recruiter/my-jobs
// @access  Private (Recruiter only)
export const getMyJobs = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      status,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    // Construction du filtre
    const filter = { recruiterId: req.user.id };
    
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

    // Exécution de la requête
    const jobs = await Job.find(filter)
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
    console.error('Erreur lors de la récupération des offres du recruteur:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors de la récupération des offres'
    });
  }
};

// @desc    Obtenir les statistiques des offres d'un recruteur
// @route   GET /api/jobs/recruiter/stats
// @access  Private (Recruiter only)
export const getRecruiterJobStats = async (req, res) => {
  try {
    const recruiterId = req.user.id;

    // Statistiques générales
    const totalJobs = await Job.countDocuments({ recruiterId });
    const activeJobs = await Job.countDocuments({ recruiterId, status: 'active' });
    const draftJobs = await Job.countDocuments({ recruiterId, status: 'draft' });
    const closedJobs = await Job.countDocuments({ recruiterId, status: 'closed' });

    // Statistiques des candidatures
    const jobIds = await Job.find({ recruiterId }).distinct('_id');
    const totalApplications = await Application.countDocuments({ jobId: { $in: jobIds } });
    const pendingApplications = await Application.countDocuments({ 
      jobId: { $in: jobIds }, 
      status: 'pending' 
    });

    // Top 5 des offres les plus vues
    const topViewedJobs = await Job.find({ recruiterId })
      .sort({ views: -1 })
      .limit(5)
      .select('title views applicationsCount createdAt')
      .lean();

    // Statistiques par mois (derniers 6 mois)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const monthlyStats = await Job.aggregate([
      {
        $match: {
          recruiterId: req.user._id,
          createdAt: { $gte: sixMonthsAgo }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          jobsCreated: { $sum: 1 },
          totalViews: { $sum: '$views' },
          totalApplications: { $sum: '$applicationsCount' }
        }
      },
      {
        $sort: { '_id.year': 1, '_id.month': 1 }
      }
    ]);

    res.status(200).json({
      success: true,
      stats: {
        jobs: {
          total: totalJobs,
          active: activeJobs,
          draft: draftJobs,
          closed: closedJobs
        },
        applications: {
          total: totalApplications,
          pending: pendingApplications
        },
        topJobs: topViewedJobs,
        monthlyStats
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des statistiques:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors de la récupération des statistiques'
    });
  }
};

// @desc    Obtenir les offres recommandées pour un candidat
// @route   GET /api/jobs/recommendations
// @access  Private (Candidate only)
export const getRecommendedJobs = async (req, res) => {
  try {
    const candidate = await User.findById(req.user.id);
    
    if (!candidate || candidate.role !== 'candidate') {
      return res.status(403).json({
        success: false,
        message: 'Accès réservé aux candidats'
      });
    }

    const { limit = 10 } = req.query;

    // Construction du filtre de recommandation basé sur les compétences
    const filter = { status: 'active', moderationStatus: 'approved' };
    
    if (candidate.skills && candidate.skills.length > 0) {
      filter.skills = { $in: candidate.skills.map(skill => new RegExp(skill, 'i')) };
    }

    // Obtenir les IDs des offres déjà candidatées
    const appliedJobIds = await Application.find({ candidateId: req.user.id })
      .distinct('jobId');
    
    // Exclure les offres déjà candidatées
    if (appliedJobIds.length > 0) {
      filter._id = { $nin: appliedJobIds };
    }

    const recommendedJobs = await Job.find(filter)
      .populate('recruiterId', 'firstName lastName company')
      .sort({ featured: -1, createdAt: -1 })
      .limit(parseInt(limit))
      .lean();

    res.status(200).json({
      success: true,
      data: recommendedJobs,
      message: `${recommendedJobs.length} offres recommandées trouvées`
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des recommandations:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors de la récupération des recommandations'
    });
  }
};

// @desc    Recherche avancée d'offres
// @route   POST /api/jobs/search
// @access  Public
export const advancedSearch = async (req, res) => {
  try {
    const {
      keywords,
      location,
      radius,
      jobTypes,
      experienceLevels,
      salaryRange,
      skills,
      companies,
      remote,
      postedWithin,
      page = 1,
      limit = 10,
      sortBy = 'relevance'
    } = req.body;

    // Construction du filtre complexe
    const filter = { status: 'active' };
    const andConditions = [];

    // Recherche par mots-clés
    if (keywords && keywords.length > 0) {
      const keywordRegex = keywords.map(keyword => new RegExp(keyword, 'i'));
      andConditions.push({
        $or: [
          { title: { $in: keywordRegex } },
          { description: { $in: keywordRegex } },
          { skills: { $in: keywordRegex } }
        ]
      });
    }

    // Filtres multiples
    if (jobTypes && jobTypes.length > 0) {
      andConditions.push({ type: { $in: jobTypes } });
    }

    if (experienceLevels && experienceLevels.length > 0) {
      andConditions.push({ experience: { $in: experienceLevels } });
    }

    if (companies && companies.length > 0) {
      const companyRegex = companies.map(company => new RegExp(company, 'i'));
      andConditions.push({ company: { $in: companyRegex } });
    }

    if (skills && skills.length > 0) {
      andConditions.push({ skills: { $in: skills.map(skill => new RegExp(skill, 'i')) } });
    }

    // Filtre de localisation
    if (location) {
      andConditions.push({ location: { $regex: location, $options: 'i' } });
    }

    // Filtre de télétravail
    if (remote) {
      andConditions.push({ remote: { $in: Array.isArray(remote) ? remote : [remote] } });
    }

    // Filtre de salaire
    if (salaryRange) {
      const salaryConditions = [];
      if (salaryRange.min) {
        salaryConditions.push({ salaryMin: { $gte: salaryRange.min } });
      }
      if (salaryRange.max) {
        salaryConditions.push({ salaryMax: { $lte: salaryRange.max } });
      }
      if (salaryConditions.length > 0) {
        andConditions.push({ $or: salaryConditions });
      }
    }

    // Filtre de date de publication
    if (postedWithin) {
      const dateThreshold = new Date();
      dateThreshold.setDate(dateThreshold.getDate() - postedWithin);
      andConditions.push({ createdAt: { $gte: dateThreshold } });
    }

    // Appliquer les conditions
    if (andConditions.length > 0) {
      filter.$and = andConditions;
    }

    // Configuration du tri
    let sortOptions = {};
    switch (sortBy) {
      case 'date':
        sortOptions = { createdAt: -1 };
        break;
      case 'salary':
        sortOptions = { salaryMax: -1 };
        break;
      case 'company':
        sortOptions = { company: 1 };
        break;
      default:
        sortOptions = { featured: -1, createdAt: -1 };
    }

    // Pagination
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    // Exécution de la requête
    const jobs = await Job.find(filter)
      .populate('recruiterId', 'firstName lastName company')
      .sort(sortOptions)
      .skip(skip)
      .limit(limitNum)
      .lean();

    const total = await Job.countDocuments(filter);

    res.status(200).json({
      success: true,
      data: jobs,
      pagination: {
        currentPage: pageNum,
        totalPages: Math.ceil(total / limitNum),
        totalJobs: total,
        hasNextPage: pageNum < Math.ceil(total / limitNum),
        hasPrevPage: pageNum > 1,
        limit: limitNum
      },
      searchCriteria: req.body
    });
  } catch (error) {
    console.error('Erreur lors de la recherche avancée:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors de la recherche avancée'
    });
  }
};

