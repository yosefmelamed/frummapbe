import { Router, Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { requireAuth, requireAdmin } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { EventSchema, EventUpdateSchema } from '../lib/validation';

const router = Router();

// GET /api/events
router.get('/', async (req: Request, res: Response) => {
  try {
    const { q, upcoming, page = '1', limit = '50' } = req.query as Record<string,string>;
    const take = Math.min(parseInt(limit), 100);
    const skip = (parseInt(page) - 1) * take;
    const where: any = { active: true };
    if (upcoming === 'true') where.date = { gte: new Date() };
    if (q) where.OR = [
      { title:       { contains: q, mode: 'insensitive' } },
      { description: { contains: q, mode: 'insensitive' } },
      { location:    { contains: q, mode: 'insensitive' } },
    ];
    const [items, total] = await prisma.$transaction([
      prisma.event.findMany({ where, skip, take, orderBy: { date: 'asc' } }),
      prisma.event.count({ where }),
    ]);
    return res.json({ items, total, page: parseInt(page), limit: take });
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/events/:id
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const event = await prisma.event.findUnique({ where: { id: req.params.id } });
    if (!event) return res.status(404).json({ error: 'Not found' });
    return res.json(event);
  } catch {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/events — admin only
router.post('/', requireAuth, requireAdmin, validate(EventSchema), async (req: Request, res: Response) => {
  try {
    const event = await prisma.event.create({ data: { ...req.body, createdById: req.user!.sub } });
    return res.status(201).json(event);
  } catch (err) {
    console.error('[POST /events]', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// PATCH /api/events/:id — admin only
router.patch('/:id', requireAuth, requireAdmin, validate(EventUpdateSchema), async (req: Request, res: Response) => {
  try {
    const exists = await prisma.event.findUnique({ where: { id: req.params.id } });
    if (!exists) return res.status(404).json({ error: 'Not found' });
    const event = await prisma.event.update({ where: { id: req.params.id }, data: req.body });
    return res.json(event);
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/events/:id — soft delete
router.delete('/:id', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    await prisma.event.update({ where: { id: req.params.id }, data: { active: false } });
    return res.json({ message: 'Event deactivated' });
  } catch {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
