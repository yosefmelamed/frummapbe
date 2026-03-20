import { Router, Request, Response } from 'express';
import { requireAuth, requireAdmin } from '../middleware/auth';
import { getPresignedUploadUrl, type UploadFolder } from '../lib/r2';

const router = Router();
const ALLOWED_MIME = ['image/jpeg','image/png','image/webp','image/gif'];
const ALLOWED_FOLDERS: UploadFolder[] = ['amenities','events','avatars','newsletter'];

// POST /api/upload/presign — get a presigned URL to upload directly to R2
router.post('/presign', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  const { mimeType, folder } = req.body;
  if (!ALLOWED_MIME.includes(mimeType)) {
    return res.status(400).json({ error: `Unsupported file type. Allowed: ${ALLOWED_MIME.join(', ')}` });
  }
  if (!ALLOWED_FOLDERS.includes(folder)) {
    return res.status(400).json({ error: `Invalid folder. Allowed: ${ALLOWED_FOLDERS.join(', ')}` });
  }
  try {
    const result = await getPresignedUploadUrl(folder, mimeType);
    return res.json(result);
  } catch (err) {
    console.error('[upload/presign]', err);
    return res.status(500).json({ error: 'Failed to generate upload URL' });
  }
});

export default router;
