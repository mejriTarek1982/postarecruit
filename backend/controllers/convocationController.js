import Convocation  from '../models/Convocation.js';
import Application  from '../models/Application.js';
import Job          from '../models/Job.js';
import User         from '../models/User.js';
import Notification from '../models/Notification.js';
import { sendConvocationEmail } from '../services/emailService.js';

// ─── Helper : créer une notification ──────────────────────────────────────────
const createNotif = async (recipientId, { title, message, type = 'application_status', actionUrl = '/candidate/convocations', priority = 'high', relatedId }) => {
  try {
    await Notification.create({ recipient: recipientId, type, title, message, actionUrl, priority, relatedId });
  } catch (err) {
    console.error('[Convocation] Erreur création notification:', err.message);
  }
};

// ─── POST /api/convocations ────────────────────────────────────────────────────
export const createConvocation = async (req, res) => {
  try {
    const { applicationId, interviewDate, interviewTime, location, type = 'oral_interview', note } = req.body;

    // 1. Vérifier la candidature
    const application = await Application.findById(applicationId).populate('jobId');
    if (!application) {
      return res.status(404).json({ success: false, message: 'Candidature non trouvée' });
    }

    // 2. Vérifier que le recruteur est bien propriétaire de l'offre (sauf admin)
    if (req.user.role === 'recruiter') {
      const job = await Job.findById(application.jobId);
      if (!job || job.recruiterId.toString() !== req.user.id) {
        return res.status(403).json({ success: false, message: "Accès refusé. Cette candidature n'appartient pas à vos offres." });
      }
    }

    // 3. Vérifier qu'une convocation du même type n'existe pas déjà pour cette candidature
    const existing = await Convocation.findOne({ application: applicationId, type });
    if (existing) {
      return res.status(400).json({ success: false, message: `Une convocation de type "${type}" existe déjà pour cette candidature` });
    }

    // 4. Créer la convocation
    // Pour prise_de_fonction, on vérifie si l'application est acceptée
    const allowedStatuses = ['initial_selection', 'written_test', 'oral_test', 'accepted'];
    if (!allowedStatuses.includes(application.status)) {
      return res.status(400).json({ success: false, message: `Statut de candidature invalide pour une convocation (statut actuel: ${application.status})` });
    }

    const convocation = await Convocation.create({
      candidate:     application.candidateId,
      application:   application._id,
      job:           application.jobId._id || application.jobId,
      interviewDate: new Date(interviewDate),
      interviewTime,
      location,
      type,
      note,
      createdBy:     req.user.id,
    });

    // 5. Populate pour la réponse et les emails
    await convocation.populate([
      { path: 'candidate',   select: 'firstName lastName email' },
      { path: 'job',         select: 'title reference' },
      { path: 'application', select: 'status' },
    ]);

    const candidate = convocation.candidate;
    const job       = convocation.job;

    // 6. Créer une notification pour le candidat
    await createNotif(candidate._id, {
      title:    'Convocation à un entretien',
      message:  `Vous avez reçu une convocation pour un entretien concernant l'offre : ${job.title}`,
      type:     'application_status',
      actionUrl: '/candidate/convocations',
      priority: 'high',
      relatedId: convocation._id,
    });

    // Marquer la notification comme envoyée
    convocation.notificationSent = true;

    // 7. Envoyer l'email (non bloquant)
    const emailResult = await sendConvocationEmail({
      candidateName:    `${candidate.firstName} ${candidate.lastName}`,
      candidateEmail:   candidate.email,
      jobTitle:         job.title,
      jobReference:     job.reference || '',
      interviewDate:    convocation.interviewDate,
      interviewTime:    convocation.interviewTime,
      location:         convocation.location,
      convocationType:  convocation.type,
    });

    if (emailResult?.success) {
      convocation.emailSent   = true;
      convocation.emailSentAt = new Date();
    }

    await convocation.save();

    // 8. Optionnel : passer la candidature au statut oral_test si ce n'est pas déjà le cas
    if (application.status !== 'oral_test' && type === 'oral_interview') {
      try {
        await application.changeStatus('oral_test', 'Convoqué à un entretien oral', req.user.id);
      } catch (_) {}
    }
    if (application.status !== 'written_test' && type === 'written_test') {
      try {
        await application.changeStatus('written_test', 'Convoqué au test écrit', req.user.id);
      } catch (_) {}
    }

    return res.status(201).json({
      success: true,
      message: 'Convocation créée et envoyée avec succès',
      data: convocation,
      emailSent: !!emailResult?.success,
    });
  } catch (err) {
    console.error('[createConvocation]', err);
    if (err.code === 11000) {
      return res.status(400).json({ success: false, message: 'Une convocation existe déjà pour cette candidature' });
    }
    if (err.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: 'Données invalides', errors: Object.values(err.errors).map(e => e.message) });
    }
    return res.status(500).json({ success: false, message: 'Erreur serveur lors de la création de la convocation' });
  }
};

// ─── GET /api/convocations/my ─────────────────────────────────────────────────
export const getMyConvocations = async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const filter = { candidate: req.user.id };
    if (status) filter.status = status;

    const pageNum  = parseInt(page);
    const limitNum = parseInt(limit);
    const skip     = (pageNum - 1) * limitNum;

    const [convocations, total] = await Promise.all([
      Convocation.find(filter)
        .populate('job',         'title reference location')
        .populate('application', 'status createdAt')
        .sort({ interviewDate: 1 })
        .skip(skip)
        .limit(limitNum),
      Convocation.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      data: convocations,
      pagination: {
        currentPage: pageNum,
        totalPages:  Math.ceil(total / limitNum),
        total,
        hasNextPage: pageNum < Math.ceil(total / limitNum),
        hasPrevPage: pageNum > 1,
      },
    });
  } catch (err) {
    console.error('[getMyConvocations]', err);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};

// ─── GET /api/convocations (recruteur/admin) ───────────────────────────────────
export const getAllConvocations = async (req, res) => {
  try {
    const { page = 1, limit = 20, status, jobId, candidateName, type } = req.query;
    const pageNum  = parseInt(page);
    const limitNum = parseInt(limit);
    const skip     = (pageNum - 1) * limitNum;

    let filter = {};

    // Le recruteur ne voit que les convocations liées à ses offres
    if (req.user.role === 'recruiter') {
      const myJobIds = await Job.find({ recruiterId: req.user.id }).distinct('_id');
      filter.job = { $in: myJobIds };
    }

    if (status)  filter.status = status;
    if (jobId)   filter.job = jobId;
    if (type)    filter.type = type;

    const [convocations, total] = await Promise.all([
      Convocation.find(filter)
        .populate('candidate',   'firstName lastName email cinNumber')
        .populate('job',         'title reference')
        .populate('application', 'status')
        .populate('createdBy',   'firstName lastName')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Convocation.countDocuments(filter),
    ]);

    // Filtrer par nom candidat (côté JS si nécessaire)
    let result = convocations;
    if (candidateName) {
      const q = candidateName.toLowerCase();
      result = convocations.filter(c =>
        `${c.candidate?.firstName} ${c.candidate?.lastName}`.toLowerCase().includes(q)
      );
    }

    return res.status(200).json({
      success: true,
      data: result,
      pagination: {
        currentPage: pageNum,
        totalPages:  Math.ceil(total / limitNum),
        total,
        hasNextPage: pageNum < Math.ceil(total / limitNum),
        hasPrevPage: pageNum > 1,
      },
    });
  } catch (err) {
    console.error('[getAllConvocations]', err);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};

// ─── GET /api/convocations/:id ─────────────────────────────────────────────────
export const getConvocationById = async (req, res) => {
  try {
    const convocation = await Convocation.findById(req.params.id)
      .populate('candidate',   'firstName lastName email cinNumber phone')
      .populate('job',         'title reference location')
      .populate('application', 'status createdAt timeline')
      .populate('createdBy',   'firstName lastName role');

    if (!convocation) {
      return res.status(404).json({ success: false, message: 'Convocation non trouvée' });
    }

    // Vérification des permissions
    const isCandidate = req.user.role === 'candidate' && convocation.candidate._id.toString() === req.user.id;
    const isRecruiter = req.user.role === 'recruiter';
    const isAdmin     = req.user.role === 'admin';

    if (!isCandidate && !isRecruiter && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Accès refusé' });
    }

    // Le recruteur ne peut voir que sa propre convocation
    if (isRecruiter) {
      const job = await Job.findById(convocation.job._id || convocation.job);
      if (!job || job.recruiterId.toString() !== req.user.id) {
        return res.status(403).json({ success: false, message: 'Accès refusé' });
      }
    }

    return res.status(200).json({ success: true, data: convocation });
  } catch (err) {
    console.error('[getConvocationById]', err);
    if (err.name === 'CastError') return res.status(400).json({ success: false, message: 'ID invalide' });
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};

// ─── PUT /api/convocations/:id/status ─────────────────────────────────────────
export const updateConvocationStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const allowed = ['sent', 'confirmed', 'cancelled'];

    if (!allowed.includes(status)) {
      return res.status(400).json({ success: false, message: `Statut invalide. Valeurs acceptées : ${allowed.join(', ')}` });
    }

    const convocation = await Convocation.findById(req.params.id).populate('candidate', 'firstName lastName email');
    if (!convocation) {
      return res.status(404).json({ success: false, message: 'Convocation non trouvée' });
    }

    // Seul admin ou recruteur propriétaire peut modifier
    if (req.user.role === 'recruiter') {
      const job = await Job.findById(convocation.job);
      if (!job || job.recruiterId.toString() !== req.user.id) {
        return res.status(403).json({ success: false, message: 'Accès refusé' });
      }
    } else if (req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Accès refusé' });
    }

    convocation.status = status;
    await convocation.save();

    // Notifier le candidat en cas d'annulation
    if (status === 'cancelled') {
      await createNotif(convocation.candidate._id, {
        title:    'Convocation annulée',
        message:  `Votre convocation a été annulée. Veuillez consulter votre espace candidat pour plus d'informations.`,
        priority: 'high',
        relatedId: convocation._id,
      });
    }

    return res.status(200).json({ success: true, message: 'Statut de la convocation mis à jour', data: convocation });
  } catch (err) {
    console.error('[updateConvocationStatus]', err);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};

// ─── DELETE /api/convocations/:id ─────────────────────────────────────────────
export const cancelConvocation = async (req, res) => {
  try {
    const convocation = await Convocation.findById(req.params.id).populate('candidate', 'firstName lastName');
    if (!convocation) {
      return res.status(404).json({ success: false, message: 'Convocation non trouvée' });
    }

    // Seul admin ou recruteur propriétaire
    if (req.user.role === 'recruiter') {
      const job = await Job.findById(convocation.job);
      if (!job || job.recruiterId.toString() !== req.user.id) {
        return res.status(403).json({ success: false, message: 'Accès refusé' });
      }
    } else if (req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Accès refusé' });
    }

    // Annuler plutôt que supprimer pour garder l'historique
    convocation.status = 'cancelled';
    await convocation.save();

    await createNotif(convocation.candidate._id, {
      title:    'Convocation annulée',
      message:  `Votre convocation a été annulée par le recruteur. Consultez votre espace pour plus de détails.`,
      priority: 'high',
      relatedId: convocation._id,
    });

    return res.status(200).json({ success: true, message: 'Convocation annulée avec succès' });
  } catch (err) {
    console.error('[cancelConvocation]', err);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};
// ─── POST /api/convocations/bulk ─────────────────────────────────────────────
export const createBulkConvocations = async (req, res) => {
  try {
    const { applicationIds, interviewDate, interviewTime, location, type = 'prise_de_fonction', note } = req.body;

    if (!applicationIds || !Array.isArray(applicationIds) || applicationIds.length === 0) {
      return res.status(400).json({ success: false, message: 'Liste de candidatures requise' });
    }
    if (!interviewDate || !interviewTime || !location) {
      return res.status(400).json({ success: false, message: 'Date, heure et lieu requis' });
    }

    const results = { success: [], failed: [] };

    for (const applicationId of applicationIds) {
      try {
        const application = await Application.findById(applicationId).populate('jobId');
        if (!application) {
          results.failed.push({ applicationId, reason: 'Candidature non trouvée' });
          continue;
        }

        // Vérifier propriété recruteur
        if (req.user.role === 'recruiter') {
          const job = await Job.findById(application.jobId);
          if (!job || job.recruiterId.toString() !== req.user.id) {
            results.failed.push({ applicationId, reason: 'Accès refusé' });
            continue;
          }
        }

        // Vérifier si une convocation du même type existe déjà
        const existing = await Convocation.findOne({ application: applicationId, type });
        if (existing) {
          results.failed.push({ applicationId, reason: 'Convocation déjà envoyée pour ce type' });
          continue;
        }

        // Créer la convocation
        const convocation = await Convocation.create({
          candidate:     application.candidateId,
          application:   application._id,
          job:           application.jobId._id || application.jobId,
          interviewDate: new Date(interviewDate),
          interviewTime,
          location,
          type,
          note,
          createdBy:     req.user.id,
        });

        await convocation.populate([
          { path: 'candidate', select: 'firstName lastName email cinNumber' },
          { path: 'job',       select: 'title reference' },
        ]);

        const candidate = convocation.candidate;
        const job       = convocation.job;

        // Notification
        await createNotif(candidate._id, {
          title:    'Convocation — Prise de fonction',
          message:  `Vous êtes convoqué(e) pour la prise de fonction au poste : ${job.title}`,
          type:     'application_status',
          actionUrl: '/candidate/convocations',
          priority: 'high',
          relatedId: convocation._id,
        });
        convocation.notificationSent = true;

        // Email
        const emailResult = await sendConvocationEmail({
          candidateName:   `${candidate.firstName} ${candidate.lastName}`,
          candidateEmail:  candidate.email,
          jobTitle:        job.title,
          jobReference:    job.reference || '',
          interviewDate:   convocation.interviewDate,
          interviewTime:   convocation.interviewTime,
          location:        convocation.location,
          convocationType: convocation.type,
        });

        if (emailResult?.success) {
          convocation.emailSent   = true;
          convocation.emailSentAt = new Date();
        }

        await convocation.save();
        results.success.push({ applicationId, convocationId: convocation._id, candidateName: `${candidate.firstName} ${candidate.lastName}` });
      } catch (err) {
        console.error('[createBulkConvocations] Erreur pour', applicationId, err.message);
        if (err.code === 11000) {
          results.failed.push({ applicationId, reason: 'Convocation déjà existante (doublon)' });
        } else {
          results.failed.push({ applicationId, reason: err.message });
        }
      }
    }

    return res.status(200).json({
      success: true,
      message: `${results.success.length} convocation(s) envoyée(s), ${results.failed.length} échec(s)`,
      data: results,
    });
  } catch (err) {
    console.error('[createBulkConvocations]', err);
    return res.status(500).json({ success: false, message: 'Erreur serveur lors de l\'envoi groupé' });
  }
};
