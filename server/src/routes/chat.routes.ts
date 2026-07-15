import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware';
import { createChat, getChats, getMessages, streamMessage, deleteChat } from '../controllers/chat.controller';

const router = Router();

router.use(requireAuth);

router.post('/', createChat as any);
router.get('/', getChats as any);
router.get('/:id/messages', getMessages as any);
router.post('/:id/messages', streamMessage as any);
router.delete('/:id', deleteChat as any);

export default router;
