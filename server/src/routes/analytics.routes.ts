import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware';
import { getProgress } from '../controllers/analytics.controller';

const router = Router();

router.use(requireAuth);

router.get('/progress', getProgress as any);

export default router;
