import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware';
import { upload } from '../middlewares/upload.middleware';
import { uploadDocument, getDocuments, deleteDocument } from '../controllers/document.controller';

const router = Router();

// Protect all document routes with Clerk auth middleware
router.use(requireAuth);

// Upload a document (handles single file named 'file')
router.post('/', upload.single('file'), uploadDocument as any);

// List all documents for the user
router.get('/', getDocuments as any);

// Delete a document
router.delete('/:id', deleteDocument as any);

export default router;
