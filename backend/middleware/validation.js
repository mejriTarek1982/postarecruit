import { body, param, query, validationResult } from 'express-validator';

// Middleware pour gérer les erreurs de validation
export const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Erreurs de validation',
      errors: errors.array().map(error => ({
        field: error.path,
        message: error.msg,
        value: error.value
      }))
    });
  }
  next();
};

// Validations pour l'authentification
export const validateRegister = [
  body('firstName')
    .trim()
    .notEmpty()
    .withMessage('Le prénom est requis')
    .isLength({ min: 2, max: 50 })
    .withMessage('Le prénom doit contenir entre 2 et 50 caractères'),

  body('lastName')
    .trim()
    .notEmpty()
    .withMessage('Le nom est requis')
    .isLength({ min: 2, max: 50 })
    .withMessage('Le nom doit contenir entre 2 et 50 caractères'),

  body('email')
    .trim()
    .notEmpty()
    .withMessage('L\'email est requis')
    .isEmail()
    .withMessage('Veuillez entrer un email valide')
    .customSanitizer(v => v.trim().toLowerCase()),

  body('password')
    .isLength({ min: 6 })
    .withMessage('Le mot de passe doit contenir au moins 6 caractères'),

  body('role')
    .optional()
    .isIn(['candidate', 'recruiter', 'admin'])
    .withMessage('Le rôle doit être candidate, recruiter ou admin'),

  body('phone')
    .optional()
    .isLength({ min: 8, max: 20 })
    .withMessage('Veuillez entrer un numéro de téléphone valide'),

  body('company')
    .if(body('role').equals('recruiter'))
    .notEmpty()
    .withMessage('Le nom de l\'entreprise est requis pour les recruteurs')
    .isLength({ max: 100 })
    .withMessage('Le nom de l\'entreprise ne peut pas dépasser 100 caractères'),

  handleValidationErrors
];

export const validateLogin = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('L\'email est requis')
    .isEmail()
    .withMessage('Veuillez entrer un email valide')
    .customSanitizer(v => v.trim().toLowerCase()),

  body('password')
    .notEmpty()
    .withMessage('Le mot de passe est requis'),

  handleValidationErrors
];

// Validations pour les offres d'emploi
export const validateCreateJob = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Le titre du poste est requis')
    .isLength({ min: 5, max: 100 })
    .withMessage('Le titre doit contenir entre 5 et 100 caractères'),

  body('company')
    .trim()
    .notEmpty()
    .withMessage('Le nom de l\'entreprise est requis')
    .isLength({ max: 100 })
    .withMessage('Le nom de l\'entreprise ne peut pas dépasser 100 caractères'),

  body('description')
    .trim()
    .notEmpty()
    .withMessage('La description du poste est requise')
    .isLength({ min: 50, max: 5000 })
    .withMessage('La description doit contenir entre 50 et 5000 caractères'),

  body('location')
    .trim()
    .notEmpty()
    .withMessage('La localisation est requise')
    .isLength({ max: 100 })
    .withMessage('La localisation ne peut pas dépasser 100 caractères'),

  body('type')
    .notEmpty()
    .withMessage('Le type de contrat est requis')
    .isIn(['Titulaire', 'Contractuel', 'CDD', 'Stage PFE', 'Stage Professionnel', 'Temps partiel', 'CDI', 'Alternance'])
    .withMessage('Le type de contrat doit être: Titulaire, Contractuel, CDD, Stage PFE, Stage Professionnel, Temps partiel, CDI ou Alternance'),

  body('salary')
    .optional({ checkFalsy: true })
    .isLength({ max: 50 })
    .withMessage('Le salaire ne peut pas dépasser 50 caractères'),

  body('salaryMin')
    .optional({ checkFalsy: true })
    .isNumeric()
    .withMessage('Le salaire minimum doit être un nombre')
    .isFloat({ min: 0 })
    .withMessage('Le salaire minimum ne peut pas être négatif'),

  body('salaryMax')
    .optional({ checkFalsy: true })
    .isNumeric()
    .withMessage('Le salaire maximum doit être un nombre')
    .isFloat({ min: 0 })
    .withMessage('Le salaire maximum ne peut pas être négatif'),

  body('experience')
    .optional({ checkFalsy: true })
    .isIn(['Débutant', 'Junior (1-3 ans)', 'Confirmé (3-5 ans)', 'Senior (5+ ans)', 'Expert (10+ ans)'])
    .withMessage('L\'expérience doit être une valeur valide'),

  body('education')
    .optional({ checkFalsy: true })
    .isIn(['Aucun', 'Bac', 'Bac+2', 'Bac+3', 'Bac+5', 'Doctorat'])
    .withMessage('Le niveau d\'éducation doit être une valeur valide'),

  body('remote')
    .optional({ checkFalsy: true })
    .isIn(['Non', 'Partiel', 'Complet'])
    .withMessage('Le télétravail doit être: Non, Partiel ou Complet'),

  body('requirements')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Les exigences ne peuvent pas dépasser 2000 caractères'),

  body('skills')
    .optional()
    .isArray()
    .withMessage('Les compétences doivent être un tableau'),

  body('skills.*')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Chaque compétence ne peut pas dépasser 50 caractères'),

  body('benefits')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Les avantages ne peuvent pas dépasser 2000 caractères'),

  body('applicationDeadline')
    .optional({ checkFalsy: true })
    .isISO8601()
    .withMessage('La date limite doit être une date valide')
    .custom((value) => {
      const date = new Date(value);
      const now = new Date();
      now.setHours(0, 0, 0, 0); // Reset time to start of day to allow "today"
      if (date < now) {
        throw new Error('La date limite ne peut pas être dans le passé');
      }
      return true;
    }),

  handleValidationErrors
];

export const validateUpdateJob = [
  param('id')
    .isMongoId()
    .withMessage('ID d\'offre invalide'),

  body('title')
    .optional()
    .trim()
    .isLength({ min: 5, max: 100 })
    .withMessage('Le titre doit contenir entre 5 et 100 caractères'),

  body('description')
    .optional()
    .trim()
    .isLength({ min: 50, max: 5000 })
    .withMessage('La description doit contenir entre 50 et 5000 caractères'),

  body('status')
    .optional()
    .isIn(['draft', 'active', 'paused', 'closed', 'expired'])
    .withMessage('Le statut doit être: draft, active, paused, closed ou expired'),

  handleValidationErrors
];

// Validations pour les candidatures
export const validateCreateApplication = [
  body('jobId')
    .notEmpty()
    .withMessage('L\'ID de l\'offre d\'emploi est requis')
    .isMongoId()
    .withMessage('ID d\'offre invalide'),

  body('coverLetter')
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('La lettre de motivation ne peut pas dépasser 2000 caractères'),

  handleValidationErrors
];

export const validateUpdateApplication = [
  param('id')
    .isMongoId()
    .withMessage('ID de candidature invalide'),

  body('status')
    .optional()
    .isIn(['pending', 'initial_selection', 'written_test', 'oral_test', 'rejected', 'accepted', 'withdrawn'])
    .withMessage('Statut de candidature invalide'),

  body('recruiterNotes')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Les notes du recruteur ne peuvent pas dépasser 1000 caractères'),

  body('rating')
    .optional()
    .isInt({ min: 1, max: 5 })
    .withMessage('La note doit être entre 1 et 5'),

  body('interviewDate')
    .optional()
    .isISO8601()
    .withMessage('La date d\'entretien doit être une date valide'),

  handleValidationErrors
];

// Validations pour les profils utilisateur
export const validateUpdateProfile = [
  body('firstName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Le prénom doit contenir entre 2 et 50 caractères'),

  body('lastName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Le nom doit contenir entre 2 et 50 caractères'),

  body('phone')
    .optional({ checkFalsy: true })
    .isLength({ min: 8, max: 20 })
    .withMessage('Veuillez entrer un numéro de téléphone valide (8 à 20 chiffres)'),

  body('skills')
    .optional()
    .isArray()
    .withMessage('Les compétences doivent être un tableau'),

  body('skills.*')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Chaque compétence ne peut pas dépasser 50 caractères'),

  body('experience')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('L\'expérience ne peut pas dépasser 500 caractères'),

  body('education')
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage('L\'éducation ne peut pas dépasser 200 caractères'),

  body('company')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Le nom de l\'entreprise ne peut pas dépasser 100 caractères'),

  body('companyDescription')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('La description de l\'entreprise ne peut pas dépasser 1000 caractères'),

  handleValidationErrors
];

// Validations pour les paramètres de requête
export const validatePagination = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Le numéro de page doit être un entier positif'),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 500 })
    .withMessage('La limite doit être entre 1 et 500'),

  handleValidationErrors
];

export const validateSearch = [
  query('q')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Le terme de recherche doit contenir entre 2 et 100 caractères'),

  query('location')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('La localisation ne peut pas dépasser 100 caractères'),

  query('type')
    .optional()
    .isIn(['Titulaire', 'Contractuel', 'CDD', 'Stage PFE', 'Stage Professionnel', 'Temps partiel', 'CDI', 'Alternance'])
    .withMessage('Type de contrat invalide'),

  query('experience')
    .optional()
    .isIn(['Débutant', 'Junior (1-3 ans)', 'Confirmé (3-5 ans)', 'Senior (5+ ans)', 'Expert (10+ ans)'])
    .withMessage('Niveau d\'expérience invalide'),

  query('remote')
    .optional()
    .isIn(['Non', 'Partiel', 'Complet'])
    .withMessage('Option de télétravail invalide'),

  query('salaryMin')
    .optional()
    .isNumeric()
    .withMessage('Le salaire minimum doit être un nombre'),

  query('salaryMax')
    .optional()
    .isNumeric()
    .withMessage('Le salaire maximum doit être un nombre'),

  handleValidationErrors
];

// Validation pour les IDs MongoDB
export const validateMongoId = (paramName = 'id') => [
  param(paramName)
    .isMongoId()
    .withMessage(`${paramName} invalide`),

  handleValidationErrors
];


// Validation légère pour la mise à jour du profil utilisateur (texte libre)
export const validateUserProfile = [
  body('firstName').optional().trim().notEmpty().withMessage('Le prénom ne peut pas être vide').isLength({ max: 50 }),
  body('lastName').optional().trim().notEmpty().withMessage('Le nom ne peut pas être vide').isLength({ max: 50 }),
  body('phone').optional({ checkFalsy: true }).isLength({ min: 8, max: 20 }).withMessage('Numéro de téléphone invalide'),
  body('skills').optional().isArray().withMessage('Les compétences doivent être un tableau'),
  body('skills.*').optional().trim().isLength({ max: 50 }),
  body('experience').optional({ checkFalsy: true }).trim().isLength({ max: 2000 }),
  body('education').optional({ checkFalsy: true }).trim().isLength({ max: 500 }),
  handleValidationErrors
];

// Validation pour la création d'utilisateur par l'admin
export const validateCreateUserByAdmin = [
  body('firstName')
    .trim()
    .notEmpty().withMessage('Le prénom est requis')
    .isLength({ min: 2, max: 50 }).withMessage('Le prénom doit contenir entre 2 et 50 caractères'),

  body('lastName')
    .trim()
    .notEmpty().withMessage('Le nom est requis')
    .isLength({ min: 2, max: 50 }).withMessage('Le nom doit contenir entre 2 et 50 caractères'),

  body('email')
    .trim()
    .notEmpty().withMessage('L\'email est requis')
    .isEmail().withMessage('Veuillez entrer un email valide')
    .customSanitizer(v => v.trim().toLowerCase()),

  body('password')
    .notEmpty().withMessage('Le mot de passe est requis')
    .isLength({ min: 6 }).withMessage('Le mot de passe doit contenir au moins 6 caractères'),

  body('role')
    .notEmpty().withMessage('Le rôle est requis')
    .isIn(['candidate', 'recruiter', 'admin']).withMessage('Le rôle doit être: candidate, recruiter ou admin'),

  body('company')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 100 }).withMessage('Le nom de l\'entreprise ne peut pas dépasser 100 caractères'),

  handleValidationErrors
];
