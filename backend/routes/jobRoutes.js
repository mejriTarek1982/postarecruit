import express from 'express';
import {
  getJobs, getJobById, createJob, updateJob, deleteJob,
  getMyJobs, getRecruiterJobStats, getRecommendedJobs, advancedSearch
} from '../controllers/jobController.js';
import { protect, checkRecruiterAccess, checkCandidateAccess } from '../middleware/auth.js';
import {
  validateCreateJob, validateUpdateJob, validatePagination,
  validateSearch, validateMongoId, handleValidationErrors
} from '../middleware/validation.js';

const router = express.Router();

// ── RÈGLE CRITIQUE: routes nommées AVANT /:id ─────────────────────────────
// Sinon Express intercepte 'recruiter', 'recommendations' comme des IDs MongoDB

// Publiques
router.get('/', validatePagination, validateSearch, getJobs);
router.post('/search', advancedSearch);

// Protégées nommées — AVANT /:id
router.get('/recommendations/for-me', protect, checkCandidateAccess, getRecommendedJobs);
router.get('/recruiter/my-jobs',       protect, checkRecruiterAccess, validatePagination, getMyJobs);
router.get('/recruiter/stats',         protect, checkRecruiterAccess, getRecruiterJobStats);
router.post('/recruiter/create',       protect, checkRecruiterAccess, validateCreateJob, createJob);

// Routes avec ID — EN DERNIER
router.get('/:id',    validateMongoId('id'), getJobById);          // public
router.put('/:id',    protect, validateUpdateJob, updateJob);
router.delete('/:id', protect, validateMongoId('id'), deleteJob);

export default router;
