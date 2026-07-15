import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import webhookRoutes from './routes/webhook.routes';
import documentRoutes from './routes/document.routes';
import chatRoutes from './routes/chat.routes';
import flashcardRoutes from './routes/flashcard.routes';
import quizRoutes from './routes/quiz.routes';
import analyticsRoutes from './routes/analytics.routes';

dotenv.config();

const app = express();
import { prisma } from './config/prisma';

app.use(cors());

import path from 'path';

// Webhook routes must come BEFORE express.json() because they need the raw body
app.use('/api/webhooks', webhookRoutes);

app.use(express.json());

// Serve local uploads
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Document routes
app.use('/api/documents', documentRoutes);

// Chat routes
app.use('/api/chats', chatRoutes);

// AI Generators
app.use('/api/flashcards', flashcardRoutes);
app.use('/api/quizzes', quizRoutes);
app.use('/api/analytics', analyticsRoutes);

app.get('/health', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).json({ status: 'ok', db: 'connected' });
  } catch (error) {
    res.status(500).json({ status: 'error', db: 'disconnected' });
  }
});

const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
