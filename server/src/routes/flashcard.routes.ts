import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware';
import { generateFlashcards, getFlashcards, updateFlashcardStatus } from '../controllers/flashcard.controller';

const router = Router();

router.use(requireAuth);

router.post('/generate', generateFlashcards as any);
router.get('/:documentId', getFlashcards as any);
router.patch('/:id', updateFlashcardStatus as any);

export default router;
