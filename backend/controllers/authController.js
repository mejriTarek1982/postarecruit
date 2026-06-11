import jwt from 'jsonwebtoken';
import User from '../models/User.js';

// Fonction utilitaire pour générer un token JWT
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  });
};

// Fonction utilitaire pour envoyer une réponse avec token
const sendTokenResponse = (user, statusCode, res, message) => {
  const token = generateToken(user._id);
  
  const options = {
    expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 jours
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict'
  };

  res
    .status(statusCode)
    .cookie('token', token, options)
    .json({
      success: true,
      message: message,
      token,
      user: user.getPublicProfile()
    });
};

// @desc    Inscription d'un nouvel utilisateur
// @route   POST /api/auth/register
// @access  Public
export const register = async (req, res) => {
  try {
    const {
      firstName, lastName, email, password, role, phone, company, companyDescription,
      skills, experience, education,
      // Champs البريد التونسي
      nameArabic, cin, cinNumber, dateOfBirth, address, adresse, postalCode,
      gouvernorat, ville, annualAverage, diplome, domaine, situationActuelle
    } = req.body;

    // Vérifier si l'utilisateur existe déjà
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Un utilisateur avec cet email existe déjà'
      });
    }

    // Construire l'objet utilisateur avec tous les champs supportés
    const userData = {
      firstName,
      lastName,
      nameArabic: nameArabic || '',
      cinNumber: (cin || cinNumber) || undefined,  // undefined = pas de validation si vide
      email,
      password,
      role: role || 'candidate',
      phone,
      ...(dateOfBirth && { dateOfBirth: new Date(dateOfBirth) }),
      ...(address && { address }),
      ...(adresse && !address && { address: adresse }),
      ...(postalCode && { postalCode }),
      ...(gouvernorat && { gouvernorat }),
      ...(ville && { ville }),
      ...(annualAverage && { annualAverage: parseFloat(annualAverage) }),
      ...(diplome && { diplome }),
      ...(domaine && { domaine }),
      ...(situationActuelle && { situationActuelle }),
      // Champs profil candidat
      ...(skills      && { skills: Array.isArray(skills) ? skills : skills.split(',').map(s => s.trim()).filter(Boolean) }),
      ...(experience  && { experience }),
      ...(education   && { education }),
    };

    // Ajouter les champs spécifiques aux recruteurs
    if (role === 'recruiter') {
      if (!company) {
        return res.status(400).json({
          success: false,
          message: 'Le nom de l\'entreprise est requis pour les recruteurs'
        });
      }
      userData.company = company;
      userData.companyDescription = companyDescription;
    }

    const user = await User.create(userData);

    sendTokenResponse(user, 201, res, 'Inscription réussie');
  } catch (error) {
    console.error('Erreur lors de l\'inscription:', error);
    
    // Gestion des erreurs de validation MongoDB
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: 'Erreurs de validation',
        errors: messages
      });
    }

    // Gestion des erreurs de duplication (email unique)
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'Un utilisateur avec cet email existe déjà'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors de l\'inscription'
    });
  }
};

// @desc    Connexion d'un utilisateur
// @route   POST /api/auth/login
// @access  Public
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Vérifier si l'utilisateur existe et récupérer le mot de passe
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Email ou mot de passe incorrect'
      });
    }

    // Vérifier si le compte est actif
    if (!user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Compte désactivé. Contactez l\'administrateur.'
      });
    }

    // Vérifier le mot de passe
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Email ou mot de passe incorrect'
      });
    }

    // Mettre à jour la dernière connexion
    user.lastLogin = new Date();
    await user.save();

    sendTokenResponse(user, 200, res, 'Connexion réussie');
  } catch (error) {
    console.error('Erreur lors de la connexion:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors de la connexion'
    });
  }
};

// @desc    Déconnexion d'un utilisateur
// @route   POST /api/auth/logout
// @access  Private
export const logout = async (req, res) => {
  try {
    res.cookie('token', 'none', {
      expires: new Date(Date.now() + 10 * 1000),
      httpOnly: true
    });

    res.status(200).json({
      success: true,
      message: 'Déconnexion réussie'
    });
  } catch (error) {
    console.error('Erreur lors de la déconnexion:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors de la déconnexion'
    });
  }
};

// @desc    Obtenir l'utilisateur connecté
// @route   GET /api/auth/me
// @access  Private
export const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Utilisateur non trouvé'
      });
    }

    res.status(200).json({
      success: true,
      user: user.getPublicProfile()
    });
  } catch (error) {
    console.error('Erreur lors de la récupération du profil:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors de la récupération du profil'
    });
  }
};

// @desc    Mettre à jour le profil utilisateur
// @route   PUT /api/auth/profile
// @access  Private
export const updateProfile = async (req, res) => {
  try {
    const allowedFields = [
      'firstName', 'lastName', 'phone', 'skills', 'experience',
      'education', 'company', 'companyDescription',
    ];
    
    const updates = {};
    
    // Filtrer les champs autorisés
    Object.keys(req.body).forEach(key => {
      if (allowedFields.includes(key)) {
        updates[key] = req.body[key];
      }
    });

    // Vérifications spécifiques selon le rôle
    if (req.user.role === 'recruiter' && updates.company === '') {
      return res.status(400).json({
        success: false,
        message: 'Le nom de l\'entreprise est requis pour les recruteurs'
      });
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      updates,
      {
        new: true,
        runValidators: true
      }
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Utilisateur non trouvé'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Profil mis à jour avec succès',
      user: user.getPublicProfile()
    });
  } catch (error) {
    console.error('Erreur lors de la mise à jour du profil:', error);
    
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
      message: 'Erreur serveur lors de la mise à jour du profil'
    });
  }
};

// @desc    Changer le mot de passe
// @route   PUT /api/auth/password
// @access  Private
export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Mot de passe actuel et nouveau mot de passe requis'
      });
    }

    // Récupérer l'utilisateur avec le mot de passe
    const user = await User.findById(req.user.id).select('+password');
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Utilisateur non trouvé'
      });
    }

    // Vérifier le mot de passe actuel
    const isCurrentPasswordValid = await user.comparePassword(currentPassword);
    if (!isCurrentPasswordValid) {
      return res.status(400).json({
        success: false,
        message: 'Mot de passe actuel incorrect'
      });
    }

    // Valider le nouveau mot de passe
    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Le nouveau mot de passe doit contenir au moins 6 caractères'
      });
    }

    // Mettre à jour le mot de passe
    user.password = newPassword;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Mot de passe changé avec succès'
    });
  } catch (error) {
    console.error('Erreur lors du changement de mot de passe:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors du changement de mot de passe'
    });
  }
};

// @desc    Vérifier la validité du token
// @route   GET /api/auth/verify
// @access  Private
export const verifyToken = async (req, res) => {
  try {
    res.status(200).json({
      success: true,
      message: 'Token valide',
      user: req.user.getPublicProfile()
    });
  } catch (error) {
    console.error('Erreur lors de la vérification du token:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors de la vérification du token'
    });
  }
};

// @desc    Obtenir les statistiques utilisateur (pour admin)
// @route   GET /api/auth/stats
// @access  Private (Admin only)
export const getUserStats = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const activeUsers = await User.countDocuments({ isActive: true });
    const candidatesCount = await User.countDocuments({ role: 'candidate' });
    const recruitersCount = await User.countDocuments({ role: 'recruiter' });
    const adminsCount = await User.countDocuments({ role: 'admin' });

    // Statistiques par mois (derniers 6 mois)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const monthlyStats = await User.aggregate([
      {
        $match: {
          createdAt: { $gte: sixMonthsAgo }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          count: { $sum: 1 }
        }
      },
      {
        $sort: { '_id.year': 1, '_id.month': 1 }
      }
    ]);

    res.status(200).json({
      success: true,
      stats: {
        total: totalUsers,
        active: activeUsers,
        inactive: totalUsers - activeUsers,
        byRole: {
          candidates: candidatesCount,
          recruiters: recruitersCount,
          admins: adminsCount
        },
        monthlyRegistrations: monthlyStats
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



// @desc    Supprimer le compte utilisateur
// @route   DELETE /api/auth/account
// @access  Private
export const deleteAccount = async (req, res) => {
  try {
    const { password } = req.body;

    if (!password) {
      return res.status(400).json({
        success: false,
        message: 'Mot de passe requis pour supprimer le compte'
      });
    }

    // Récupérer l'utilisateur avec le mot de passe
    const user = await User.findById(req.user.id).select('+password');
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Utilisateur non trouvé'
      });
    }

    // Vérifier le mot de passe
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(400).json({
        success: false,
        message: 'Mot de passe incorrect'
      });
    }

    // Supprimer l'utilisateur
    await User.findByIdAndDelete(req.user.id);

    // Nettoyer le cookie
    res.cookie('token', 'none', {
      expires: new Date(Date.now() + 10 * 1000),
      httpOnly: true
    });

    res.status(200).json({
      success: true,
      message: 'Compte supprimé avec succès'
    });
  } catch (error) {
    console.error('Erreur lors de la suppression du compte:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors de la suppression du compte'
    });
  }
};

// @desc    Obtenir les statistiques du recruteur connecté
// @route   GET /api/auth/recruiter/stats
// @access  Private (Recruiter only)
export const getRecruiterStats = async (req, res) => {
  try {
    if (req.user.role !== 'recruiter') {
      return res.status(403).json({
        success: false,
        message: 'Accès refusé. Réservé aux recruteurs.'
      });
    }

    // Importer les modèles nécessaires
    const { Job } = await import('../models/Job.js');
    const { Application } = await import('../models/Application.js');

    // Statistiques des offres
    const totalJobs = await Job.countDocuments({ recruiterId: req.user.id });
    const activeJobs = await Job.countDocuments({ 
      recruiterId: req.user.id, 
      status: 'active' 
    });
    const draftJobs = await Job.countDocuments({ 
      recruiterId: req.user.id, 
      status: 'draft' 
    });

    // Statistiques des candidatures
    const recruiterJobs = await Job.find({ recruiterId: req.user.id }).select('_id');
    const jobIds = recruiterJobs.map(job => job._id);

    const totalApplications = await Application.countDocuments({ 
      jobId: { $in: jobIds } 
    });
    const pendingApplications = await Application.countDocuments({ 
      jobId: { $in: jobIds },
      status: 'pending' 
    });
    const acceptedApplications = await Application.countDocuments({ 
      jobId: { $in: jobIds },
      status: 'accepted' 
    });

    // Candidatures récentes (derniers 30 jours)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentApplications = await Application.countDocuments({
      jobId: { $in: jobIds },
      createdAt: { $gte: thirtyDaysAgo }
    });

    res.status(200).json({
      success: true,
      stats: {
        jobs: {
          total: totalJobs,
          active: activeJobs,
          draft: draftJobs
        },
        applications: {
          total: totalApplications,
          pending: pendingApplications,
          accepted: acceptedApplications,
          recent: recentApplications
        }
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des statistiques recruteur:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors de la récupération des statistiques'
    });
  }
};


// @desc    Demande de réinitialisation de mot de passe
// @route   POST /api/auth/forgot-password
// @access  Public
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ success: false, message: 'Email requis' });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      // Réponse générique pour éviter l'énumération des emails
      return res.status(200).json({
        success: true,
        message: 'Si cet email existe, un lien de réinitialisation a été envoyé.'
      });
    }

    // Générer un token simple
    const crypto = await import('crypto');
    const resetToken = crypto.default.randomBytes(32).toString('hex');
    const resetTokenHash = crypto.default.createHash('sha256').update(resetToken).digest('hex');

    user.passwordResetToken = resetTokenHash;
    user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 heure
    await user.save({ validateBeforeSave: false });

    // En production : envoyer par email. En dev : retourner dans la réponse
    const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;
    console.log(`[DEV] Reset URL for ${email}: ${resetUrl}`);

    res.status(200).json({
      success: true,
      message: 'Lien de réinitialisation généré avec succès.',
      // Retourné uniquement en développement
      ...(process.env.NODE_ENV === 'development' && { devResetUrl: resetUrl, devToken: resetToken })
    });
  } catch (error) {
    console.error('Erreur forgot-password:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};

// @desc    Réinitialisation du mot de passe
// @route   POST /api/auth/reset-password/:token
// @access  Public
export const resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    if (!password || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Le mot de passe doit contenir au moins 6 caractères'
      });
    }

    const crypto = await import('crypto');
    const tokenHash = crypto.default.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      passwordResetToken: tokenHash,
      passwordResetExpires: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Token invalide ou expiré'
      });
    }

    user.password = password;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Mot de passe réinitialisé avec succès. Vous pouvez maintenant vous connecter.'
    });
  } catch (error) {
    console.error('Erreur reset-password:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};

// Alias — getProfile = getMe
export const getProfile = getMe;
