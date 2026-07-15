import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware';
import { generateQuiz, getQuizzes, evaluateSubjectiveAnswer } from '../controllers/quiz.controller';

const router = Router();

router.use(requireAuth);

router.post('/generate', generateQuiz as any);
router.get('/', getQuizzes as any);
router.post('/evaluate', evaluateSubjectiveAnswer as any);

export default router;
