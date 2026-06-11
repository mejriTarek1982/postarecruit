import mongoose from 'mongoose';
import crypto from 'crypto';

const StandaloneConvocationSchema = new mongoose.Schema(
  {
    // Identité du candidat (saisie manuelle)
    candidateFirstName: {
      type: String,
      required: [true, 'Prénom requis'],
      trim: true,
    },
    candidateLastName: {
      type: String,
      required: [true, 'Nom requis'],
      trim: true,
    },
    candidateEmail: {
      type: String,
      trim: true,
      lowercase: true,
    },
    candidateCin: {
      type: String,
      trim: true,
    },
    // Référence directe au compte candidat (si connu)
    candidateUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },

    // Détails de l'entretien
    jobTitle: {
      type: String,
      required: [true, 'Intitulé du poste requis'],
      trim: true,
    },
    jobReference: {
      type: String,
      trim: true,
    },
    interviewDate: {
      type: Date,
      required: [true, "Date d'entretien requise"],
    },
    interviewTime: {
      type: String,
      required: [true, "Heure d'entretien requise"],
      trim: true,
    },
    location: {
      type: String,
      required: [true, 'Lieu requis'],
      trim: true,
    },
    type: {
      type: String,
      enum: ['oral_interview', 'written_test', 'medical_visit'],
      default: 'oral_interview',
    },
    note: {
      type: String,
      trim: true,
      maxlength: [1000, 'La remarque ne doit pas dépasser 1000 caractères'],
    },

    // Token unique pour accès public (impression)
    printToken: {
      type: String,
      unique: true,
    },

    // Statut
    status: {
      type: String,
      enum: ['sent', 'confirmed', 'cancelled'],
      default: 'sent',
    },

    // Créé par
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },

    emailSent: { type: Boolean, default: false },
    emailSentAt: { type: Date },
  },
  { timestamps: true }
);

// Générer un token unique avant la sauvegarde
StandaloneConvocationSchema.pre('save', function (next) {
  if (!this.printToken) {
    this.printToken = crypto.randomBytes(32).toString('hex');
  }
  next();
});

StandaloneConvocationSchema.index({ printToken: 1 });
StandaloneConvocationSchema.index({ createdBy: 1 });
StandaloneConvocationSchema.index({ candidateLastName: 1 });

const StandaloneConvocation = mongoose.model('StandaloneConvocation', StandaloneConvocationSchema);
export default StandaloneConvocation;
