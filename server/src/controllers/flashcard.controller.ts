import { Request, Response } from 'express';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { RequireAuthProp } from '@clerk/clerk-sdk-node';

import { prisma } from '../config/prisma';
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

interface AuthRequest extends Request {
  auth: RequireAuthProp<any>['auth'];
}

export const generateFlashcards = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { documentId } = req.body;
    const clerkId = req.auth.userId;

    let user = await prisma.user.findUnique({ where: { clerkId } });
    if (!user) {
      user = await prisma.user.create({
        data: { clerkId, email: `local_${clerkId}@dev.com`, name: 'Study Buddy User' }
      });
    }

    // Retrieve document chunks
    const chunks = await prisma.chunk.findMany({ 
      where: { documentId },
      orderBy: { index: 'asc' }
    });

    if (chunks.length === 0) {
      res.status(400).json({ error: 'No content found for this document' });
      return;
    }

    // Limit context size to avoid hitting max token limits unnecessarily
    const fullText = chunks.map(c => c.content).join('\n\n').substring(0, 30000);

    const prompt = `
      Analyze the following study material and generate exactly 10 highly effective flashcards.
      Focus on key concepts, definitions, and important facts.
      Output ONLY a valid JSON array of objects. Each object must have a "question" (string) and an "answer" (string).
      Do not include markdown blocks like \`\`\`json. Just output the raw JSON array.
      
      Material:
      ${fullText}
    `;

    const model = genAI.getGenerativeModel({ 
      model: "gemini-2.5-flash", 
      generationConfig: { responseMimeType: "application/json" } 
    });

    const result = await model.generateContent(prompt);
    let responseText = result.response.text();
    responseText = responseText.replace(/```json/gi, '').replace(/```/g, '').trim();
    const flashcardsData = JSON.parse(responseText);

    if (!Array.isArray(flashcardsData)) {
      throw new Error("Invalid output format from AI");
    }

    // Save to DB
    const createdFlashcards = await prisma.$transaction(
      flashcardsData.map((fc: any) => prisma.flashcard.create({
        data: {
          documentId,
          userId: user.id,
          question: fc.question,
          answer: fc.answer,
        }
      }))
    );

    res.status(201).json(createdFlashcards);
  } catch (error) {
    console.error('Error generating flashcards:', error);
    res.status(500).json({ error: 'Failed to generate flashcards' });
  }
};

export const getFlashcards = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { documentId } = req.params;
    const flashcards = await prisma.flashcard.findMany({
      where: { documentId },
      orderBy: { createdAt: 'desc' }
    });

    res.status(200).json(flashcards);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch flashcards' });
  }
};

export const updateFlashcardStatus = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { status } = req.body; // NEW, LEARNING, REVIEW, MASTERED
    
    // Spaced repetition simulation: simply push next review date out based on status
    let daysToAdd = 1;
    if (status === 'LEARNING') daysToAdd = 1;
    if (status === 'REVIEW') daysToAdd = 3;
    if (status === 'MASTERED') daysToAdd = 7;

    const nextReviewDate = new Date();
    nextReviewDate.setDate(nextReviewDate.getDate() + daysToAdd);

    const updated = await prisma.flashcard.update({
      where: { id },
      data: { status, nextReviewDate }
    });

    res.status(200).json(updated);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update flashcard' });
  }
};
