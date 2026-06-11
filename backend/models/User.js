import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
  firstName: {
    type: String,
    required: [true, 'Le prénom est requis'],
    trim: true,
    maxlength: [50, 'Le prénom ne peut pas dépasser 50 caractères']
  },
  lastName: {
    type: String,
    required: [true, 'Le nom est requis'],
    trim: true,
    maxlength: [50, 'Le nom ne peut pas dépasser 50 caractères']
  },
  // ── Champs officiels البريد التونسي ─────────────────────────────────
  nameArabic: { type: String, trim: true, maxlength: 120 },
  cinNumber:  { type: String, trim: true, match: [/^\d{8}$/, 'CIN: 8 chiffres'] },
  dateOfBirth:{ type: Date },
  address:    { type: String, trim: true, maxlength: 200 },
  adresse:    { type: String, trim: true, maxlength: 200 },
  postalCode: { type: String, trim: true, maxlength: 10 },
  gouvernorat:{ type: String, trim: true, maxlength: 50 },
  ville:      { type: String, trim: true, maxlength: 50 },
  annualAverage: { type: Number, min: 0, max: 20 },
  diplome:    { type: String, trim: true },
  domaine:    { type: String, trim: true },
  situationActuelle: { type: String, trim: true },
  email: {
    type: String,
    required: [true, 'L\'email est requis'],
    unique: true,  // Gardé ici unique
    lowercase: true,
    trim: true,
    match: [
      /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
      'Veuillez entrer un email valide'
    ]
  },
  password: {
    type: String,
    required: [true, 'Le mot de passe est requis'],
    minlength: [6, 'Le mot de passe doit contenir au moins 6 caractères'],
    select: false
  },
  role: {
    type: String,
    enum: ['candidate', 'recruiter', 'admin'],
    default: 'candidate'
  },
  phone: {
    type: String,
    trim: true,
    maxlength: [20, 'Le numéro de téléphone ne peut pas dépasser 20 caractères']
  },
  skills: [{
    type: String,
    trim: true
  }],
  experience: {
    type: String,
    trim: true
  },
  education: {
    type: String,
    trim: true
  },
  resume: {
    type: String,
    trim: true
  },
  company: {
    type: String,
    trim: true,
    maxlength: [100, 'Le nom de l\'entreprise ne peut pas dépasser 100 caractères']
  },
  companyDescription: {
    type: String,
    trim: true,
    maxlength: [1000, 'La description de l\'entreprise ne peut pas dépasser 1000 caractères']
  },
  profilePicture: {
    type: String,
    trim: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  lastLogin: {
    type: Date
  },
  emailVerified: {
    type: Boolean,
    default: false
  },
  emailVerificationToken: {
    type: String
  },
  passwordResetToken: {
    type: String
  },
  passwordResetExpires: {
    type: Date
  }
}, {
  timestamps: true
});

// Indexs sans doublon sur email
userSchema.index({ role: 1 });
userSchema.index({ skills: 1 });
userSchema.index({ company: 1 });

// Middleware pour hasher le mot de passe avant sauvegarde
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();

  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.getPublicProfile = function() {
  const userObject = this.toObject();
  delete userObject.password;
  delete userObject.emailVerificationToken;
  delete userObject.passwordResetToken;
  delete userObject.passwordResetExpires;
  return userObject;
};

userSchema.virtual('fullName').get(function() {
  return `${this.firstName} ${this.lastName}`;
});

userSchema.set('toJSON', { virtuals: true });

const User = mongoose.model('User', userSchema);

export default User;
