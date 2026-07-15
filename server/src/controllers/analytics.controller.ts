import { Request, Response } from 'express';
import { RequireAuthProp } from '@clerk/clerk-sdk-node';

import { prisma } from '../config/prisma';

interface AuthRequest extends Request {
  auth: RequireAuthProp<any>['auth'];
}

export const getProgress = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const clerkId = req.auth.userId;

    const user = await prisma.user.findUnique({ where: { clerkId } });
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const userId = user.id;

    // Aggregate flashcard stats
    const flashcards = await prisma.flashcard.findMany({ where: { userId } });
    const masteredCount = flashcards.filter(f => f.status === 'MASTERED').length;
    const reviewCount = flashcards.filter(f => f.status === 'REVIEW').length;
    const learningCount = flashcards.filter(f => f.status === 'LEARNING').length;
    const newCount = flashcards.filter(f => f.status === 'NEW').length;
    
    // Aggregate quiz stats
    const quizzes = await prisma.quiz.findMany({ where: { userId }, include: { questions: true } });
    let totalQuestions = 0;
    let correctAnswers = 0;

    quizzes.forEach(q => {
      q.questions.forEach(question => {
        if (question.userResponse) {
          totalQuestions++;
          if (question.isCorrect) correctAnswers++;
        }
      });
    });

    const quizScorePercentage = totalQuestions > 0 ? Math.round((correctAnswers / totalQuestions) * 100) : 0;
    
    // Calculate a basic mastery score
    const totalCards = flashcards.length;
    const cardMastery = totalCards === 0 ? 0 : (masteredCount / totalCards) * 100;
    
    // Weighted mastery level
    const masteryPercentage = Math.round((cardMastery * 0.6) + (quizScorePercentage * 0.4));

    // Upsert logic for Progress table (using findFirst + create/update since no compound unique constraint)
    const existingProgress = await prisma.progress.findFirst({
      where: { userId, topic: 'Overall' }
    });

    if (existingProgress) {
      await prisma.progress.update({
        where: { id: existingProgress.id },
        data: { masteryLevel: masteryPercentage }
      });
    } else {
      await prisma.progress.create({
        data: { userId, topic: 'Overall', masteryLevel: masteryPercentage }
      });
    }

    res.status(200).json({
      masteryPercentage,
      flashcardStats: { 
        new: newCount, 
        learning: learningCount, 
        review: reviewCount,
        mastered: masteredCount 
      },
      quizStats: {
        totalQuizzes: quizzes.length,
        averageScore: quizScorePercentage
      }
    });
  } catch (error) {
    console.error('Error fetching analytics:', error);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
};
