import { Request, Response } from 'express';
import { PrismaClient, QuestionType } from '@prisma/client';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { RequireAuthProp } from '@clerk/clerk-sdk-node';

import { prisma } from '../config/prisma';
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

interface AuthRequest extends Request {
  auth: RequireAuthProp<any>['auth'];
}

export const generateQuiz = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { documentId, title } = req.body;
    const clerkId = req.auth.userId;

    let user = await prisma.user.findUnique({ where: { clerkId } });
    if (!user) {
      user = await prisma.user.create({
        data: { clerkId, email: `local_${clerkId}@dev.com`, name: 'Study Buddy User' }
      });
    }

    const chunks = await prisma.chunk.findMany({ where: { documentId } });
    const fullText = chunks.map(c => c.content).join('\n\n').substring(0, 30000);

    const prompt = `
      Analyze the following study material and generate a quiz with exactly 5 multiple-choice questions (MCQ) and 2 subjective questions (SUBJECTIVE).
      Output ONLY a valid JSON array of objects representing the questions.
      
      For MCQ type, the object should have:
      "type": "MCQ", "question": string, "options": string[] (exactly 4), "correctAnswer": string (must match one option exactly)
      
      For SUBJECTIVE type, the object should have:
      "type": "SUBJECTIVE", "question": string, "correctAnswer": string (a comprehensive ideal answer or rubric)

      Do not include markdown blocks. Output raw JSON array.
      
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
    const questionsData = JSON.parse(responseText);

    // Save Quiz
    const quiz = await prisma.quiz.create({
      data: {
        documentId,
        userId: user.id,
        title: title || 'New Quiz',
        totalScore: 0,
      }
    });

    // Save Questions
    await prisma.$transaction(
      questionsData.map((q: any) => prisma.quizQuestion.create({
        data: {
          quizId: quiz.id,
          type: q.type as QuestionType,
          question: q.question,
          options: q.type === 'MCQ' ? q.options : null,
          correctAnswer: q.correctAnswer
        }
      }))
    );

    res.status(201).json(quiz);
  } catch (error) {
    console.error('Error generating quiz:', error);
    res.status(500).json({ error: 'Failed to generate quiz' });
  }
};

export const evaluateSubjectiveAnswer = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { questionId, userAnswer } = req.body;

    const question = await prisma.quizQuestion.findUnique({ where: { id: questionId } });
    if (!question || question.type !== 'SUBJECTIVE') {
      res.status(400).json({ error: 'Invalid question' });
      return;
    }

    const prompt = `
      You are an expert teacher grading a student's answer.
      Question: ${question.question}
      Ideal Answer / Rubric: ${question.correctAnswer}
      Student Answer: ${userAnswer}
      
      Evaluate the student's answer. Output ONLY a valid JSON object with:
      "isCorrect" (boolean): true if the student demonstrated understanding of the core concept.
      "feedback" (string): brief, constructive feedback explaining why it is correct or incorrect.
    `;

    const model = genAI.getGenerativeModel({ 
      model: "gemini-2.5-flash", 
      generationConfig: { responseMimeType: "application/json" } 
    });

    const result = await model.generateContent(prompt);
    let responseText = result.response.text();
    responseText = responseText.replace(/```json/gi, '').replace(/```/g, '').trim();
    const evaluation = JSON.parse(responseText);

    // Update the question with the user's response and correctness
    await prisma.quizQuestion.update({
      where: { id: questionId },
      data: {
        userResponse: userAnswer,
        isCorrect: evaluation.isCorrect
      }
    });

    res.status(200).json(evaluation);
  } catch (error) {
    console.error('Error evaluating answer:', error);
    res.status(500).json({ error: 'Evaluation failed' });
  }
};

export const getQuizzes = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const clerkId = req.auth.userId;
    let user = await prisma.user.findUnique({ where: { clerkId } });
    
    if (!user) {
      user = await prisma.user.create({
        data: { clerkId, email: `local_${clerkId}@dev.com`, name: 'Study Buddy User' }
      });
    }

    const quizzes = await prisma.quiz.findMany({
      where: { userId: user.id },
      include: { questions: true },
      orderBy: { createdAt: 'desc' }
    });

    res.status(200).json(quizzes);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch quizzes' });
  }
};
