import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';

dotenv.config();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

export const generateEmbedding = async (text: string): Promise<number[]> => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is missing');
  }
  
  // gemini-embedding-001 supports outputDimensionality
  const model = genAI.getGenerativeModel({ model: 'gemini-embedding-001' });
  const result = await model.embedContent({
    content: { parts: [{ text }] },
    outputDimensionality: 768
  } as any);
  
  if (!result.embedding.values) {
    throw new Error('Failed to generate embedding');
  }

  return result.embedding.values;
};
