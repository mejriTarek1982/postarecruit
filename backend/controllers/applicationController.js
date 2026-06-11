import Application from '../models/Application.js';
import Job from '../models/Job.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';

// @desc    Créer une nouvelle candidature
// @route   POST /api/applications
// @access  Private (Candidate only)
export const createApplication = async (req, res) => {
  try {
    const {
      jobId, coverLetter,
      // Champs استمارة الترشح officiels
      nameArabic, cinNumber, dateOfBirth, address, postalCode,
      mobilePhone, preferredWorkLocation, educationLevel, annualAverage
    } = req.body;
    const candidateId = req.user.id;

    // Vérifier si l'offre existe et est active
    const job = await Job.findById(jobId);
    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Offre d\'emploi non trouvée'
      });
    }

    if (job.status !== 'active') {
      return res.status(400).json({
        success: false,
        message: 'Cette offre n\'est plus active'
      });
    }

    // Vérifier si la date limite n'est pas dépassée
    if (job.applicationDeadline && new Date() > job.applicationDeadline) {
      return res.status(400).json({
        success: false,
        message: 'La date limite de candidature est dépassée'
      });
    }

    // Vérifier si le candidat n'a pas déjà postulé
    const existingApplication = await Application.findOne({ jobId, candidateId });
    if (existingApplication) {
      return res.status(400).json({
        success: false,
        message: 'Vous avez déjà postulé pour cette offre'
      });
    }

    // Créer la candidature
    const candidate = await User.findById(candidateId);

    // Helper: construire URL depuis path
    const toUrl = (filePath) => {
      if (!filePath) return null;
      return `${req.protocol}://${req.get('host')}/${filePath.replace(/\\/g, '/')}`;
    };

    const applicationData = {
      jobId,
      candidateId,
      coverLetter: coverLetter || '',
      source: 'website',
      // استمارة الترشح — champs officiels البريد التونسي
      nameArabic:           nameArabic || candidate.nameArabic || '',
      cinNumber:            cinNumber  || candidate.cinNumber  || '',
      dateOfBirth:          dateOfBirth || candidate.dateOfBirth || null,
      address:              address    || candidate.address    || '',
      postalCode:           postalCode || candidate.postalCode || '',
      mobilePhone:          mobilePhone || candidate.phone    || '',
      preferredWorkLocation: preferredWorkLocation || 'كامل تراب الجمهورية',
      educationLevel:       educationLevel || candidate.education || '',
      annualAverage:        annualAverage  ? parseFloat(annualAverage) : (candidate.annualAverage || null),
      // Fichiers uploadés
      cinDoc:          req.files?.cinDoc?.[0]           ? toUrl(req.files.cinDoc[0].path) : null,
      gradeReportDoc:  req.files?.gradeReportDoc?.[0]   ? toUrl(req.files.gradeReportDoc[0].path) : null,
      schoolCertDoc:   req.files?.schoolCertDoc?.[0]    ? toUrl(req.files.schoolCertDoc[0].path) : null,
      drivingLicenseDoc: req.files?.drivingLicenseDoc?.[0] ? toUrl(req.files.drivingLicenseDoc[0].path) : null,
      cvFile:          req.files?.cvFile?.[0]           ? toUrl(req.files.cvFile[0].path) : (candidate.resume || null),
    };

    const application = await Application.create(applicationData);

    // Incrémenter le compteur de candidatures de l'offre
    await job.incrementApplications();

    // Notifier le recruteur
    try {
      await Notification.create({
        recipient: job.recruiterId,
        type: 'new_application',
        title: 'Nouvelle candidature',
        message: `${candidate.firstName} ${candidate.lastName} a postulé pour "${job.title}"`,
        actionUrl: `/recruiter/applications?jobId=${job._id}`,
        priority: 'medium',
        relatedId: application._id
      });
    } catch (notifError) {
      console.error('Erreur création notification:', notifError);
    }

    // Populer les données pour la réponse
    await application.populate([
      { path: 'jobId', select: 'title company location type' },
      { path: 'candidateId', select: 'firstName lastName email' }
    ]);

    res.status(201).json({
      success: true,
      message: 'Candidature soumise avec succès',
      data: application
    });
  } catch (error) {
    console.error('Erreur lors de la création de la candidature:', error);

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
        message: 'Vous avez déjà postulé pour cette offre'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors de la soumission de la candidature'
    });
  }
};

// @desc    Obtenir les candidatures d'un candidat
// @route   GET /api/applications/candidate/my-applications
// @access  Private (Candidate only)
export const getCandidateApplications = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      status,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    // Construction du filtre
    const filter = { candidateId: req.user.id };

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
    const applications = await Application.find(filter)
      .populate('jobId', 'title company location type salary status')
      .sort(sortOptions)
      .skip(skip)
      .limit(limitNum)
      .lean();

    // Compter le total
    const total = await Application.countDocuments(filter);

    // Calculer les informations de pagination
    const totalPages = Math.ceil(total / limitNum);

    res.status(200).json({
      success: true,
      data: applications,
      pagination: {
        currentPage: pageNum,
        totalPages,
        totalApplications: total,
        hasNextPage: pageNum < totalPages,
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

// @desc    Obtenir les candidatures pour les offres d'un recruteur
// @route   GET /api/applications/recruiter/received
// @access  Private (Recruiter only)
export const getRecruiterApplications = async (req, res) => {
  try {
    const {
      page = 1, limit = 12,
      status, jobId, search,
      sortBy = 'createdAt', sortOrder = 'desc'
    } = req.query;

    // 1. IDs des offres du recruteur (lean — pas besoin d'objet Mongoose)
    const recruiterJobIds = await Job.find({ recruiterId: req.user.id }).distinct('_id');
    if (recruiterJobIds.length === 0) {
      return res.status(200).json({
        success: true, data: [], statusCounts: {},
        pagination: { currentPage: 1, totalPages: 0, totalApplications: 0, hasNextPage: false, hasPrevPage: false }
      });
    }

    // 2. Filtre de base
    const filter = { jobId: { $in: recruiterJobIds } };
    if (status) filter.status = status;
    if (jobId)  filter.jobId  = jobId;

    // 3. Recherche texte sur le candidat (via lookup)
    //    On fait un pipeline agrégat si search est présent, sinon find classique
    const pageNum  = Math.max(1, parseInt(page));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit)));
    const skip     = (pageNum - 1) * limitNum;
    const sortOpt  = { [sortBy]: sortOrder === 'desc' ? -1 : 1 };

    let applications, total;

    if (search && search.trim()) {
      // Pipeline avec $lookup pour filtrer sur le nom/email du candidat
      const q = search.trim();
      const searchRegex = new RegExp(q, 'i');

      const pipeline = [
        { $match: filter },
        {
          $lookup: {
            from: 'users',
            localField: 'candidateId',
            foreignField: '_id',
            as: 'candidateId',
            pipeline: [{ $project: { firstName:1, lastName:1, email:1, phone:1, skills:1 } }]
          }
        },
        { $unwind: { path: '$candidateId', preserveNullAndEmptyArrays: true } },
        {
          $lookup: {
            from: 'jobs',
            localField: 'jobId',
            foreignField: '_id',
            as: 'jobId',
            pipeline: [{ $project: { title:1, company:1, location:1, type:1 } }]
          }
        },
        { $unwind: { path: '$jobId', preserveNullAndEmptyArrays: true } },
        {
          $match: {
            $or: [
              { 'candidateId.firstName': searchRegex },
              { 'candidateId.lastName':  searchRegex },
              { 'candidateId.email':     searchRegex },
              { 'jobId.title':           searchRegex },
            ]
          }
        },
        { $sort: sortOpt },
        {
          $facet: {
            data:  [{ $skip: skip }, { $limit: limitNum }],
            total: [{ $count: 'count' }]
          }
        }
      ];

      const [result] = await Application.aggregate(pipeline);
      applications = result.data || [];
      total = result.total[0]?.count || 0;
    } else {
      // Requête classique optimisée avec .lean()
      [applications, total] = await Promise.all([
        Application.find(filter)
          .populate('jobId',       'title company location type')
          .populate('candidateId', 'firstName lastName email phone skills')
          .sort(sortOpt)
          .skip(skip)
          .limit(limitNum)
          .lean(),
        Application.countDocuments(filter)
      ]);
    }

    // 4. Compter par statut en une seule requête aggregate
    const countsAgg = await Application.aggregate([
      { $match: { jobId: { $in: recruiterJobIds } } },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);
    const statusCounts = { all: 0 };
    countsAgg.forEach(({ _id, count }) => {
      statusCounts[_id] = count;
      statusCounts.all += count;
    });

    const totalPages = Math.ceil(total / limitNum);
    return res.status(200).json({
      success: true,
      data: applications,
      statusCounts,
      pagination: {
        currentPage: pageNum,
        totalPages,
        totalApplications: total,
        hasNextPage: pageNum < totalPages,
        hasPrevPage: pageNum > 1,
        limit: limitNum
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des candidatures:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur lors de la récupération des candidatures' });
  }
};

// @desc    Obtenir une candidature par ID
// @route   GET /api/applications/:id
// @access  Private (Owner or Recruiter of the job)
export const getApplicationById = async (req, res) => {
  try {
    const application = await Application.findById(req.params.id)
      .populate('jobId')
      .populate('candidateId', '-password');

    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Candidature non trouvée'
      });
    }

    // Vérifier les permissions
    const isCandidate = req.user.id === application.candidateId._id.toString();
    const isRecruiter = req.user.id === application.jobId.recruiterId.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isCandidate && !isRecruiter && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Accès refusé'
      });
    }

    // Marquer comme lu si c'est le recruteur qui consulte
    if (isRecruiter && !application.isRead) {
      await application.markAsRead(req.user.id);
    }

    res.status(200).json({
      success: true,
      data: application
    });
  } catch (error) {
    console.error('Erreur lors de la récupération de la candidature:', error);

    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'ID de candidature invalide'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors de la récupération de la candidature'
    });
  }
};

// @desc    Mettre à jour le statut d'une candidature
// @route   PUT /api/applications/:id/status
// @access  Private (Recruiter of the job or Admin)
export const updateApplicationStatus = async (req, res) => {
  try {
    const { status, note, rating, interviewDate, recruiterNotes } = req.body;

    const application = await Application.findById(req.params.id)
      .populate('jobId');

    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Candidature non trouvée'
      });
    }

    // Vérifier les permissions
    const isRecruiter = req.user.id === application.jobId.recruiterId.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isRecruiter && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Accès refusé. Seul le recruteur ou un admin peut modifier le statut.'
      });
    }

    // Vérifier si la candidature peut être modifiée
    if (!application.canBeModified() && req.user.role !== 'admin') {
      return res.status(400).json({
        success: false,
        message: 'Cette candidature ne peut plus être modifiée'
      });
    }

    // Mettre à jour les champs
    const updates = {};

    if (status) {
      updates.status = status;
    }

    if (rating) {
      updates.rating = rating;
    }

    if (interviewDate) {
      updates.interviewDate = new Date(interviewDate);
    }

    if (recruiterNotes) {
      updates.recruiterNotes = recruiterNotes;
    }

    // Changer le statut avec note dans la timeline
    if (status) {
      await application.changeStatus(status, note, req.user.id);
    } else {
      // Mise à jour simple sans changement de statut
      Object.assign(application, updates);
      await application.save();
    }

    // Notifier le candidat si le statut a changé
    if (status) {
      try {
        let title = 'Mise à jour de votre candidature';
        let message = `Le statut de votre candidature pour "${application.jobId.title}" a changé pour : ${status}`;

        if (status === 'accepted') {
          title = 'Candidature Acceptée !';
          message = `Félicitations ! Votre candidature pour "${application.jobId.title}" a été acceptée.`;
        } else if (status === 'rejected') {
          title = 'Candidature Refusée';
          message = `Votre candidature pour "${application.jobId.title}" n'a pas été retenue.`;
        }

        await Notification.create({
          recipient: application.candidateId,
          type: 'application_status',
          title: title,
          message: message,
          actionUrl: `/candidate/applications`,
          priority: status === 'accepted' ? 'high' : 'medium',
          relatedId: application._id
        });
      } catch (notifError) {
        console.error('Erreur création notification:', notifError);
      }
    }

    // Populer pour la réponse
    await application.populate([
      { path: 'jobId', select: 'title company' },
      { path: 'candidateId', select: 'firstName lastName email' }
    ]);

    res.status(200).json({
      success: true,
      message: 'Candidature mise à jour avec succès',
      data: application
    });
  } catch (error) {
    console.error('Erreur lors de la mise à jour de la candidature:', error);

    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'ID de candidature invalide'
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
      message: 'Erreur serveur lors de la mise à jour de la candidature'
    });
  }
};

// @desc    Retirer une candidature
// @route   PUT /api/applications/:id/withdraw
// @access  Private (Candidate owner only)
export const withdrawApplication = async (req, res) => {
  try {
    const application = await Application.findById(req.params.id);

    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Candidature non trouvée'
      });
    }

    // Vérifier si c'est le candidat propriétaire
    if (application.candidateId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Accès refusé. Vous ne pouvez retirer que vos propres candidatures.'
      });
    }

    // Vérifier si la candidature peut être retirée
    if (['accepted', 'rejected', 'withdrawn'].includes(application.status)) {
      return res.status(400).json({
        success: false,
        message: 'Cette candidature ne peut plus être retirée'
      });
    }

    // Changer le statut vers "withdrawn"
    await application.changeStatus('withdrawn', 'Candidature retirée par le candidat', req.user.id);

    // Décrémenter le compteur de candidatures de l'offre
    const job = await Job.findById(application.jobId);
    if (job) {
      await job.decrementApplications();

      // Notifier le recruteur du retrait
      try {
        const candidate = await User.findById(req.user.id);
        await Notification.create({
          recipient: job.recruiterId,
          type: 'application_status',
          title: 'Candidature retirée',
          message: `${candidate.firstName} ${candidate.lastName} a retiré sa candidature pour "${job.title}"`,
          actionUrl: `/recruiter/applications?jobId=${job._id}`,
          priority: 'low',
          relatedId: application._id
        });
      } catch (notifError) {
        console.error('Erreur création notification:', notifError);
      }
    }

    res.status(200).json({
      success: true,
      message: 'Candidature retirée avec succès'
    });
  } catch (error) {
    console.error('Erreur lors du retrait de la candidature:', error);

    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'ID de candidature invalide'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors du retrait de la candidature'
    });
  }
};

// @desc    Obtenir les statistiques des candidatures d'un candidat
// @route   GET /api/applications/candidate/stats
// @access  Private (Candidate only)
export const getCandidateApplicationStats = async (req, res) => {
  try {
    const candidateId = req.user._id;

    // Un seul aggregate pour tous les compteurs
    const [stats] = await Application.aggregate([
      { $match: { candidateId } },
      {
        $facet: {
          byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
          total:    [{ $count: 'count' }],
          recent:   [
            { $sort: { createdAt: -1 } },
            { $limit: 5 },
            { $lookup: { from: 'jobs', localField: 'jobId', foreignField: '_id', as: 'jobId', pipeline:[{$project:{title:1,company:1,location:1}}] } },
            { $unwind: { path: '$jobId', preserveNullAndEmptyArrays: true } }
          ]
        }
      }
    ]);

    const total = stats.total[0]?.count || 0;
    const byStatus = {};
    (stats.byStatus || []).forEach(({ _id, count }) => { byStatus[_id] = count; });
    const accepted = byStatus['accepted'] || 0;

    return res.status(200).json({
      success: true,
      stats: {
        total,
        byStatus,
        recentApplications: stats.recent || [],
        successRate: total > 0 ? ((accepted / total) * 100).toFixed(1) : 0
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des statistiques:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur lors de la récupération des statistiques' });
  }
};

// @desc    Obtenir les statistiques des candidatures d'un recruteur
// @route   GET /api/applications/recruiter/stats
// @access  Private (Recruiter only)
export const getRecruiterApplicationStats = async (req, res) => {
  try {
    const recruiterId = req.user.id;
    const recruiterJobIds = await Job.find({ recruiterId }).distinct('_id');

    if (recruiterJobIds.length === 0) {
      return res.status(200).json({ success: true, stats: { total: 0, byStatus: {}, recentApplications: [], monthlyStats: [] } });
    }

    const baseMatch = { jobId: { $in: recruiterJobIds } };

    // Un seul aggregate pour tout calculer
    const [stats] = await Application.aggregate([
      { $match: baseMatch },
      {
        $facet: {
          byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
          total:    [{ $count: 'count' }],
          unread:   [{ $match: { isRead: false } }, { $count: 'count' }],
          recent: [
            { $match: { isRead: false } },
            { $sort: { createdAt: -1 } },
            { $limit: 10 },
            { $lookup: { from: 'jobs',  localField: 'jobId',       foreignField: '_id', as: 'jobId',       pipeline:[{$project:{title:1}}] } },
            { $lookup: { from: 'users', localField: 'candidateId', foreignField: '_id', as: 'candidateId', pipeline:[{$project:{firstName:1,lastName:1}}] } },
            { $unwind: { path: '$jobId',       preserveNullAndEmptyArrays: true } },
            { $unwind: { path: '$candidateId', preserveNullAndEmptyArrays: true } },
          ]
        }
      }
    ]);

    const total = stats.total[0]?.count || 0;
    const byStatus = {};
    (stats.byStatus || []).forEach(({ _id, count }) => { byStatus[_id] = count; });

    return res.status(200).json({
      success: true,
      stats: {
        total,
        unread: stats.unread[0]?.count || 0,
        byStatus,
        recentApplications: stats.recent || [],
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des statistiques:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur lors de la récupération des statistiques' });
  }
};

// @desc    Marquer toutes les candidatures comme lues
// @route   PUT /api/applications/recruiter/mark-all-read
// @access  Private (Recruiter only)
export const markAllApplicationsAsRead = async (req, res) => {
  try {
    const recruiterId = req.user.id;

    // Obtenir les IDs des offres du recruteur
    const recruiterJobIds = await Job.find({ recruiterId }).distinct('_id');

    // Marquer toutes les candidatures non lues comme lues
    const result = await Application.updateMany(
      {
        jobId: { $in: recruiterJobIds },
        isRead: false
      },
      {
        isRead: true,
        readAt: new Date(),
        readBy: req.user._id
      }
    );

    res.status(200).json({
      success: true,
      message: `${result.modifiedCount} candidatures marquées comme lues`
    });
  } catch (error) {
    console.error('Erreur lors du marquage des candidatures:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors du marquage des candidatures'
    });
  }
};

