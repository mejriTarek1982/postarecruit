import StandaloneConvocation from '../models/StandaloneConvocation.js';
import { sendConvocationEmail } from '../services/emailService.js';
import User from '../models/User.js';

// ─── POST /api/standalone-convocations ───────────────────────────────────────
export const createStandaloneConvocation = async (req, res) => {
  try {
    const {
      candidateFirstName,
      candidateLastName,
      candidateEmail,
      candidateCin,
      candidateUserId,
      jobTitle,
      jobReference,
      interviewDate,
      interviewTime,
      location,
      type = 'oral_interview',
      note,
    } = req.body;

    if (!candidateFirstName || !candidateLastName || !jobTitle || !interviewDate || !interviewTime || !location) {
      return res.status(400).json({
        success: false,
        message: 'Champs obligatoires manquants : prénom, nom, poste, date, heure et lieu sont requis',
      });
    }

    const convocation = await StandaloneConvocation.create({
      candidateFirstName,
      candidateLastName,
      candidateEmail,
      candidateCin,
      candidateUserId: candidateUserId || null,
      jobTitle,
      jobReference,
      interviewDate: new Date(interviewDate),
      interviewTime,
      location,
      type,
      note,
      createdBy: req.user.id,
    });

    // URL d'impression publique
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const printUrl = `${frontendUrl}/convocation/print/${convocation.printToken}`;

    // Envoyer l'email si un email est fourni
    if (candidateEmail) {
      try {
        const emailResult = await sendConvocationEmail({
          candidateName:   `${candidateFirstName} ${candidateLastName}`,
          candidateEmail,
          jobTitle,
          jobReference:    jobReference || '',
          interviewDate:   convocation.interviewDate,
          interviewTime:   convocation.interviewTime,
          location:        convocation.location,
          convocationType: convocation.type,
          printUrl,
        });
        if (emailResult?.success) {
          convocation.emailSent   = true;
          convocation.emailSentAt = new Date();
          await convocation.save();
        }
      } catch (emailErr) {
        console.warn('[StandaloneConvocation] Email non envoyé:', emailErr.message);
      }
    }


    return res.status(201).json({
      success: true,
      message: 'Convocation créée avec succès',
      data: convocation,
      printUrl,
      emailSent: convocation.emailSent,
    });
  } catch (err) {
    console.error('[createStandaloneConvocation]', err);
    if (err.name === 'ValidationError') {
      return res.status(400).json({
        success: false,
        message: 'Données invalides',
        errors: Object.values(err.errors).map(e => e.message),
      });
    }
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};

// ─── GET /api/standalone-convocations ───────────────────────────────────────
export const getAllStandaloneConvocations = async (req, res) => {
  try {
    const { page = 1, limit = 20, search } = req.query;
    const pageNum  = parseInt(page);
    const limitNum = parseInt(limit);
    const skip     = (pageNum - 1) * limitNum;

    let filter = {};
    if (req.user.role === 'recruiter') {
      filter.createdBy = req.user.id;
    }

    let query = StandaloneConvocation.find(filter)
      .populate('createdBy', 'firstName lastName')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    let [convocations, total] = await Promise.all([
      query,
      StandaloneConvocation.countDocuments(filter),
    ]);

    // Filtrage par nom côté JS si nécessaire
    if (search) {
      const q = search.toLowerCase();
      convocations = convocations.filter(c =>
        `${c.candidateFirstName} ${c.candidateLastName}`.toLowerCase().includes(q) ||
        (c.jobTitle && c.jobTitle.toLowerCase().includes(q))
      );
    }

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';

    return res.status(200).json({
      success: true,
      data: convocations.map(c => ({
        ...c.toJSON(),
        printUrl: `${frontendUrl}/convocation/print/${c.printToken}`,
      })),
      pagination: {
        currentPage: pageNum,
        totalPages:  Math.ceil(total / limitNum),
        total,
      },
    });
  } catch (err) {
    console.error('[getAllStandaloneConvocations]', err);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};

// ─── GET /api/standalone-convocations/print/:token  (PUBLIC — sans auth) ────
export const getConvocationByPrintToken = async (req, res) => {
  try {
    const { token } = req.params;
    const convocation = await StandaloneConvocation.findOne({ printToken: token })
      .populate('createdBy', 'firstName lastName');

    if (!convocation) {
      return res.status(404).json({ success: false, message: 'Convocation introuvable ou lien invalide' });
    }

    if (convocation.status === 'cancelled') {
      return res.status(410).json({ success: false, message: 'Cette convocation a été annulée' });
    }

    return res.status(200).json({ success: true, data: convocation });
  } catch (err) {
    console.error('[getConvocationByPrintToken]', err);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};

// ─── POST /api/standalone-convocations/bulk ──────────────────────────────────
export const createBulkConvocations = async (req, res) => {
  try {
    const {
      candidates,          // Array of { firstName, lastName, email, cin }
      jobTitle,
      jobReference,
      interviewDate,
      interviewTime,
      location,
      type = 'oral_interview',
      note,
    } = req.body;

    if (!candidates || !Array.isArray(candidates) || candidates.length === 0) {
      return res.status(400).json({ success: false, message: 'La liste des candidats est requise' });
    }
    if (!jobTitle || !interviewDate || !interviewTime || !location) {
      return res.status(400).json({ success: false, message: 'Poste, date, heure et lieu sont obligatoires' });
    }
    if (candidates.length > 200) {
      return res.status(400).json({ success: false, message: 'Maximum 200 candidats par envoi groupé' });
    }

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const results     = [];
    const errors      = [];

    for (const cand of candidates) {
      const firstName = (cand.firstName || '').trim();
      const lastName  = (cand.lastName  || '').trim();
      if (!firstName || !lastName) {
        errors.push({ candidate: cand, error: 'Prénom et nom obligatoires' });
        continue;
      }

      try {
        const convocation = await StandaloneConvocation.create({
          candidateFirstName: firstName,
          candidateLastName:  lastName,
          candidateEmail:     (cand.email || '').trim().toLowerCase() || undefined,
          candidateCin:       (cand.cin   || '').trim() || undefined,
          candidateUserId:    cand.candidateUserId || null,
          jobTitle,
          jobReference,
          interviewDate: new Date(interviewDate),
          interviewTime,
          location,
          type,
          note,
          createdBy: req.user.id,
        });

        // Envoyer l'email si disponible (non bloquant)
        if (convocation.candidateEmail) {
          const candPrintUrl = `${frontendUrl}/convocation/print/${convocation.printToken}`;
          sendConvocationEmail({
            candidateName:   `${firstName} ${lastName}`,
            candidateEmail:  convocation.candidateEmail,
            jobTitle,
            jobReference:    jobReference || '',
            interviewDate:   convocation.interviewDate,
            interviewTime:   convocation.interviewTime,
            location:        convocation.location,
            convocationType: convocation.type,
            printUrl:        candPrintUrl,
          }).then(async (emailResult) => {
            if (emailResult?.success) {
              convocation.emailSent   = true;
              convocation.emailSentAt = new Date();
              await convocation.save();
            }
          }).catch(() => {});
        }

        results.push({
          firstName,
          lastName,
          email:    convocation.candidateEmail || '',
          printUrl: `${frontendUrl}/convocation/print/${convocation.printToken}`,
          id:       convocation._id,
        });
      } catch (err) {
        errors.push({ candidate: cand, error: err.message });
      }
    }

    return res.status(201).json({
      success: true,
      message: `${results.length} convocation(s) créée(s) avec succès${errors.length > 0 ? `, ${errors.length} erreur(s)` : ''}`,
      data: results,
      errors,
      total:   candidates.length,
      created: results.length,
      failed:  errors.length,
    });
  } catch (err) {
    console.error('[createBulkConvocations]', err);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};

// ─── DELETE /api/standalone-convocations/:id ─────────────────────────────────
export const cancelStandaloneConvocation = async (req, res) => {
  try {
    const convocation = await StandaloneConvocation.findById(req.params.id);
    if (!convocation) {
      return res.status(404).json({ success: false, message: 'Convocation introuvable' });
    }

    // Seul le créateur ou admin peut annuler
    if (req.user.role === 'recruiter' && convocation.createdBy?.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Accès refusé' });
    }

    convocation.status = 'cancelled';
    await convocation.save();

    return res.status(200).json({ success: true, message: 'Convocation annulée avec succès' });
  } catch (err) {
    console.error('[cancelStandaloneConvocation]', err);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};

// ─── GET /api/standalone-convocations/my  (Candidat connecté) ────────────────
export const getCandidateStandaloneConvocations = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('email');
    if (!user) return res.status(404).json({ success: false, message: 'Utilisateur introuvable' });

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';

    // Chercher par userId OU par email (double sécurité)
    const convocations = await StandaloneConvocation.find({
      $or: [
        { candidateUserId: req.user.id },
        { candidateEmail:  user.email.toLowerCase() },
      ],
      status: { $ne: 'cancelled' },
    })
      .sort({ interviewDate: 1 })
      .lean();

    const data = convocations.map(c => ({
      ...c,
      printUrl: `${frontendUrl}/convocation/print/${c.printToken}`,
    }));

    return res.status(200).json({ success: true, data });
  } catch (err) {
    console.error('[getCandidateStandaloneConvocations]', err);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};
