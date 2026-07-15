import fetch from 'node-fetch';
const pdfParse = require('pdf-parse');
import mammoth from 'mammoth';

export const extractTextFromBuffer = async (buffer: Buffer, fileType: string): Promise<string> => {
  try {
    // Extract text based on file type
    if (fileType.includes('pdf')) {
      const data = await pdfParse(buffer);
      return data.text;
    } 
    
    if (fileType.includes('wordprocessingml.document') || fileType.includes('docx')) {
      const result = await mammoth.extractRawText({ buffer });
      return result.value;
    }
    
    if (fileType.includes('text/plain')) {
      return buffer.toString('utf-8');
    }

    throw new Error(`Unsupported file type for extraction: ${fileType}`);
  } catch (error) {
    console.error('Error extracting text from buffer:', error);
    throw error;
  }
};

export const extractTextFromUrl = async (url: string, fileType: string): Promise<string> => {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to fetch file from Cloudinary: ${response.statusText}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    return await extractTextFromBuffer(buffer, fileType);
  } catch (error) {
    console.error('Error extracting text:', error);
    throw error;
  }
};
