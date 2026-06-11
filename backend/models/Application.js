import mongoose from 'mongoose';

const applicationSchema = new mongoose.Schema({
  jobId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Job',
    required: [true, 'ID offre requis']
  },
  candidateId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'ID candidat requis']
  },

  // ══════════════════════════════════════════════════════════
  // WORKFLOW réel — مناظرة البريد التونسي (3 phases officielles)
  // ══════════════════════════════════════════════════════════
  status: {
    type: String,
    enum: {
      values: [
        'pending',            // قيد الاستقبال — Dossier soumis, en attente
        'initial_selection',  // الانتقاء الأولي بالملفات
        'written_test',       // الاختبار الكتابي — Convoqué test écrit
        'oral_test',          // الاختبار الشفاهي — Convoqué test oral
        'accepted',           // مقبول نهائياً
        'rejected',           // مرفوض
        'withdrawn'           // تراجع المترشح
      ],
      message: 'Statut invalide'
    },
    default: 'pending'
  },

  // ══════════════════════════════════════════════════════════
  // استمارة الترشح — champs officiels البريد التونسي
  // Correspondant exactement aux champs du formulaire concours.poste.tn
  // ══════════════════════════════════════════════════════════
  nameArabic: {
    type: String,
    trim: true,
    maxlength: [120, 'الاسم بالعربية لا يتجاوز 120 حرفاً']
  },
  cinNumber: {
    type: String,
    trim: true,
    match: [/^\d{8}$/, 'رقم بطاقة التعريف يتكون من 8 أرقام بالضبط']
  },
  dateOfBirth: { type: Date },
  address: { type: String, trim: true, maxlength: 200 },
  postalCode: { type: String, trim: true, maxlength: 10 },
  mobilePhone: { type: String, trim: true, maxlength: 20 },
  // Lieu de travail souhaité (كامل تراب الجمهورية أو ولاية محددة)
  preferredWorkLocation: {
    type: String,
    trim: true,
    default: 'كامل تراب الجمهورية'
  },
  // Niveau scolaire présenté
  educationLevel: {
    type: String,
    enum: ['3ème secondaire', '4ème secondaire (Bac)', 'Bac+2', 'Bac+3 (Licence)', 'Bac+5 (Mastère/Ingénieur)', 'Doctorat', 'Autre'],
  },
  // Moyenne annuelle (معدل سنوي) — base du classement Phase 1
  annualAverage: {
    type: Number,
    min: [0, 'المعدل لا يمكن أن يكون سالبًا'],
    max: [20, 'المعدل لا يتجاوز 20'],
  },
  // Renseignements complémentaires (motivation libre)
  coverLetter: {
    type: String,
    trim: true,
    maxlength: [2000, 'رسالة التحفيز لا تتجاوز 2000 حرفًا']
  },

  // ══════════════════════════════════════════════════════════
  // وثائق الملف المرفوعة إلكترونياً — البلاغ الرسمي
  // PNG / JPG / PDF — max 5 Mo chacun
  // ══════════════════════════════════════════════════════════
  cinDoc: {
    type: String, // بطاقة التعريف الوطنية (الواجهة الأمامية فقط)
    trim: true
  },
  gradeReportDoc: {
    type: String, // بطاقة أعداد المعدل السنوي
    trim: true
  },
  schoolCertDoc: {
    type: String, // الشهادة المدرسية
    trim: true
  },
  drivingLicenseDoc: {
    type: String, // رخصة السياقة (الواجهة الأمامية — اختياري)
    trim: true
  },
  cvFile: {
    type: String, // السيرة الذاتية (اختياري، ينصح به)
    trim: true
  },

  // ══════════════════════════════════════════════════════════
  // SCORES — الترتيب التفاضلي الرسمي
  // Note finale = note_écrite + note_orale (sur 40)
  // En cas d'égalité → le plus jeune est prioritaire
  // ══════════════════════════════════════════════════════════
  writtenTestScore: { type: Number, min: 0, max: 20, default: null },
  writtenTestDate: { type: Date },
  writtenTestLocation: { type: String, trim: true },

  oralTestScore: { type: Number, min: 0, max: 20, default: null },
  oralTestDate: { type: Date },
  oralTestLocation: { type: String, trim: true },

  // Calculé automatiquement: writtenTestScore + oralTestScore
  totalScore: { type: Number, default: null },

  // ══════════════════════════════════════════════════════════
  // Notes internes recruteur
  // ══════════════════════════════════════════════════════════
  recruiterNotes: { type: String, trim: true, maxlength: 1000 },
  rejectionReason: { type: String, trim: true, maxlength: 500 },

  // ══════════════════════════════════════════════════════════
  // Timeline automatique
  // ══════════════════════════════════════════════════════════
  timeline: [{
    status: { type: String, required: true },
    date: { type: Date, default: Date.now },
    note: { type: String, trim: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  }],

  isRead: { type: Boolean, default: false },

}, { timestamps: true });

// Indexes
applicationSchema.index({ jobId: 1, candidateId: 1 }, { unique: true });
applicationSchema.index({ jobId: 1 });
applicationSchema.index({ candidateId: 1 });
applicationSchema.index({ status: 1 });
applicationSchema.index({ totalScore: -1 });
applicationSchema.index({ createdAt: -1 });

// Pre-save: timeline + totalScore
applicationSchema.pre('save', function(next) {
  if (!this.timeline) this.timeline = [];

  const msgs = {
    pending:           'تم إيداع ملف الترشح',
    initial_selection: 'تم قبول ملفك في الانتقاء الأولي — مبروك',
    written_test:      'أنت مدعو للاختبار الكتابي',
    oral_test:         'أنت مدعو للاختبار الشفاهي',
    accepted:          'تهانينا! تم قبولك نهائياً في الديوان الوطني للبريد',
    rejected:          'نأسف، لم يتم قبول ملفك في هذه المرحلة',
    withdrawn:         'تم سحب ملف ترشحك',
  };

  if (this.isNew) {
    this.timeline.push({ status: 'pending', note: msgs.pending });
  } else if (this.isModified('status')) {
    this.timeline.push({ status: this.status, note: msgs[this.status] || '' });
  }

  // Auto-calculate total score
  if (this.writtenTestScore != null && this.oralTestScore != null) {
    this.totalScore = Math.round((this.writtenTestScore + this.oralTestScore) * 100) / 100;
  } else if (this.writtenTestScore != null) {
    this.totalScore = this.writtenTestScore;
  }

  next();
});

// Virtual: statut en arabe
applicationSchema.virtual('statusAr').get(function() {
  const map = {
    pending:           'قيد الاستقبال',
    initial_selection: 'مقبول في الانتقاء الأولي',
    written_test:      'مدعو للاختبار الكتابي',
    oral_test:         'مدعو للاختبار الشفاهي',
    accepted:          'مقبول نهائياً ✓',
    rejected:          'مرفوض',
    withdrawn:         'تراجع عن الترشح',
  };
  return map[this.status] || this.status;
});

applicationSchema.virtual('ageInDays').get(function() {
  return Math.ceil(Math.abs(Date.now() - this.createdAt) / 86400000);
});

applicationSchema.methods.canBeModified = function() {
  return !['accepted', 'rejected', 'withdrawn'].includes(this.status);
};

applicationSchema.methods.hasRequiredDocs = function() {
  return !!(this.cinDoc && this.gradeReportDoc && this.schoolCertDoc);
};

// Marquer la candidature comme lue par le recruteur
applicationSchema.methods.markAsRead = function(userId) {
  this.isRead = true;
  this.readAt = new Date();
  this.readBy = userId;
  return this.save();
};

// Changer le statut avec ajout dans la timeline
applicationSchema.methods.changeStatus = function(newStatus, note, userId) {
  this.status = newStatus;
  if (!this.timeline) this.timeline = [];
  this.timeline.push({
    status: newStatus,
    date: new Date(),
    note: note || '',
    updatedBy: userId
  });
  return this.save();
};

applicationSchema.set('toJSON', { virtuals: true });
applicationSchema.set('toObject', { virtuals: true });

const Application = mongoose.model('Application', applicationSchema);
export default Application;
