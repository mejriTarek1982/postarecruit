import mongoose from 'mongoose';

const ConvocationSchema = new mongoose.Schema(
  {
    candidate: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Candidat requis']
    },

    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      required: [true, 'Candidature requise']
    },

    job: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: [true, "Offre d'emploi requise"]
    },

    interviewDate: {
      type: Date,
      required: [true, "Date d'entretien requise"]
    },

    interviewTime: {
      type: String,
      required: [true, "Heure d'entretien requise"],
      trim: true
    },

    location: {
      type: String,
      required: [true, 'Lieu requis'],
      trim: true
    },

    type: {
      type: String,
      enum: {
        values: ['oral_interview', 'written_test', 'medical_visit', 'prise_de_fonction'],
        message: 'Type de convocation invalide'
      },
      default: 'oral_interview'
    },

    status: {
      type: String,
      enum: {
        values: ['sent', 'confirmed', 'cancelled'],
        message: 'Statut de convocation invalide'
      },
      default: 'sent'
    },

    note: {
      type: String,
      trim: true,
      maxlength: [1000, 'La remarque ne doit pas dépasser 1000 caractères']
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },

    emailSent: {
      type: Boolean,
      default: false
    },

    emailSentAt: {
      type: Date
    },

    notificationSent: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

// Index candidature (non unique pour permettre plusieurs types de convocations)
ConvocationSchema.index({ application: 1, type: 1 }, { unique: true });
ConvocationSchema.index({ candidate: 1 });
ConvocationSchema.index({ job: 1 });
ConvocationSchema.index({ interviewDate: 1 });
ConvocationSchema.index({ status: 1 });

// Label lisible du type
ConvocationSchema.virtual('typeLabel').get(function () {
  const map = {
    oral_interview:    'Entretien oral',
    written_test:      'Test écrit',
    medical_visit:     'Visite médicale',
    prise_de_fonction: 'Prise de fonction',
  };
  return map[this.type] || this.type;
});

// Label lisible du statut
ConvocationSchema.virtual('statusLabel').get(function () {
  const map = {
    sent:      'Envoyée',
    confirmed: 'Confirmée',
    cancelled: 'Annulée',
  };
  return map[this.status] || this.status;
});

ConvocationSchema.set('toJSON',   { virtuals: true });
ConvocationSchema.set('toObject', { virtuals: true });

const Convocation = mongoose.model('Convocation', ConvocationSchema);
export default Convocation;
