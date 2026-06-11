    import jwt from 'jsonwebtoken';
    import User from '../models/User.js';

    // Middleware pour protéger les routes
    export const protect = async (req, res, next) => {
      try {
        let token;

        // Vérifier si le token est présent dans les headers
        if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
          token = req.headers.authorization.split(' ')[1];
        }

        if (!token) {
          return res.status(401).json({
            success: false,
            message: 'Accès refusé. Aucun token fourni.'
          });
        }

        try {
          // Vérifier le token
          const decoded = jwt.verify(token, process.env.JWT_SECRET);
          
          // Récupérer l'utilisateur depuis la base de données
          const user = await User.findById(decoded.id).select('-password');
          
          if (!user) {
            return res.status(401).json({
              success: false,
              message: 'Token invalide. Utilisateur non trouvé.'
            });
          }

          if (!user.isActive) {
            return res.status(401).json({
              success: false,
              message: 'Compte désactivé. Contactez l\'administrateur.'
            });
          }

          // Ajouter l'utilisateur à la requête
          req.user = user;
          next();
        } catch (error) {
          return res.status(401).json({
            success: false,
            message: 'Token invalide.'
          });
        }
      } catch (error) {
        console.error('Erreur dans le middleware d\'authentification:', error);
        return res.status(500).json({
          success: false,
          message: 'Erreur serveur lors de l\'authentification'
        });
      }
    };

    // Middleware pour autoriser certains rôles
    export const authorize = (...roles) => {
      return (req, res, next) => {
        if (!req.user) {
          return res.status(401).json({
            success: false,
            message: 'Accès refusé. Utilisateur non authentifié.'
          });
        }

        if (!roles.includes(req.user.role)) {
          return res.status(403).json({
            success: false,
            message: `Accès refusé. Rôle ${req.user.role} non autorisé pour cette action.`
          });
        }

        next();
      };
    };

    // Middleware pour vérifier si l'utilisateur est propriétaire de la ressource
    export const checkOwnership = (resourceField = 'userId') => {
      return (req, res, next) => {
        if (!req.user) {
          return res.status(401).json({
            success: false,
            message: 'Accès refusé. Utilisateur non authentifié.'
          });
        }

        // Les admins ont accès à tout
        if (req.user.role === 'admin') {
          return next();
        }

        // Vérifier la propriété selon le champ spécifié
        const resourceUserId = req.body[resourceField] || req.params[resourceField] || req.query[resourceField];
        
        if (resourceUserId && resourceUserId.toString() !== req.user._id.toString()) {
          return res.status(403).json({
            success: false,
            message: 'Accès refusé. Vous ne pouvez accéder qu\'à vos propres ressources.'
          });
        }

        next();
      };
    };

    // Middleware pour vérifier si l'utilisateur peut accéder aux ressources d'un recruteur
    export const checkRecruiterAccess = async (req, res, next) => {
      try {
        if (!req.user) {
          return res.status(401).json({
            success: false,
            message: 'Accès refusé. Utilisateur non authentifié.'
          });
        }

        // Les admins ont accès à tout
        if (req.user.role === 'admin') {
          return next();
        }

        // Seuls les recruteurs peuvent accéder aux ressources de recruteur
        if (req.user.role !== 'recruiter') {
          return res.status(403).json({
            success: false,
            message: 'Accès refusé. Seuls les recruteurs peuvent accéder à cette ressource.'
          });
        }

        next();
      } catch (error) {
        console.error('Erreur dans checkRecruiterAccess:', error);
        return res.status(500).json({
          success: false,
          message: 'Erreur serveur lors de la vérification des permissions'
        });
      }
    };

    // Middleware pour vérifier si l'utilisateur peut accéder aux ressources d'un candidat
    export const checkCandidateAccess = async (req, res, next) => {
      try {
        if (!req.user) {
          return res.status(401).json({
            success: false,
            message: 'Accès refusé. Utilisateur non authentifié.'
          });
        }

        // Les admins ont accès à tout
        if (req.user.role === 'admin') {
          return next();
        }

        // Seuls les candidats peuvent accéder aux ressources de candidat
        if (req.user.role !== 'candidate') {
          return res.status(403).json({
            success: false,
            message: 'Accès refusé. Seuls les candidats peuvent accéder à cette ressource.'
          });
        }

        next();
      } catch (error) {
        console.error('Erreur dans checkCandidateAccess:', error);
        return res.status(500).json({
          success: false,
          message: 'Erreur serveur lors de la vérification des permissions'
        });
      }
    };

    // Middleware pour mettre à jour la dernière connexion
    export const updateLastLogin = async (req, res, next) => {
      try {
        if (req.user) {
          await User.findByIdAndUpdate(req.user._id, {
            lastLogin: new Date()
          });
        }
        next();
      } catch (error) {
        console.error('Erreur lors de la mise à jour de la dernière connexion:', error);
        // Ne pas bloquer la requête si la mise à jour échoue
        next();
      }
    };

// Alias for admin access check
export const checkAdminAccess = protect;
