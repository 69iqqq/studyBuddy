import { Router } from 'express';
import express from 'express';
import { handleClerkWebhook } from '../controllers/webhook.controller';

const router = Router();

// Clerk webhook requires raw body for verification
router.post(
  '/clerk',
  express.raw({ type: 'application/json' }),
  handleClerkWebhook
);

export default router;
