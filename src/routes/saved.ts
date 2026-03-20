import { Router, Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/auth';

const router = Router();
router.use(requireAuth);

// GET /api/saved — get all saved items for current user
router.get('/', async (req: Request, res: Response) => {
  try {
    const saved = await prisma.savedItem.findMany({
      where: { userId: req.user!.sub },
      orderBy: { createdAt: 'desc' },
    });
    // Return just the amenityIds — frontend already has full amenity data
    return res.json({
      amenityIds: saved.map(s => s.amenityId),
      total: saved.length,
    });
  } catch (err) {
    console.error('[GET /saved]', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/saved/:amenityId — save/like an item
router.post('/:amenityId', async (req: Request, res: Response) => {
  try {
    const { amenityId } = req.params;
    await prisma.savedItem.upsert({
      where:  { userId_amenityId: { userId: req.user!.sub, amenityId } },
      create: { userId: req.user!.sub, amenityId },
      update: {}, // already saved — no-op
    });
    return res.status(201).json({ saved: true, amenityId });
  } catch (err) {
    console.error('[POST /saved]', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/saved/:amenityId — unsave/unlike an item
router.delete('/:amenityId', async (req: Request, res: Response) => {
  try {
    const { amenityId } = req.params;
    await prisma.savedItem.deleteMany({
      where: { userId: req.user!.sub, amenityId },
    });
    return res.json({ saved: false, amenityId });
  } catch (err) {
    console.error('[DELETE /saved]', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
