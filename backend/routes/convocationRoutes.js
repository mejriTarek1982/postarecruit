import express from 'express';
import {
  createConvocation,
  createBulkConvocations,
  getMyConvocations,
  getAllConvocations,
  getConvocationById,
  updateConvocationStatus,
  cancelConvocation,
} from '../controllers/convocationController.js';
import { protect, authorize, checkCandidateAccess } from '../middleware/auth.js';

const router = express.Router();

// Toutes les routes nécessitent une authentification
router.use(protect);

// Candidat : ses propres convocations
router.get('/my', checkCandidateAccess, getMyConvocations);

// Recruteur / Admin : créer (individuelle)
router.post('/', authorize('recruiter', 'admin'), createConvocation);

// Recruteur / Admin : envoi groupé (bulk — candidats acceptés)
router.post('/bulk', authorize('recruiter', 'admin'), createBulkConvocations);

// Recruteur / Admin : liste globale
router.get('/', authorize('recruiter', 'admin'), getAllConvocations);

// Commun : détail (permissions vérifiées dans le contrôleur)
router.get('/:id', getConvocationById);

// Recruteur / Admin : modifier statut
router.put('/:id/status', authorize('recruiter', 'admin'), updateConvocationStatus);

// Recruteur / Admin : annuler
router.delete('/:id', authorize('recruiter', 'admin'), cancelConvocation);

export default router;

