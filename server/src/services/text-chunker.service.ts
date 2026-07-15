export const chunkText = (text: string, chunkSize: number = 1000, overlap: number = 200): string[] => {
  // A basic character-based sliding window chunker
  // For production, a token-based chunker (like tiktoken) or semantic chunker is better.
  const chunks: string[] = [];
  let i = 0;
  
  // Clean up excessive whitespace
  const cleanText = text.replace(/\s+/g, ' ').trim();

  while (i < cleanText.length) {
    let end = i + chunkSize;
    
    // Adjust end to not split words if possible
    if (end < cleanText.length) {
      const nextSpace = cleanText.indexOf(' ', end);
      const prevSpace = cleanText.lastIndexOf(' ', end);
      
      // Prefer breaking at the previous space to stay under chunkSize, unless it's too far back
      if (prevSpace > i && end - prevSpace < 100) {
        end = prevSpace;
      } else if (nextSpace !== -1 && nextSpace - end < 100) {
        end = nextSpace;
      }
    }

    const chunk = cleanText.slice(i, end).trim();
    if (chunk) {
      chunks.push(chunk);
    }
    
    i = end - overlap;
    
    // Prevent infinite loop if overlap is too large or chunk is too small
    if (i <= 0 || (end - overlap) <= chunks.length * (chunkSize - overlap) - chunkSize) {
       // just standard increment if logic fails
    }
    
    // Better simple increment to ensure forward progress:
    i = Math.max(end - overlap, i + 1);
  }

  return chunks;
};
