import { extractTextFromBuffer } from './document-parser.service';
import { chunkText } from './text-chunker.service';
import { generateEmbedding } from './gemini.service';

import { prisma } from '../config/prisma';

export const processDocumentEmbeddings = async (documentId: string, fileBuffer?: Buffer): Promise<void> => {
  try {
    // 1. Fetch document from DB
    const document = await prisma.document.findUnique({ where: { id: documentId } });
    
    if (!document) {
      throw new Error(`Document ${documentId} not found`);
    }

    // Update status to PROCESSING
    await prisma.document.update({
      where: { id: documentId },
      data: { status: 'PROCESSING' }
    });

    // 2. Extract Text
    let text = '';
    if (fileBuffer) {
      text = await extractTextFromBuffer(fileBuffer, document.fileType);
    } else {
      // Fallback if no buffer provided (e.g. retry mechanism)
      const { extractTextFromUrl } = await import('./document-parser.service');
      text = await extractTextFromUrl(document.fileUrl, document.fileType);
    }
    
    if (!text || text.trim() === '') {
      throw new Error('Extracted text is empty');
    }

    // 3. Chunk Text
    const chunks = chunkText(text);

    // 4. Generate Embeddings & Save to DB
    for (let i = 0; i < chunks.length; i++) {
      const content = chunks[i];
      
      // Save chunk text
      const chunkRecord = await prisma.chunk.create({
        data: {
          documentId,
          content,
          index: i
        }
      });

      // Generate embedding vector
      const vector = await generateEmbedding(content);
      
      // Format vector array for pgvector literal: '[1.1, 2.2, ...]'
      const vectorLiteral = `[${vector.join(',')}]`;

      // Save vector via raw SQL (since Prisma's Unsupported("vector") requires it)
      await prisma.$executeRaw`
        INSERT INTO "Embedding" ("id", "chunkId", "vector", "createdAt")
        VALUES (gen_random_uuid(), ${chunkRecord.id}::text, ${vectorLiteral}::vector, NOW())
      `;
    }

    // 5. Update status to COMPLETED
    await prisma.document.update({
      where: { id: documentId },
      data: { status: 'COMPLETED' }
    });
    
    console.log(`Successfully processed embeddings for document ${documentId}`);
  } catch (error) {
    console.error(`Error processing document ${documentId}:`, error);
    
    // Mark as FAILED
    await prisma.document.update({
      where: { id: documentId },
      data: { status: 'FAILED' }
    }).catch(e => console.error('Could not update status to FAILED', e));
  }
};
