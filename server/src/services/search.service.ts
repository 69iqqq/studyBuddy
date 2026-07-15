import { generateEmbedding } from './gemini.service';

import { prisma } from '../config/prisma';

export const searchSimilarChunks = async (documentId: string, query: string, limit: number = 3) => {
  // Generate embedding for the user's question
  const queryVector = await generateEmbedding(query);
  const vectorLiteral = `[${queryVector.join(',')}]`;

  // Perform Vector Search using pgvector's L2 distance operator (<->)
  const results = await prisma.$queryRaw`
    SELECT 
      c."id", 
      c."content", 
      c."pageNumber",
      e."vector" <-> ${vectorLiteral}::vector AS distance
    FROM "Chunk" c
    JOIN "Embedding" e ON c."id" = e."chunkId"
    WHERE c."documentId" = ${documentId}
    ORDER BY distance ASC
    LIMIT ${limit};
  `;
  
  return results as Array<{ id: string; content: string; pageNumber: number | null; distance: number }>;
};
