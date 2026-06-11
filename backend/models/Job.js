import mongoose from 'mongoose';

const jobSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Le titre du poste est requis'],
    trim: true,
    maxlength: [100, 'Le titre ne peut pas dépasser 100 caractères']
  },
  company: {
    type: String,
    required: [true, 'Le nom de l\'entreprise est requis'],
    trim: true,
    maxlength: [100, 'Le nom de l\'entreprise ne peut pas dépasser 100 caractères']
  },
  description: {
    type: String,
    required: [true, 'La description du poste est requise'],
    trim: true,
    maxlength: [5000, 'La description ne peut pas dépasser 5000 caractères']
  },
  requirements: {
    type: String,
    trim: true,
    maxlength: [2000, 'Les exigences ne peuvent pas dépasser 2000 caractères']
  },
  location: {
    type: String,
    required: [true, 'La localisation est requise'],
    trim: true,
    maxlength: [100, 'La localisation ne peut pas dépasser 100 caractères']
  },
  type: {
    type: String,
    required: [true, 'Le type de contrat est requis'],
    enum: {
      values: ['Titulaire', 'Contractuel', 'CDD', 'Stage PFE', 'Stage Professionnel', 'Temps partiel', 'CDI', 'Alternance'],
      message: 'Le type de contrat doit être: Titulaire, Contractuel, CDD, Stage PFE, Stage Professionnel, Temps partiel'
    }
  },
  salary: {
    type: String,
    trim: true,
    maxlength: [50, 'Le salaire ne peut pas dépasser 50 caractères']
  },
  salaryMin: {
    type: Number,
    min: [0, 'Le salaire minimum ne peut pas être négatif']
  },
  salaryMax: {
    type: Number,
    min: [0, 'Le salaire maximum ne peut pas être négatif']
  },
  currency: {
    type: String,
    default: 'TND',
    enum: ['TND', 'EUR', 'USD'],
    maxlength: [3, 'La devise ne peut pas dépasser 3 caractères']
  },
  experience: {
    type: String,
    enum: ['Débutant', 'Junior (1-3 ans)', 'Confirmé (3-5 ans)', 'Senior (5+ ans)', 'Expert (10+ ans)'],
    default: 'Débutant'
  },
  education: {
    type: String,
    enum: ['Aucun', 'Bac', 'Bac+2', 'Bac+3', 'Bac+5', 'Doctorat'],
    default: 'Aucun'
  },
  skills: [{
    type: String,
    trim: true,
    maxlength: [50, 'Chaque compétence ne peut pas dépasser 50 caractères']
  }],
  benefits: {
    type: String,
    trim: true,
    maxlength: [2000, 'Les avantages ne peuvent pas dépasser 2000 caractères']
  },
  remote: {
    type: String,
    enum: ['Non', 'Partiel', 'Complet'],
    default: 'Non'
  },
  recruiterId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'L\'ID du recruteur est requis']
  },
  status: {
    type: String,
    enum: ['draft', 'active', 'paused', 'closed', 'expired'],
    default: 'active'
  },
  applicationDeadline: {
    type: Date
  },
  startDate: {
    type: Date
  },
  views: {
    type: Number,
    default: 0
  },
  applicationsCount: {
    type: Number,
    default: 0
  },
  featured: {
    type: Boolean,
    default: false
  },
  urgent: {
    type: Boolean,
    default: false
  },
  tags: [{
    type: String,
    trim: true,
    maxlength: [30, 'Chaque tag ne peut pas dépasser 30 caractères']
  }],

  // === Workflow de modération admin ===
  moderationStatus: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'approved'   // 'approved' par défaut pour la compatibilité avec les offres existantes
  },
  moderationComment: {
    type: String,
    trim: true,
    maxlength: [500, 'Le commentaire de modération ne peut pas dépasser 500 caractères']
  },
  moderatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  moderatedAt: {
    type: Date
  },

  // ══════════════════════════════════════════════════════
  // Champs spécifiques البريد التونسي — بلاغ المناظرة
  // ══════════════════════════════════════════════════════
  // رقم البلاغ الرسمي  ex: Poste/2024/01
  referenceNumber: {
    type: String,
    trim: true,
    maxlength: [50, 'La référence ne peut pas dépasser 50 caractères']
  },
  // عدد الخطط المعروضة
  numberOfPositions: {
    type: Number,
    min: [1, 'Le nombre de postes doit être au moins 1'],
    default: 1
  },
  // حد السن الأقصى (35 ans en général pour البريد التونسي)
  ageLimit: {
    type: Number,
    default: 35
  },
  // الاختصاص المطلوب
  specialization: {
    type: String,
    trim: true,
    maxlength: [200, 'La spécialisation ne peut pas dépasser 200 caractères']
  },
  // الولايات المستهدفة (peut couvrir plusieurs gouvernorats)
  targetGovernorates: [{
    type: String,
    trim: true
  }],
  // الوثائق المطلوبة من المترشح
  requiredDocuments: {
    cin:          { type: Boolean, default: true  }, // بطاقة التعريف الوطنية
    gradeReport:  { type: Boolean, default: true  }, // بطاقة أعداد المعدل
    schoolCert:   { type: Boolean, default: true  }, // الشهادة المدرسية
    drivingLicense:{ type: Boolean, default: false }, // رخصة السياقة
    cv:           { type: Boolean, default: false }, // السيرة الذاتية
    criminalRecord:{ type: Boolean, default: false }, // السوابق العدلية
    birthCert:    { type: Boolean, default: false }, // مضمون الولادة
  },
  // نوع المناظرة
  contestType: {
    type: String,
    enum: ['Dossiers + Écrit + Oral', 'Dossiers + Oral', 'Dossiers seulement'],
    default: 'Dossiers + Écrit + Oral'
  },
}, {
  timestamps: true
});

// Index pour améliorer les performances de recherche
jobSchema.index({ title: 'text', description: 'text', company: 'text' });
jobSchema.index({ recruiterId: 1 });
jobSchema.index({ status: 1 });
jobSchema.index({ location: 1 });
jobSchema.index({ type: 1 });
jobSchema.index({ skills: 1 });
jobSchema.index({ createdAt: -1 });
jobSchema.index({ featured: -1, createdAt: -1 });
jobSchema.index({ moderationStatus: 1 });

// Middleware pour valider les salaires
jobSchema.pre('save', function (next) {
  // Validate salary
  if (this.salaryMin != null && this.salaryMax != null && this.salaryMin > this.salaryMax) {
    return next(new Error('Le salaire minimum ne peut pas être supérieur au salaire maximum'));
  }

  // Auto-fix benefits if it's an array (legacy data or incorrect input)
  if (Array.isArray(this.benefits)) {
    this.benefits = this.benefits.join('\n');
  } else if (typeof this.benefits !== 'string' && this.benefits != null) {
    this.benefits = String(this.benefits); // Ensure strictly string
  }

  next();
});

// Méthode pour incrémenter le nombre de vues
jobSchema.methods.incrementViews = function () {
  this.views += 1;
  return this.save();
};

// Méthode pour incrémenter le nombre de candidatures
jobSchema.methods.incrementApplications = function () {
  this.applicationsCount += 1;
  return this.save();
};

// Méthode pour décrémenter le nombre de candidatures
jobSchema.methods.decrementApplications = function () {
  if (this.applicationsCount > 0) {
    this.applicationsCount -= 1;
  }
  return this.save();
};

// Méthode pour vérifier si l'offre est expirée
jobSchema.methods.isExpired = function () {
  if (!this.applicationDeadline) return false;
  return new Date() > this.applicationDeadline;
};

// Méthode pour obtenir un résumé de l'offre
jobSchema.methods.getSummary = function () {
  return {
    id: this._id,
    title: this.title,
    company: this.company,
    location: this.location,
    type: this.type,
    salary: this.salary,
    createdAt: this.createdAt,
    views: this.views,
    applicationsCount: this.applicationsCount,
    status: this.status,
    featured: this.featured,
    urgent: this.urgent
  };
};

// Méthode virtuelle pour calculer l'âge de l'offre en jours
jobSchema.virtual('ageInDays').get(function () {
  const now = new Date();
  const diffTime = Math.abs(now - this.createdAt);
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
});

// S'assurer que les propriétés virtuelles sont incluses lors de la conversion en JSON
jobSchema.set('toJSON', { virtuals: true });

const Job = mongoose.model('Job', jobSchema);

export default Job;
