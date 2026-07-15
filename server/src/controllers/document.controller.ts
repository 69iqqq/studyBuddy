import { Request, Response } from 'express';
import { RequireAuthProp } from '@clerk/clerk-sdk-node';
import { processDocumentEmbeddings } from '../services/embedding.service';
import fs from 'fs/promises';
import path from 'path';

import { prisma } from '../config/prisma';

// Add auth property to Request
interface AuthRequest extends Request {
  auth: RequireAuthProp<any>['auth'];
}

export const uploadDocument = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const clerkId = req.auth.userId;
    const file = req.file;

    if (!file) {
      res.status(400).json({ error: 'No file uploaded' });
      return;
    }

    let user = await prisma.user.findUnique({
      where: { clerkId }
    });

    if (!user) {
      user = await prisma.user.create({
        data: { clerkId, email: `local_${clerkId}@dev.com`, name: 'Study Buddy User' }
      });
    }

    // Save to local uploads folder to bypass Cloudinary strict ACL
    const uploadDir = path.join(__dirname, '../../uploads');
    await fs.mkdir(uploadDir, { recursive: true });
    
    // Clean filename to prevent issues
    const cleanName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
    const fileName = `${Date.now()}-${cleanName}`;
    const filePath = path.join(uploadDir, fileName);
    
    await fs.writeFile(filePath, file.buffer);
    
    const fileUrl = `http://localhost:4000/uploads/${fileName}`;

    // Save Document Record in DB
    const document = await prisma.document.create({
      data: {
        userId: user.id,
        title: file.originalname,
        fileUrl: fileUrl,
        fileType: file.mimetype,
        status: 'PENDING',
      }
    });

    // Trigger AI processing asynchronously (do not await)
    processDocumentEmbeddings(document.id, file.buffer).catch(console.error);

    res.status(201).json(document);
  } catch (error) {
    console.error('Error uploading document:', error);
    res.status(500).json({ error: 'Upload failed' });
  }
};

export const getDocuments = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const clerkId = req.auth.userId;

    let user = await prisma.user.findUnique({
      where: { clerkId }
    });

    if (!user) {
      user = await prisma.user.create({
        data: { clerkId, email: `local_${clerkId}@dev.com`, name: 'Study Buddy User' }
      });
    }

    const documents = await prisma.document.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' }
    });

    res.status(200).json(documents);
  } catch (error) {
    console.error('Error fetching documents:', error);
    res.status(500).json({ error: 'Failed to fetch documents' });
  }
};

export const deleteDocument = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const clerkId = req.auth.userId;
    const user = await prisma.user.findUnique({ where: { clerkId } });
    
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const doc = await prisma.document.findUnique({ where: { id } });
    if (!doc || doc.userId !== user.id) {
       res.status(403).json({ error: 'Unauthorized' });
       return;
    }

    await prisma.document.delete({ where: { id } });
    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Error deleting document:', error);
    res.status(500).json({ error: 'Failed to delete document' });
  }
};
