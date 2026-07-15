import { Request, Response } from 'express';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { RequireAuthProp } from '@clerk/clerk-sdk-node';
import { searchSimilarChunks } from '../services/search.service';

import { prisma } from '../config/prisma';
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

interface AuthRequest extends Request {
  auth: RequireAuthProp<any>['auth'];
}

export const createChat = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const clerkId = req.auth.userId;
    const { title, documentId } = req.body;

    let user = await prisma.user.findUnique({ where: { clerkId } });
    if (!user) {
      user = await prisma.user.create({
        data: { clerkId, email: `local_${clerkId}@dev.com`, name: 'Study Buddy User' }
      });
    }

    const chat = await prisma.chat.create({
      data: {
        userId: user.id,
        title: title || 'New Chat',
        documentId: documentId || null
      }
    });

    res.status(201).json(chat);
  } catch (error) {
    console.error('Error creating chat:', error);
    res.status(500).json({ error: 'Failed to create chat' });
  }
};

export const getChats = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const clerkId = req.auth.userId;
    
    let user = await prisma.user.findUnique({ where: { clerkId } });
    if (!user) {
      user = await prisma.user.create({
        data: { clerkId, email: `local_${clerkId}@dev.com`, name: 'Study Buddy User' }
      });
    }

    const chats = await prisma.chat.findMany({
      where: { userId: user.id },
      orderBy: { updatedAt: 'desc' }
    });

    res.status(200).json(chats);
  } catch (error) {
    console.error('Error fetching chats:', error);
    res.status(500).json({ error: 'Failed to fetch chats' });
  }
};

export const getMessages = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params; // chatId
    
    const messages = await prisma.message.findMany({
      where: { chatId: id },
      orderBy: { createdAt: 'asc' }
    });

    res.status(200).json(messages);
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
};

export const streamMessage = async (req: AuthRequest, res: Response): Promise<void> => {
  const { id } = req.params; // chatId
  const { content } = req.body;

  try {
    // 1. Retrieve chat
    const chat = await prisma.chat.findUnique({ where: { id } });
    if (!chat) {
      res.status(404).json({ error: 'Chat not found' });
      return;
    }

    // 2. Save user message
    await prisma.message.create({
      data: {
        chatId: id,
        role: 'USER',
        content
      }
    });

    // 3. RAG: Find relevant context chunks if linked to a document
    let contextText = '';
    let citations = [];
    
    if (chat.documentId) {
      const contextChunks = await searchSimilarChunks(chat.documentId, content);
      contextText = contextChunks.map((c) => c.content).join('\n\n');
      citations = contextChunks.map((c) => ({ id: c.id, content: c.content }));
    }

    // 4. Prepare Prompt
    const systemInstruction = chat.documentId 
      ? `You are an AI Study Buddy. Answer the user's question based ONLY on the following context from their study material.
         If you cannot answer the question based on the context, say "I cannot find the answer to this in the provided material."
         
         Context:
         ${contextText}`
      : `You are a helpful AI Study Buddy. Answer the user's questions to the best of your ability.`;

    // 5. Streaming setup
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const model = genAI.getGenerativeModel({ 
      model: "gemini-2.5-flash",
      systemInstruction 
    });
    
    const result = await model.generateContentStream(content);

    let fullAiResponse = '';

    // 6. Stream chunks
    for await (const chunk of result.stream) {
      const chunkText = chunk.text();
      fullAiResponse += chunkText;
      res.write(`data: ${JSON.stringify({ text: chunkText })}\n\n`);
    }

    // 7. Save AI message
    await prisma.message.create({
      data: {
        chatId: id,
        role: 'AI',
        content: fullAiResponse,
        metadata: citations.length > 0 ? { citations } : null
      }
    });
    
    res.write('data: [DONE]\n\n');
    res.end();

    // 8. Update chat updatedAt
    await prisma.chat.update({
      where: { id },
      data: { updatedAt: new Date() }
    });

  } catch (error) {
    console.error('Error streaming message:', error);
    // If headers are already sent, we can't send a 500 status code normally.
    if (!res.headersSent) {
      res.status(500).json({ error: 'Failed to process message' });
    } else {
      res.write(`data: ${JSON.stringify({ error: 'Failed to generate response' })}\n\n`);
      res.write('data: [DONE]\n\n');
      res.end();
    }
  }
};

export const deleteChat = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const clerkId = req.auth.userId;
    const user = await prisma.user.findUnique({ where: { clerkId } });
    
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const chat = await prisma.chat.findUnique({ where: { id } });
    if (!chat || chat.userId !== user.id) {
       res.status(403).json({ error: 'Unauthorized' });
       return;
    }

    await prisma.chat.delete({ where: { id } });
    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Error deleting chat:', error);
    res.status(500).json({ error: 'Failed to delete chat' });
  }
};
