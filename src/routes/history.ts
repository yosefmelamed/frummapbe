import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';

const router = Router();
router.use(requireAuth);

const RecordSchema = z.object({
  query:       z.string().min(1).max(200).trim(),
  category:    z.string().optional(),
  resultCount: z.number().int().min(0).optional(),
});

// GET /api/history — get recent search history (last 50)
router.get('/', async (req: Request, res: Response) => {
  try {
    const history = await prisma.searchHistory.findMany({
      where:   { userId: req.user!.sub },
      orderBy: { createdAt: 'desc' },
      take:    50,
      select:  { id: true, query: true, category: true, resultCount: true, createdAt: true },
    });
    // Deduplicate — keep only most recent occurrence of each query string
    const seen = new Set<string>();
    const deduped = history.filter(h => {
      const key = `${h.query}|${h.category ?? ''}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    return res.json(deduped.slice(0, 20)); // return max 20 unique
  } catch (err) {
    console.error('[GET /history]', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/history — record a search
router.post('/', validate(RecordSchema), async (req: Request, res: Response) => {
  try {
    const { query, category, resultCount } = req.body;
    await prisma.searchHistory.create({
      data: { userId: req.user!.sub, query, category, resultCount },
    });
    return res.status(201).json({ ok: true });
  } catch (err) {
    console.error('[POST /history]', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/history — clear all history
router.delete('/', async (req: Request, res: Response) => {
  try {
    await prisma.searchHistory.deleteMany({ where: { userId: req.user!.sub } });
    return res.json({ message: 'History cleared' });
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/history/:id — remove single entry
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    await prisma.searchHistory.deleteMany({
      where: { id: req.params.id, userId: req.user!.sub },
    });
    return res.json({ message: 'Entry removed' });
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
