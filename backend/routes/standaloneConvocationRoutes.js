import express from 'express';
import {
  createStandaloneConvocation,
  getAllStandaloneConvocations,
  getConvocationByPrintToken,
  cancelStandaloneConvocation,
  createBulkConvocations,
  getCandidateStandaloneConvocations,
} from '../controllers/standaloneConvocationController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// ── Route PUBLIQUE (impression sans login) ──
router.get('/print/:token', getConvocationByPrintToken);

// ── Routes protégées ──
router.use(protect);

// Candidat : ses propres convocations (par email)
router.get('/my', authorize('candidate'), getCandidateStandaloneConvocations);

// Recruteur / Admin : créer (individuelle)
router.post('/', authorize('recruiter', 'admin'), createStandaloneConvocation);

// Recruteur / Admin : créer en masse (collective)
router.post('/bulk', authorize('recruiter', 'admin'), createBulkConvocations);

// Recruteur / Admin : liste
router.get('/', authorize('recruiter', 'admin'), getAllStandaloneConvocations);

// Recruteur / Admin : annuler
router.delete('/:id', authorize('recruiter', 'admin'), cancelStandaloneConvocation);

export default router;
